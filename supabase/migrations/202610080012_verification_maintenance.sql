begin;

-- After withdrawn history expires, failed deletion jobs may retain only an
-- unlinkable random object reference, never a permanent account/application link.
alter table auth_private.verification_proofs alter column application_id drop not null;
create or replace function auth_private.verification_proof_guard() returns trigger
language plpgsql set search_path='' as $$
declare a auth_private.verification_applications;
begin
  if TG_OP='UPDATE' then
    if new.proof_id<>old.proof_id or new.object_name<>old.object_name or new.mime_type<>old.mime_type
      or new.byte_size<>old.byte_size or new.upload_expires_at<>old.upload_expires_at then
      raise exception 'Immutable proof reference' using errcode='22023'; end if;
    if new.application_id is distinct from old.application_id and not
      (new.application_id is null and exists(select 1 from auth_private.verification_applications source_app
        join auth_private.accounts c using(account_id) where source_app.application_id=old.application_id
        and c.lifecycle='withdrawn' and c.withdrawn_at<=clock_timestamp()-interval '90 days')) then
      raise exception 'Immutable proof linkage' using errcode='22023'; end if;
  end if;
  select * into a from auth_private.verification_applications where application_id=new.application_id;
  if (a.state='pending' and new.delete_by>a.expires_at)
    or (a.state='approved' and new.delete_by>a.decided_at+interval '7 days')
    or (a.state='rejected' and new.delete_by>a.notice_at+interval '7 days') then
    raise exception 'Invalid proof deletion deadline' using errcode='22023'; end if;
  return new;
end;
$$;

create function auth_private.withdraw_verification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.lifecycle='withdrawn' and old.lifecycle='active' then
    with cancelled as (
      update auth_private.verification_applications set state='applicant-cancelled'
      where account_id=new.account_id and state='pending' returning application_id
    ) insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,reason)
        select application_id,new.account_id,new.account_id,'applicant-cancelled','withdrawal' from cancelled;
    -- Decision deadlines are intentionally untouched. A recent withdrawal never
    -- implies that decided proof was already deleted.
  end if;
  return new;
end;
$$;
create trigger account_withdraw_verification after update of lifecycle on auth_private.accounts
  for each row execute function auth_private.withdraw_verification();
revoke all on function auth_private.withdraw_verification() from public,anon,authenticated;

create function public.revoke_verification(p_application_id uuid,p_reason text) returns boolean
language plpgsql security definer set search_path='' as $$
declare reviewer uuid; a auth_private.verification_applications;
begin
  reviewer:=auth_private.verification_reviewer_id();
  if reviewer is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  if p_reason is null or p_reason not in ('fraud','wrong_approval') then raise exception 'Invalid revoke reason' using errcode='22023'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id and state='approved';
  if not found then raise exception 'Approved application required' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=a.account_id and lifecycle='active' for update;
  if not found then raise exception 'Active account required' using errcode='42501'; end if;
  update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=a.account_id and state='verified';
  if not found then raise exception 'Verified member required' using errcode='40001'; end if;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,reason)
    values(a.application_id,a.account_id,reviewer,'revoked',p_reason);
  return true;
end;
$$;
revoke all on function public.revoke_verification(uuid,text) from public,anon;
grant execute on function public.revoke_verification(uuid,text) to authenticated;

create function public.claim_verification_proof_cleanups()
returns table(proof_id uuid,object_name text,claim_token uuid)
language sql volatile security definer set search_path='' as $$
  with selected as materialized (
    select p.proof_id from auth_private.verification_proofs p
    where p.delete_by<=clock_timestamp() and p.next_attempt_at<=clock_timestamp()
      and (p.cleanup_state in ('pending','retry') or (p.cleanup_state='claimed' and p.lease_expires_at<=clock_timestamp()))
    order by p.last_attempted_at nulls first,p.delete_by,p.proof_id limit 100 for update of p skip locked
  ), claimed as (
    update auth_private.verification_proofs p set cleanup_state='claimed',claim_token=gen_random_uuid(),
      lease_expires_at=clock_timestamp()+interval '5 minutes',last_attempted_at=clock_timestamp(),attempts=p.attempts+1
      from selected s where s.proof_id=p.proof_id returning p.proof_id,p.object_name,p.claim_token
  ) select * from claimed;
$$;

create function public.finish_verification_proof_cleanup(p_proof_id uuid,p_claim_token uuid,p_success boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if p_success is null then raise exception 'Result required' using errcode='22023'; end if;
  update auth_private.verification_proofs set cleanup_state=case when p_success then 'completed' else 'retry' end,
    deleted_at=case when p_success then clock_timestamp() else null end,
    next_attempt_at=case when p_success then clock_timestamp() else clock_timestamp()+make_interval(secs=>least(3600,30*power(2,least(attempts,7)))::integer) end,
    claim_token=null,lease_expires_at=null
    where proof_id=p_proof_id and cleanup_state='claimed' and claim_token=p_claim_token;
  return found;
end;
$$;

create function public.purge_withdrawn_verification_history() returns integer
language plpgsql security definer set search_path='' as $$
declare item record; total integer:=0;
begin
  for item in select c.account_id from auth_private.accounts c
    where c.lifecycle='withdrawn' and c.withdrawn_at<=clock_timestamp()-interval '90 days'
      and (exists(select 1 from auth_private.verification_applications a where a.account_id=c.account_id or a.reviewer_account_id=c.account_id)
        or exists(select 1 from auth_private.verification_events e where e.subject_account_id=c.account_id or e.actor_account_id=c.account_id))
    order by c.withdrawn_at,c.account_id limit 100 for update of c skip locked
  loop
    update auth_private.verification_events set actor_account_id=null where actor_account_id=item.account_id;
    update auth_private.verification_applications set reviewer_account_id=null,reviewer_unlinked_at=clock_timestamp()
      where reviewer_account_id=item.account_id;
    delete from auth_private.verification_events where subject_account_id=item.account_id;
    delete from auth_private.verification_proofs where cleanup_state='completed' and application_id in
      (select application_id from auth_private.verification_applications where account_id=item.account_id);
    update auth_private.verification_proofs set application_id=null where application_id in
      (select application_id from auth_private.verification_applications where account_id=item.account_id);
    delete from auth_private.verification_applications where account_id=item.account_id;
    total:=total+1;
  end loop;
  return total;
end;
$$;
revoke all on function public.claim_verification_proof_cleanups(),public.finish_verification_proof_cleanup(uuid,uuid,boolean),public.purge_withdrawn_verification_history() from public,anon,authenticated;
grant execute on function public.claim_verification_proof_cleanups(),public.finish_verification_proof_cleanup(uuid,uuid,boolean),public.purge_withdrawn_verification_history() to service_role;

commit;
