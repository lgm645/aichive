begin;

create function public.reviewer_verifications(p_application_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if auth_private.verification_reviewer_id() is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(auth_private.verification_applicant_json(a)
    || jsonb_build_object('nickname',p.nickname,'member_verification',v.state) order by a.submitted_at,a.application_id)
    from (select a.* from auth_private.verification_applications a join auth_private.accounts c using(account_id)
      join auth_private.verification_proofs proof using(application_id)
      where c.lifecycle='active' and ((p_application_id is null and a.state='pending' and a.expires_at>clock_timestamp() and proof.uploaded_at is not null)
        or a.application_id=p_application_id) order by a.submitted_at,a.application_id limit 100) a
    left join public.account_profiles p using(account_id) join auth_private.member_verifications v using(account_id)), '[]'::jsonb);
end;
$$;

create function public.decide_verification(p_application_id uuid,p_decision text,p_reason text,p_cohort integer default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare reviewer uuid; a auth_private.verification_applications; p auth_private.verification_proofs; decision_time timestamptz:=clock_timestamp();
begin
  reviewer:=auth_private.verification_reviewer_id();
  if reviewer is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  if p_decision not in ('approved','rejected') or p_decision is null
    or (p_decision='approved' and (p_reason is distinct from 'eligible' or p_cohort is null or p_cohort<=0))
    or (p_decision='rejected' and (p_reason is null or p_reason not in ('insufficient_evidence','ineligible') or p_cohort is not null)) then
    raise exception 'Invalid decision' using errcode='22023';
  end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=a.account_id and lifecycle='active' for update;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id for update;
  if a.state <> 'pending' then raise exception 'Already decided' using errcode='40001'; end if;
  if a.expires_at<=clock_timestamp() then raise exception 'Application expired' using errcode='42501'; end if;
  if not exists(select 1 from auth_private.member_verifications where account_id=a.account_id and state='unverified') then
    raise exception 'Unverified member required' using errcode='42501'; end if;
  select * into p from auth_private.verification_proofs where application_id=a.application_id for update;
  if p.uploaded_at is null or p.cleanup_state <> 'pending' or p.delete_by<=clock_timestamp() then raise exception 'Proof unavailable' using errcode='42501'; end if;
  decision_time:=clock_timestamp();
  if p_decision='approved' then
    update auth_private.member_verifications set state='verified',verified_cohort=p_cohort where account_id=a.account_id;
  end if;
  -- Rejection notice becomes durably available in the applicant status at commit.
  update auth_private.verification_applications set state=p_decision,decided_at=decision_time,reviewer_account_id=reviewer,
    reason=p_reason,notice_at=case when p_decision='rejected' then decision_time else null end where application_id=a.application_id;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,reason)
    values(a.application_id,a.account_id,reviewer,p_decision,p_reason);
  return true;
end;
$$;

create function auth_private.verification_state_consistency() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.state='approved' and not exists(select 1 from auth_private.member_verifications where account_id=new.account_id and state='verified') then
    raise exception 'Approved application requires verified member' using errcode='23514'; end if;
  if TG_OP='INSERT' and new.state='pending' and not exists(select 1 from auth_private.member_verifications where account_id=new.account_id and state='unverified') then
    raise exception 'Pending application requires unverified member' using errcode='23514'; end if;
  return new;
end;
$$;
create constraint trigger verification_state_consistency after insert or update of state on auth_private.verification_applications
  deferrable initially deferred for each row execute function auth_private.verification_state_consistency();
revoke all on function auth_private.verification_state_consistency() from public,anon,authenticated;
revoke all on function public.reviewer_verifications(uuid),public.decide_verification(uuid,text,text,integer) from public,anon;
grant execute on function public.reviewer_verifications(uuid),public.decide_verification(uuid,text,text,integer) to authenticated;

commit;
