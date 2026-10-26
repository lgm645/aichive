-- Issue #48: source-scoped collector; provisioning LOGIN/password is separate.
begin;
do $$
begin
  if exists (
    select 1 from (values
      ('public.notices'::regclass), ('public.app_meta'::regclass),
      ('public.notice_sources'::regclass), ('notice_private.collectors'::regclass)
    ) as target(oid) join pg_class c on c.oid=target.oid
    where not c.relrowsecurity
      or exists (select 1 from pg_policy p where p.polrelid=c.oid
        and p.polroles <> array['aichive_notice_probe'::regrole::oid])
  ) then
    raise exception 'COLLECTOR_RLS_BASELINE_MISMATCH';
  end if;
end $$;
-- CREATE intentionally rejects an existing role rather than adopting its grants.
create role aichive_notice_collect_haksa
  nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls
  connection limit 1;
alter role aichive_notice_collect_haksa set statement_timeout = '15s';
alter role aichive_notice_collect_haksa set lock_timeout = '3s';
alter role aichive_notice_collect_haksa set idle_in_transaction_session_timeout = '30s';
alter role aichive_notice_collect_haksa set search_path = pg_catalog, public;
grant connect on database postgres to aichive_notice_collect_haksa;
grant usage on schema public, notice_private to aichive_notice_collect_haksa;
-- Table SELECT is needed for the existing upsert RETURNING xmax; RLS hides other sources.
grant select on public.notices to aichive_notice_collect_haksa;
grant insert (id,source_id,source_name,category,title,url,author,published_at,
  published_date,has_attachment,is_fixed,views,external_id)
  on public.notices to aichive_notice_collect_haksa;
grant update (source_name,category,title,url,author,published_at,published_date,
  has_attachment,is_fixed,views,scraped_at)
  on public.notices to aichive_notice_collect_haksa;
grant select (key,value), update (value) on public.app_meta to aichive_notice_collect_haksa;
grant select (source_id,state) on public.notice_sources to aichive_notice_collect_haksa;
grant select (source_id) on notice_private.collectors to aichive_notice_collect_haksa;

create policy aichive_haksa_notice_read on public.notices
  for select to aichive_notice_collect_haksa using (source_id='knu-haksa');
create policy aichive_haksa_notice_insert on public.notices
  for insert to aichive_notice_collect_haksa
  with check (source_id='knu-haksa' and external_id<>'' and id=source_id||':'||external_id);
create policy aichive_haksa_notice_update on public.notices
  for update to aichive_notice_collect_haksa using (source_id='knu-haksa')
  with check (source_id='knu-haksa' and external_id<>'' and id=source_id||':'||external_id);
create policy aichive_haksa_meta_read on public.app_meta
  for select to aichive_notice_collect_haksa using (key='last_refresh');
create policy aichive_haksa_meta_update on public.app_meta
  for update to aichive_notice_collect_haksa using (key='last_refresh') with check (key='last_refresh');
create policy aichive_haksa_source_read on public.notice_sources
  for select to aichive_notice_collect_haksa using (source_id='knu-haksa' and state='active');
create policy aichive_haksa_collector_read on notice_private.collectors
  for select to aichive_notice_collect_haksa using (source_id='knu-haksa');
commit;
