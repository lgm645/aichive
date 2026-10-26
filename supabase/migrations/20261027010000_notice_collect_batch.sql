-- Issue #55: bounded one-time extension of the existing temporary haksa collector.
-- The role's exact existing column GRANTs and seven haksa policies remain intact.
-- NO LOGIN/credential change, NO role membership, NO web/service-role grants.
begin;
do $$
begin
  if not exists (
    select 1 from pg_roles
    where rolname = 'aichive_notice_collect_haksa'
      and rolcanlogin
      and not rolsuper and not rolcreatedb and not rolcreaterole
      and not rolinherit and not rolreplication and not rolbypassrls
      and rolconnlimit = 1
  ) or exists (
    select 1 from pg_auth_members
    where member = 'aichive_notice_collect_haksa'::regrole
  ) then
    raise exception 'BATCH_COLLECTOR_ROLE_BASELINE_MISMATCH';
  end if;
  if (
    select count(*) from pg_policies
    where policyname like 'aichive_haksa_%'
      and roles = array['aichive_notice_collect_haksa']::name[]
  ) <> 7 or exists (
    select 1 from (values
      ('public.notices'::regclass), ('public.notice_sources'::regclass),
      ('notice_private.collectors'::regclass)
    ) as target(oid)
    join pg_class c on c.oid = target.oid
    where not c.relrowsecurity
  ) then
    raise exception 'BATCH_COLLECTOR_RLS_BASELINE_MISMATCH';
  end if;
end $$;

-- PG RLS permissive policies are OR-ed with the original haksa policies.
-- Together they authorize exactly eleven reviewed source IDs.
create policy aichive_batch_notice_read on public.notices
  for select to aichive_notice_collect_haksa
  using (source_id in ('aic','cse','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer'));
create policy aichive_batch_notice_insert on public.notices
  for insert to aichive_notice_collect_haksa
  with check (
    source_id in ('aic','cse','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer')
    and external_id <> '' and id = source_id || ':' || external_id
  );
create policy aichive_batch_notice_update on public.notices
  for update to aichive_notice_collect_haksa
  using (source_id in ('aic','cse','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer'))
  with check (
    source_id in ('aic','cse','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer')
    and external_id <> '' and id = source_id || ':' || external_id
  );
create policy aichive_batch_source_read on public.notice_sources
  for select to aichive_notice_collect_haksa
  using (source_id in ('aic','cse','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer') and state = 'active');
create policy aichive_batch_collector_read on notice_private.collectors
  for select to aichive_notice_collect_haksa
  using (source_id in ('aic','cse','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer'));
-- Existing short-lived credential expired; extend only through the next day
-- for the explicitly approved one-shot run. No password or membership change.
alter role aichive_notice_collect_haksa valid until '2026-10-28 03:00:00+00';
commit;
