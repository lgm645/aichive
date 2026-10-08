begin;

create function qna_private.prefix_query(value text) returns tsquery
language sql immutable strict set search_path='' as $$
  select coalesce(string_agg(quote_literal(word)||':*',' & '),'')::tsquery
  from unnest(tsvector_to_array(to_tsvector('pg_catalog.simple'::regconfig,value))) word;
$$;

create function qna_private.author_json(nickname text,cohort integer,withdrawn boolean) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('nickname',nickname,'cohort',cohort,'withdrawn',withdrawn);
$$;

create function qna_private.question_json(q qna_private.questions,withdrawn boolean,mine boolean,full_body boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('question_id',q.question_id,'title',q.title,'category',q.category,
    'author',qna_private.author_json(q.author_nickname,q.author_cohort,withdrawn),'created_at',q.created_at,'is_mine',mine)
    || case when full_body then jsonb_build_object('body',q.body) else jsonb_build_object('excerpt',left(q.body,240)) end;
$$;

create function qna_private.answer_json(a qna_private.answers,withdrawn boolean,mine boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'body',a.body,'answer_type',a.answer_type,
    'source_description',a.source_description,'experience_period',a.experience_period,'has_evidence',a.evidence_upload_id is not null,
    'author',qna_private.author_json(a.author_nickname,a.author_cohort,withdrawn),'created_at',a.created_at,'is_mine',mine);
$$;

create function public.list_public_qna(p_query text default '',p_category text default null,p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare search text; terms tsquery; mine uuid:=auth_private.active_account_id(); result jsonb;
begin
  if p_query is null or char_length(p_query)>400 or p_page is null or p_page not between 1 and 10000
    or p_limit is null or p_limit not between 1 and 50
    or (p_category is not null and p_category not in ('academic','courses','scholarships','campus','other')) then
    raise exception 'Invalid query' using errcode='22023'; end if;
  search:=qna_private.normalized_text(p_query,true);
  if char_length(search)>100 then raise exception 'Invalid query' using errcode='22023'; end if;
  terms:=case when search='' then null else qna_private.prefix_query(search) end;
  with selected as materialized (
    select q.* from qna_private.questions q
    where (terms is null or q.search_document @@ terms) and (p_category is null or q.category=p_category)
    order by q.created_at desc,q.question_id desc limit p_limit+1 offset (p_page-1)*p_limit
  ), page as materialized (
    select * from selected order by created_at desc,question_id desc limit p_limit
  ), counts as (
    select a.question_id,count(*) answer_count from qna_private.answers a join page p using(question_id) group by a.question_id
  )
  select jsonb_build_object('questions',coalesce(jsonb_agg(
    qna_private.question_json(p,account.lifecycle='withdrawn',coalesce(p.author_account_id=mine,false),false)
      || jsonb_build_object('answer_count',coalesce(c.answer_count,0)) order by p.created_at desc,p.question_id desc),'[]'::jsonb),
    'has_more',(select count(*)>p_limit from selected),'page',p_page,'page_size',p_limit)
  into result from page p join auth_private.accounts account on account.account_id=p.author_account_id left join counts c using(question_id);
  return result;
end;
$$;

create function public.get_public_qna(p_question_id uuid,p_answer_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q qna_private.questions; question jsonb; answers jsonb; more boolean; mine uuid:=auth_private.active_account_id();
begin
  if p_question_id is null or p_answer_page is null or p_answer_page not between 1 and 10000 or p_limit is null or p_limit not between 1 and 50 then
    raise exception 'Invalid query' using errcode='22023'; end if;
  select * into q from qna_private.questions where question_id=p_question_id;
  if not found then return jsonb_build_object('question',null,'answers','[]'::jsonb,'has_more',false,'page',p_answer_page,'page_size',p_limit); end if;
  select qna_private.question_json(q,a.lifecycle='withdrawn',coalesce(q.author_account_id=mine,false),true)
    || jsonb_build_object('answer_count',(select count(*) from qna_private.answers where question_id=q.question_id))
    into question from auth_private.accounts a where a.account_id=q.author_account_id;
  with selected as materialized (
    select a.* from qna_private.answers a where a.question_id=p_question_id
    order by a.created_at desc,a.answer_id desc limit p_limit+1 offset (p_answer_page-1)*p_limit
  ), page as (select * from selected order by created_at desc,answer_id desc limit p_limit)
  select coalesce(jsonb_agg(qna_private.answer_json(p,a.lifecycle='withdrawn',coalesce(p.author_account_id=mine,false))
    order by p.created_at desc,p.answer_id desc),'[]'::jsonb),(select count(*)>p_limit from selected)
    into answers,more from page p join auth_private.accounts a on a.account_id=p.author_account_id;
  return jsonb_build_object('question',question,'answers',answers,'has_more',more,'page',p_answer_page,'page_size',p_limit);
end;
$$;

revoke all on function qna_private.prefix_query(text),qna_private.author_json(text,integer,boolean),
  qna_private.question_json(qna_private.questions,boolean,boolean,boolean),qna_private.answer_json(qna_private.answers,boolean,boolean) from public,anon,authenticated;
revoke all on function public.list_public_qna(text,text,integer,integer),public.get_public_qna(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.list_public_qna(text,text,integer,integer),public.get_public_qna(uuid,integer,integer) to anon,authenticated;

commit;
