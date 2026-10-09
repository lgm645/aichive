begin;
-- Filter before bounded pagination, including the private subscription catalog.
create function public.list_my_notice_source_catalog(p_page integer default 1,p_limit integer default 50,p_view text default 'active') returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); result jsonb; total integer;
begin
  perform notice_private.validate_page(p_page,p_limit);
  if p_view is null or p_view not in ('active','all','subscribed') then raise exception 'Invalid view' using errcode='22023'; end if;
  with limited as (
    select s as source_row,sub.account_id is not null as subscribed,s.display_order,s.source_id
      from public.notice_sources s left join notice_private.subscriptions sub on sub.source_id=s.source_id and sub.account_id=owner_id
      where p_view='all' or (p_view='active' and s.state='active') or (p_view='subscribed' and sub.account_id is not null)
      order by s.display_order,s.source_id limit p_limit+1 offset (p_page-1)*p_limit
  ), numbered as (select *,row_number() over(order by display_order,source_id) position from limited)
  select coalesce(jsonb_agg(notice_private.source_dto(source_row)||jsonb_build_object('subscribed',subscribed) order by position) filter(where position<=p_limit),'[]'::jsonb),count(*) into result,total from numbered;
  return jsonb_build_object('sources',result,'page',p_page,'page_size',p_limit,'has_more',total>p_limit);
end;
$$;
revoke all on function public.list_my_notice_source_catalog(integer,integer,text) from public,anon,authenticated;
grant execute on function public.list_my_notice_source_catalog(integer,integer,text) to authenticated;
commit;
