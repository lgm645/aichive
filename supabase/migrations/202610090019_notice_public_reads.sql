begin;
create function notice_private.safe_http_url(p_url text) returns text
language sql immutable set search_path='' as $$
  select case when char_length(p_url)<=2048
    and p_url ~ '^https?://[A-Za-z0-9.-]+(:[0-9]{1,5})?([/?#][^[:space:][:cntrl:]\\]*)?$'
    then p_url else null end;
$$;
create function notice_private.safe_notice_url(p_url text,p_source_id text) returns text
language sql immutable set search_path='' as $$
  select case when p_source_id='knu-main' and p_url ~ '^/go/knu-main\?doc_no=[0-9]{1,20}&note_div=(top|row)$'
    then p_url else notice_private.safe_http_url(p_url) end;
$$;
create function notice_private.source_dto(s public.notice_sources) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('source_id',s.source_id,'display_name',s.display_name,
    'public_url',notice_private.safe_http_url(s.public_url),'description',s.description,'category',s.category,'state',s.state);
$$;
create function notice_private.notice_dto(n public.notices,s public.notice_sources) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('notice_id',n.id,'source',notice_private.source_dto(s),'title',n.title,
    'category',n.category,'url',notice_private.safe_notice_url(n.url,n.source_id),
    'published_at',n.published_at,'first_seen_at',n.first_seen_at,'display_at',coalesce(n.published_at,n.first_seen_at),
    'has_attachment',n.has_attachment,'is_fixed',n.is_fixed);
$$;
create function notice_private.validate_page(p_page integer,p_limit integer) returns void
language plpgsql immutable set search_path='' as $$
begin
  if p_page is null or p_page not between 1 and 10000 or p_limit is null or p_limit not between 1 and 50 then
    raise exception 'Invalid pagination' using errcode='22023'; end if;
end;
$$;
create function public.list_notice_sources(p_page integer default 1,p_limit integer default 50,p_active_only boolean default true) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; more boolean;
begin
  perform notice_private.validate_page(p_page,p_limit);
  if p_active_only is null then raise exception 'Invalid filter' using errcode='22023'; end if;
  with bounded as (
    select s as source_row,s.display_order,s.source_id from public.notice_sources s where not p_active_only or s.state='active'
    order by s.display_order,s.source_id limit p_limit+1 offset (p_page-1)*p_limit
  ), numbered as (select b.*,row_number() over(order by b.display_order,b.source_id) pos from bounded b)
  select coalesce(jsonb_agg(notice_private.source_dto(b.source_row) order by b.pos) filter(where b.pos<=p_limit),'[]'::jsonb),count(*)>p_limit
    into result,more from numbered b;
  return jsonb_build_object('sources',result,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;
create function public.get_notice_source(p_source_id text) returns jsonb
language sql stable security definer set search_path='' as $$
  select notice_private.source_dto(s) from public.notice_sources s where s.source_id=p_source_id;
$$;
-- One bounded joined query; no per-row lookup or app-memory subscription filtering.
create function notice_private.feed(p_account_id uuid,p_source_id text,p_category text,p_query text,p_page integer,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; more boolean; query_value text := normalize(btrim(coalesce(p_query,'')),NFC);
begin
  perform notice_private.validate_page(p_page,p_limit);
  if char_length(query_value)>100 or char_length(p_source_id)>128 or char_length(p_category)>80 then
    raise exception 'Invalid filter' using errcode='22023'; end if;
  with bounded as (
    select n as notice_row,s as source_row,coalesce(n.published_at,n.first_seen_at) sort_at,n.id
    from public.notices n join public.notice_sources s using(source_id)
    left join notice_private.subscriptions sub on sub.source_id=n.source_id and sub.account_id=p_account_id
    where (p_source_id is null or n.source_id=p_source_id) and (p_category is null or n.category=p_category)
      and (query_value='' or strpos(lower(normalize(n.title,NFC)),lower(query_value))>0)
      and (p_account_id is null or sub.account_id is not null)
    order by coalesce(n.published_at,n.first_seen_at) desc,n.id desc limit p_limit+1 offset (p_page-1)*p_limit
  ), page_rows as (select b.*,row_number() over(order by b.sort_at desc,b.id desc) page_pos from bounded b)
  select coalesce(jsonb_agg(notice_private.notice_dto(b.notice_row,b.source_row) order by b.page_pos) filter(where b.page_pos<=p_limit),'[]'::jsonb),count(*)>p_limit
    into result,more from page_rows b;
  return jsonb_build_object('notices',result,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;
create function public.list_public_notice_feed(p_source_id text default null,p_category text default null,p_query text default '',p_page integer default 1,p_limit integer default 50) returns jsonb
language sql stable security definer set search_path='' as $$
  select notice_private.feed(null,p_source_id,p_category,p_query,p_page,p_limit);
$$;
create function public.get_public_notice(p_notice_id text) returns jsonb
language sql stable security definer set search_path='' as $$
  select notice_private.notice_dto(n,s) from public.notices n join public.notice_sources s using(source_id) where n.id=p_notice_id;
$$;
revoke all on all functions in schema notice_private from public,anon,authenticated;
revoke all on function public.list_notice_sources(integer,integer,boolean),public.get_notice_source(text),
 public.list_public_notice_feed(text,text,text,integer,integer),public.get_public_notice(text) from public,anon,authenticated;
grant execute on function public.list_notice_sources(integer,integer,boolean),public.get_notice_source(text),
 public.list_public_notice_feed(text,text,text,integer,integer),public.get_public_notice(text) to anon,authenticated;
commit;
