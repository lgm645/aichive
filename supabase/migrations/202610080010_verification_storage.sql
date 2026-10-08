begin;

-- New bucket must be absent: collision aborts rather than silently modifying data.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('verification-proofs','verification-proofs',false,10485760,array['image/jpeg','image/png','application/pdf']);

create function auth_private.verification_upload_allowed(p_object_name text) returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare owner_id uuid; app_id uuid; proof auth_private.verification_proofs;
begin
  owner_id:=auth_private.active_account_id();
  if owner_id is null then return false; end if;
  perform 1 from auth_private.accounts where account_id=owner_id and lifecycle='active' for update;
  if not found then return false; end if;
  select a.application_id into app_id from auth_private.verification_applications a
    join auth_private.verification_proofs p using(application_id)
    where p.object_name=p_object_name and a.account_id=owner_id and a.state='pending' and a.expires_at>clock_timestamp()
    for update of a;
  if app_id is null then return false; end if;
  select * into proof from auth_private.verification_proofs where application_id=app_id for update;
  return proof.uploaded_at is null and proof.cleanup_state='pending' and proof.upload_expires_at>clock_timestamp();
end;
$$;
revoke all on function auth_private.verification_upload_allowed(text) from public,anon;
grant execute on function auth_private.verification_upload_allowed(text) to authenticated;

create policy verification_upload on storage.objects for insert to authenticated
  with check(bucket_id='verification-proofs' and auth_private.verification_upload_allowed(name));
-- Restrictive gates protect this bucket if unrelated permissive policies are added.
create policy verification_insert_gate on storage.objects as restrictive for insert to anon,authenticated
  with check(bucket_id <> 'verification-proofs' or auth_private.verification_upload_allowed(name));
create policy verification_select_gate on storage.objects as restrictive for select to anon,authenticated using(bucket_id <> 'verification-proofs');
create policy verification_update_gate on storage.objects as restrictive for update to anon,authenticated using(bucket_id <> 'verification-proofs') with check(bucket_id <> 'verification-proofs');
create policy verification_delete_gate on storage.objects as restrictive for delete to anon,authenticated using(bucket_id <> 'verification-proofs');

create function public.finalize_my_verification(p_application_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; a auth_private.verification_applications; p auth_private.verification_proofs;
begin
  owner_id:=auth_private.active_account_id();
  if owner_id is null then raise exception 'Active identity required' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=owner_id and lifecycle='active' for update;
  if not found then raise exception 'Active identity required' using errcode='42501'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id and account_id=owner_id for update;
  if not found or a.state <> 'pending' or a.expires_at<=clock_timestamp() then raise exception 'Pending owned application required' using errcode='42501'; end if;
  select * into p from auth_private.verification_proofs where application_id=a.application_id for update;
  if p.uploaded_at is not null then return true; end if;
  if p.cleanup_state <> 'pending' or p.upload_expires_at<=clock_timestamp() or not exists
    (select 1 from storage.objects o where o.bucket_id='verification-proofs' and o.name=p.object_name
      and o.metadata->>'mimetype'=p.mime_type and (o.metadata->>'size')::bigint=p.byte_size) then
    raise exception 'Valid uploaded proof required' using errcode='22023';
  end if;
  update auth_private.verification_proofs set uploaded_at=clock_timestamp(),delete_by=a.expires_at where proof_id=p.proof_id;
  return true;
end;
$$;
revoke all on function public.finalize_my_verification(uuid) from public,anon;
grant execute on function public.finalize_my_verification(uuid) to authenticated;

-- Path is internal to the authorized server signing operation, never a status DTO.
create function public.authorize_verification_proof(p_application_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare reviewer uuid; a auth_private.verification_applications; p auth_private.verification_proofs;
begin
  reviewer:=auth_private.verification_reviewer_id();
  if reviewer is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=a.account_id and lifecycle='active' for update;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id for update;
  if a.state <> 'pending' or a.expires_at<=clock_timestamp() then raise exception 'Application unavailable' using errcode='42501'; end if;
  select * into p from auth_private.verification_proofs where application_id=a.application_id for update;
  if p.uploaded_at is null or p.cleanup_state <> 'pending' or p.delete_by<=clock_timestamp() then raise exception 'Proof unavailable' using errcode='42501'; end if;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition)
    values(a.application_id,a.account_id,reviewer,'proof-access');
  return jsonb_build_object('object_name',p.object_name,'mime_type',p.mime_type);
end;
$$;
revoke all on function public.authorize_verification_proof(uuid) from public,anon;
grant execute on function public.authorize_verification_proof(uuid) to authenticated;

create function auth_private.verification_proof_guard() returns trigger
language plpgsql set search_path='' as $$
declare a auth_private.verification_applications;
begin
  if TG_OP='UPDATE' and (new.proof_id <> old.proof_id or new.application_id <> old.application_id or new.object_name <> old.object_name
    or new.mime_type <> old.mime_type or new.byte_size <> old.byte_size or new.upload_expires_at <> old.upload_expires_at) then
    raise exception 'Immutable proof reference' using errcode='22023';
  end if;
  select * into a from auth_private.verification_applications where application_id=new.application_id;
  if (a.state='pending' and new.delete_by>a.expires_at)
    or (a.state='approved' and new.delete_by>a.decided_at+interval '7 days')
    or (a.state='rejected' and new.delete_by>a.notice_at+interval '7 days') then
    raise exception 'Invalid proof deletion deadline' using errcode='22023';
  end if;
  return new;
end;
$$;
create trigger verification_proof_guard before insert or update on auth_private.verification_proofs
  for each row execute function auth_private.verification_proof_guard();
revoke all on function auth_private.verification_proof_guard() from public,anon,authenticated;

commit;
