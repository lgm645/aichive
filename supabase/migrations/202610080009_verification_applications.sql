begin;

create function auth_private.verification_applicant_json(a auth_private.verification_applications) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('application_id',a.application_id,'eligibility',a.eligibility,'state',a.state,
    'submitted_at',a.submitted_at,'expires_at',a.expires_at,'decided_at',a.decided_at,'reason',a.reason,
    'proof_uploaded',exists(select 1 from auth_private.verification_proofs p where p.application_id=a.application_id and p.uploaded_at is not null));
$$;
revoke all on function auth_private.verification_applicant_json(auth_private.verification_applications) from public,anon,authenticated;

create function public.create_my_verification(p_eligibility text,p_mime_type text,p_byte_size integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; a auth_private.verification_applications; p auth_private.verification_proofs;
begin
  owner_id:=auth_private.active_account_id();
  if owner_id is null then raise exception 'Active identity required' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=owner_id and lifecycle='active' for update;
  if not found or not exists(select 1 from auth_private.member_verifications where account_id=owner_id and state='unverified') then
    raise exception 'Unverified member required' using errcode='42501';
  end if;
  insert into auth_private.verification_applications(account_id,eligibility) values(owner_id,p_eligibility) returning * into a;
  insert into auth_private.verification_proofs(application_id,mime_type,byte_size,delete_by)
    values(a.application_id,p_mime_type,p_byte_size,clock_timestamp()+interval '10 minutes') returning * into p;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition)
    values(a.application_id,owner_id,owner_id,'submitted');
  return jsonb_build_object('application_id',a.application_id,'object_name',p.object_name,'upload_expires_at',p.upload_expires_at);
end;
$$;

create function public.my_verification_applications() returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
  owner_id:=auth_private.active_account_id();
  if owner_id is null then raise exception 'Active identity required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(auth_private.verification_applicant_json(a) order by a.submitted_at desc,a.application_id)
    from (select * from auth_private.verification_applications where account_id=owner_id order by submitted_at desc,application_id limit 20) a),'[]'::jsonb);
end;
$$;

create function auth_private.verification_retention_transition() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.state <> old.state then
    update auth_private.verification_proofs set delete_by=case
      when new.state='approved' then new.decided_at+interval '7 days'
      when new.state='rejected' then new.notice_at+interval '7 days'
      else clock_timestamp() end,
      next_attempt_at=clock_timestamp()
      where application_id=new.application_id and cleanup_state <> 'completed';
  end if;
  return new;
end;
$$;
create trigger verification_retention after update of state on auth_private.verification_applications
  for each row execute function auth_private.verification_retention_transition();
revoke all on function auth_private.verification_retention_transition() from public,anon,authenticated;

create function public.cancel_my_verification(p_application_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; a auth_private.verification_applications;
begin
  owner_id:=auth_private.active_account_id();
  if owner_id is null then raise exception 'Active identity required' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=owner_id and lifecycle='active' for update;
  if not found then raise exception 'Active identity required' using errcode='42501'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id and account_id=owner_id for update;
  if not found or a.state <> 'pending' then raise exception 'Pending owned application required' using errcode='42501'; end if;
  update auth_private.verification_applications set state='applicant-cancelled' where application_id=a.application_id;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition)
    values(a.application_id,owner_id,owner_id,'applicant-cancelled');
  return true;
end;
$$;

-- A bounded operator call, never a browser-only expiry mechanism.
create function public.expire_verification_applications() returns integer
language plpgsql security definer set search_path='' as $$
declare item record; total integer:=0;
begin
  for item in select c.account_id from auth_private.accounts c where exists
    (select 1 from auth_private.verification_applications a where a.account_id=c.account_id and a.state='pending' and a.expires_at<=clock_timestamp())
    order by c.account_id limit 100 for update of c skip locked
  loop
    with changed as (
      update auth_private.verification_applications set state='expired'
      where account_id=item.account_id and state='pending' and expires_at<=clock_timestamp() returning application_id,account_id
    ) insert into auth_private.verification_events(application_id,subject_account_id,transition)
        select application_id,account_id,'expired' from changed;
    total:=total+1;
  end loop;
  return total;
end;
$$;

revoke all on function public.create_my_verification(text,text,integer),public.my_verification_applications(),public.cancel_my_verification(uuid) from public,anon;
grant execute on function public.create_my_verification(text,text,integer),public.my_verification_applications(),public.cancel_my_verification(uuid) to authenticated;
revoke all on function public.expire_verification_applications() from public,anon,authenticated;
grant execute on function public.expire_verification_applications() to service_role;

commit;
