begin;

-- Both page composition and direct navigation use the same global ordering.
-- All parameters are required on new overloads to keep PostgREST resolution
-- unambiguous; legacy arities remain newest-first wrappers.
create function qna_private.ranked_answers(p_question_id uuid,p_sort text) returns table(answer_id uuid,rank_no bigint)
language sql stable set search_path='' as $$
  select a.answer_id,row_number() over(order by
    case when p_sort='helpful' then (qna_private.helpfulness_counts(a.answer_id,a.revision_id)->>'helpful_count')::bigint end desc,
    a.created_at desc,a.answer_id desc)
  from qna_private.answers a
    left join qna_private.acceptance_state s on s.question_id=a.question_id
    left join qna_private.acceptance_events e on e.event_id=s.event_id
  where a.question_id=p_question_id and a.answer_id is distinct from e.answer_id;
$$;
create function public.get_public_qna(p_question_id uuid,p_answer_page integer,p_limit integer,p_sort text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q qna_private.questions; question jsonb; answers jsonb; accepted jsonb; more boolean;
  prior qna_private.acceptance_events; mine uuid:=auth_private.active_account_id();
begin
  if p_question_id is null or p_answer_page is null or p_answer_page not between 1 and 10000 or p_limit is distinct from 20
    or p_sort is null or p_sort not in ('newest','helpful') then raise exception 'Invalid query' using errcode='22023'; end if;
  select * into q from qna_private.questions where question_id=p_question_id;
  if not found then return jsonb_build_object('question',null,'answers','[]'::jsonb,'accepted_answer',null,
    'acceptance_token',null,'has_more',false,'page',p_answer_page,'page_size',p_limit,'sort',p_sort); end if;
  select e.* into prior from qna_private.acceptance_state s join qna_private.acceptance_events e using(question_id,event_id)
    where s.question_id=q.question_id;
  select qna_private.question_json(q,a.lifecycle='withdrawn',coalesce(q.author_account_id=mine,false),true)
    || jsonb_build_object('answer_count',(select count(*) from qna_private.answers where question_id=q.question_id))
    into question from auth_private.accounts a where a.account_id=q.author_account_id;
  select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=mine,false))
    || jsonb_build_object('accepted_revision_id',prior.revision_id,'accepted_at',prior.occurred_at,
      'changed_since_acceptance',a.revision_id<>prior.revision_id) into accepted
    from qna_private.answers a join auth_private.accounts account on account.account_id=a.author_account_id
    where a.question_id=q.question_id and a.answer_id=prior.answer_id;
  with selected as materialized (
    select * from qna_private.ranked_answers(q.question_id,p_sort)
    order by rank_no limit p_limit+1 offset (p_answer_page-1)*p_limit
  ), page as (select * from selected order by rank_no limit p_limit)
  select coalesce(jsonb_agg(qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=mine,false))
    order by p.rank_no),'[]'::jsonb),(select count(*)>p_limit from selected)
    into answers,more from page p join qna_private.answers a using(answer_id)
      join auth_private.accounts account on account.account_id=a.author_account_id;
  return jsonb_build_object('question',question,'answers',answers,'accepted_answer',accepted,'acceptance_token',prior.event_id,
    'has_more',more,'page',p_answer_page,'page_size',p_limit,'sort',p_sort);
end;
$$;
create or replace function public.get_public_qna(p_question_id uuid,p_answer_page integer default 1,p_limit integer default 20) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.get_public_qna(p_question_id,p_answer_page,p_limit,'newest');
$$;

