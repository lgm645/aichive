-- Issue #40: separately approved rollback, after all probe sessions have closed.
-- Reconfirm target hxxlyxcgkioadpqzdgnj before an approved operation.
begin;
drop policy aichive_probe_collectors_read on notice_private.collectors;
drop policy aichive_probe_sources_read on public.notice_sources;
drop policy aichive_probe_meta_read on public.app_meta;
revoke select (id,source_id,source_name,category,title,url,author,external_id,
  published_at,published_date,has_attachment,is_fixed,views,scraped_at,first_seen_at)
  on public.notices from aichive_notice_probe;
revoke select (key,value) on public.app_meta from aichive_notice_probe;
revoke select (source_id,state) on public.notice_sources from aichive_notice_probe;
revoke select (source_id) on notice_private.collectors from aichive_notice_probe;
revoke usage on schema public,notice_private from aichive_notice_probe;
revoke connect on database postgres from aichive_notice_probe;
drop role aichive_notice_probe;
commit;
