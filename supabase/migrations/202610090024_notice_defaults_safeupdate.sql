-- Supabase PostgREST enables safeupdate: an intentional singleton-set rewrite
-- must still have an explicit predicate. Keep permissions and behavior intact.
begin;
create or replace function public.set_notice_default_sources(p_source_ids text[],p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_manager(); old_value jsonb; result jsonb;
begin
  p_reason := notice_private.valid_text(p_reason,500,true,true);
  if p_source_ids is null or cardinality(p_source_ids)>50 or exists(select 1 from unnest(p_source_ids) id where id is null)
    or cardinality(p_source_ids)<>(select count(distinct id) from unnest(p_source_ids) id) then raise exception 'Invalid defaults' using errcode='22023'; end if;
  perform singleton from notice_private.settings where singleton for update;
  perform s.source_id from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=any(p_source_ids) and s.state='active' order by s.source_id for share of s;
  if (select count(*) from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=any(p_source_ids) and s.state='active')<>cardinality(p_source_ids) then raise exception 'Active registered defaults required' using errcode='22023'; end if;
  old_value := coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
  delete from notice_private.default_sources where true;
  insert into notice_private.default_sources select id from unnest(p_source_ids) id;
  result := coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value) values(owner_id,'defaults','new_accounts',p_reason,old_value,result);
  return result;
end;
$$;
commit;