create function public.get_public_qna_answer(p_answer_id uuid,p_sort text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if p_answer_id is null or p_sort is null or p_sort not in ('newest','helpful') then raise exception 'Invalid query' using errcode='22023'; end if;
  return (select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=auth_private.active_account_id(),false))
    || jsonb_build_object('answer_page',case when a.answer_id=e.answer_id then 1 else 1+(r.rank_no-1)/20 end)
    from qna_private.answers a join qna_private.questions q using(question_id)
      join auth_private.accounts account on account.account_id=a.author_account_id
      left join qna_private.acceptance_state s on s.question_id=q.question_id
      left join qna_private.acceptance_events e on e.event_id=s.event_id
      left join lateral (select rank_no from qna_private.ranked_answers(q.question_id,p_sort) ranked where ranked.answer_id=a.answer_id) r on true
    where a.answer_id=p_answer_id);
end;
$$;
create or replace function public.get_public_qna_answer(p_answer_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.get_public_qna_answer(p_answer_id,'newest');
$$;

create or replace function public.get_qna_answer_revision(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('answer_id',r.answer_id,'question_id',a.question_id,'revision_id',r.revision_id,
    'revision_number',r.revision_number,'revision_at',r.revision_at,'is_current',r.revision_id=a.revision_id,
    'body',r.body,'answer_type',r.answer_type,'source_description',r.source_description,'experience_period',r.experience_period,
    'has_evidence',r.evidence_upload_id is not null,'author',qna_private.author_json(r.author_nickname,r.author_cohort,account.lifecycle='withdrawn'))
    || qna_private.helpfulness_counts(r.answer_id,r.revision_id)
  from qna_private.answer_revisions r join qna_private.answers a using(answer_id) join qna_private.questions q using(question_id)
    join auth_private.accounts account on account.account_id=a.author_account_id
  where r.answer_id=p_answer_id and r.revision_id=p_revision_id;
$$;
create or replace function public.get_qna_answer_history(p_answer_id uuid,p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a qna_private.answers; withdrawn boolean; revisions jsonb; more boolean;
begin
  if p_answer_id is null or p_page is null or p_page not between 1 and 10000 or p_limit is distinct from 20 then
    raise exception 'Invalid query' using errcode='22023'; end if;
  select x.* into a from qna_private.answers x join qna_private.questions q using(question_id) where x.answer_id=p_answer_id;
  if not found then return null; end if;
  select lifecycle='withdrawn' into withdrawn from auth_private.accounts where account_id=a.author_account_id;
  with selected as materialized (
    select * from qna_private.answer_revisions where answer_id=a.answer_id
    order by revision_number desc limit p_limit+1 offset (p_page-1)*p_limit
  ), page as (select * from selected order by revision_number desc limit p_limit)
  select coalesce(jsonb_agg(jsonb_build_object('answer_id',p.answer_id,'question_id',a.question_id,'revision_id',p.revision_id,
    'revision_number',p.revision_number,'revision_at',p.revision_at,'is_current',p.revision_id=a.revision_id,
    'body',p.body,'answer_type',p.answer_type,'source_description',p.source_description,'experience_period',p.experience_period,
    'has_evidence',p.evidence_upload_id is not null,'author',qna_private.author_json(p.author_nickname,p.author_cohort,withdrawn))
    || qna_private.helpfulness_counts(p.answer_id,p.revision_id)
    order by p.revision_number desc),'[]'::jsonb),(select count(*)>p_limit from selected) into revisions,more from page p;
  return jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'created_at',a.created_at,'current_revision_id',a.revision_id,
    'revisions',revisions,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;

revoke all on function qna_private.ranked_answers(uuid,text) from public,anon,authenticated;
revoke all on function public.get_public_qna(uuid,integer,integer,text),public.get_public_qna(uuid,integer,integer),
  public.get_public_qna_answer(uuid,text),public.get_public_qna_answer(uuid),public.get_qna_answer_revision(uuid,uuid),
  public.get_qna_answer_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.get_public_qna(uuid,integer,integer,text),public.get_public_qna(uuid,integer,integer),
  public.get_public_qna_answer(uuid,text),public.get_public_qna_answer(uuid),public.get_qna_answer_revision(uuid,uuid),
  public.get_qna_answer_history(uuid,integer,integer) to anon,authenticated;

commit;
