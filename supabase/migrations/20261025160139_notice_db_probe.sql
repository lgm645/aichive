-- Issue #40: disabled, read-only readiness identity. No credentials or app data.
begin;
do $$
begin
  if exists (
    select 1 from (values
      ('public.notices'::regclass), ('public.app_meta'::regclass),
      ('public.notice_sources'::regclass), ('notice_private.collectors'::regclass)
    ) as target(oid)
    join pg_class c on c.oid=target.oid
    where not c.relrowsecurity
       or exists (select 1 from pg_policy p where p.polrelid=c.oid)
  ) then
    raise exception 'PROBE_RLS_BASELINE_MISMATCH';
  end if;
end $$;
create role aichive_notice_probe
  nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls
  connection limit 2;
alter role aichive_notice_probe set default_transaction_read_only = on;
alter role aichive_notice_probe set statement_timeout = '15s';
alter role aichive_notice_probe set lock_timeout = '3s';
alter role aichive_notice_probe set idle_in_transaction_session_timeout = '30s';
alter role aichive_notice_probe set search_path = pg_catalog, public;
grant connect on database postgres to aichive_notice_probe;
grant usage on schema public, notice_private to aichive_notice_probe;
grant select (id,source_id,source_name,category,title,url,author,external_id,
  published_at,published_date,has_attachment,is_fixed,views,scraped_at,first_seen_at)
  on public.notices to aichive_notice_probe;
grant select (key,value) on public.app_meta to aichive_notice_probe;
grant select (source_id,state) on public.notice_sources to aichive_notice_probe;
grant select (source_id) on notice_private.collectors to aichive_notice_probe;

-- No notices policy: rows stay hidden; readiness only selects LIMIT 0.
create policy aichive_probe_meta_read on public.app_meta
  for select to aichive_notice_probe using (key = 'last_refresh');
create policy aichive_probe_sources_read on public.notice_sources
  for select to aichive_notice_probe using (state = 'active');
create policy aichive_probe_collectors_read on notice_private.collectors
  for select to aichive_notice_probe using (true);
commit;
