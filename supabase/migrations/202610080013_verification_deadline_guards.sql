begin;

-- Late expiry must not move an already-due 30-day deadline into the future.
create or replace function auth_private.verification_retention_transition() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.state <> old.state then
    update auth_private.verification_proofs p set delete_by=case
      when new.state='approved' then new.decided_at+interval '7 days'
      when new.state='rejected' then new.notice_at+interval '7 days'
      when new.state='expired' then least(p.delete_by,new.expires_at,clock_timestamp())
      else least(p.delete_by,clock_timestamp()) end,
      next_attempt_at=clock_timestamp()
      where application_id=new.application_id and cleanup_state <> 'completed';
  end if;
  return new;
end;
$$;

create function auth_private.verification_terminal_deadline_guard() returns trigger
language plpgsql set search_path='' as $$
declare application auth_private.verification_applications;
begin
  select * into application from auth_private.verification_applications where application_id=new.application_id;
  if (application.state='expired' and new.delete_by>application.expires_at)
    or (application.state='applicant-cancelled' and new.delete_by>clock_timestamp()) then
    raise exception 'Terminal proof deadline cannot be extended' using errcode='22023'; end if;
  if TG_OP='UPDATE' and old.uploaded_at is not null and new.uploaded_at is distinct from old.uploaded_at then
    raise exception 'Immutable uploaded proof' using errcode='22023'; end if;
  return new;
end;
$$;
create trigger verification_terminal_deadline_guard before insert or update on auth_private.verification_proofs
  for each row execute function auth_private.verification_terminal_deadline_guard();
revoke all on function auth_private.verification_terminal_deadline_guard() from public,anon,authenticated;

commit;
