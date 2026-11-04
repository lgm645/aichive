begin;

-- Normalize spacing before pagination, without changing the stored text or read grants.
create or replace function notice_private.feed(p_account_id uuid,p_source_id text,p_category text,p_query text,p_page integer,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; more boolean; query_value text := normalize(btrim(coalesce(p_query,'')),NFC);
  compact_query text;
begin
  perform notice_private.validate_page(p_page,p_limit);
  if char_length(query_value)>100 or char_length(p_source_id)>128 or char_length(p_category)>80 then
    raise exception 'Invalid filter' using errcode='22023'; end if;
  compact_query:=lower(regexp_replace(query_value,U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+','','g'));
  with bounded as (
    select n as notice_row,s as source_row,coalesce(n.published_at,n.first_seen_at) sort_at,n.id
    from public.notices n join public.notice_sources s using(source_id)
    left join notice_private.subscriptions sub on sub.source_id=n.source_id and sub.account_id=p_account_id
    where (p_source_id is null or n.source_id=p_source_id) and (p_category is null or n.category=p_category)
      and (compact_query='' or strpos(lower(regexp_replace(normalize(n.title,NFC),U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+','','g')),compact_query)>0)
      and (p_account_id is null or sub.account_id is not null)
    order by coalesce(n.published_at,n.first_seen_at) desc,n.id desc limit p_limit+1 offset (p_page-1)*p_limit
  ), page_rows as (select b.*,row_number() over(order by b.sort_at desc,b.id desc) page_pos from bounded b)
  select coalesce(jsonb_agg(notice_private.notice_dto(b.notice_row,b.source_row) order by b.page_pos) filter(where b.page_pos<=p_limit),'[]'::jsonb),count(*)>p_limit
    into result,more from page_rows b;
  return jsonb_build_object('notices',result,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;

create or replace function public.list_public_qna(p_query text default '',p_category text default null,p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare search text; compact_query text; terms tsquery; mine uuid:=auth_private.active_account_id(); result jsonb;
begin
  if p_query is null or char_length(p_query)>400 or p_page is null or p_page not between 1 and 10000
    or p_limit is null or p_limit not between 1 and 50
    or (p_category is not null and p_category not in ('academic','courses','scholarships','campus','other')) then
    raise exception 'Invalid query' using errcode='22023'; end if;
  search:=qna_private.normalized_text(p_query,true);
  if char_length(search)>100 then raise exception 'Invalid query' using errcode='22023'; end if;
  terms:=case when search='' then null else qna_private.prefix_query(search) end;
  compact_query:=lower(replace(search,' ',''));
  with selected as materialized (
    select q.* from qna_private.questions q
    where qna_private.question_visible(q.question_id)
      and (p_category is null or q.category=p_category)
      and (terms is null or q.search_document @@ terms or (numnode(terms)>0 and (
        strpos(lower(regexp_replace(q.title,U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+','','g')),compact_query)>0
        or strpos(lower(regexp_replace(q.body,U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+','','g')),compact_query)>0
      )))
    order by q.created_at desc,q.question_id desc limit p_limit+1 offset (p_page-1)*p_limit
  ), page as materialized (
    select * from selected order by created_at desc,question_id desc limit p_limit
  ), counts as (
    select a.question_id,count(*) answer_count from qna_private.answers a join page p using(question_id) where qna_private.answer_visible(a.answer_id) group by a.question_id
  )
  select jsonb_build_object('questions',coalesce(jsonb_agg(
    qna_private.question_json(p,account.lifecycle='withdrawn',coalesce(p.author_account_id=mine,false),false)
      || jsonb_build_object('answer_count',coalesce(c.answer_count,0)) order by p.created_at desc,p.question_id desc),'[]'::jsonb),
    'has_more',(select count(*)>p_limit from selected),'page',p_page,'page_size',p_limit)
  into result from page p join auth_private.accounts account on account.account_id=p.author_account_id left join counts c using(question_id);
  return result;
end;
$$;

commit;
