begin;

-- Private transition audit has no public history RPC. Only opaque concurrency
-- token, current selection time/target and existing public content are exposed.
create or replace function public.get_public_qna(p_question_id uuid,p_answer_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q qna_private.questions; question jsonb; answers jsonb; accepted jsonb; more boolean;
  prior qna_private.acceptance_events; mine uuid:=auth_private.active_account_id();
begin
  if p_question_id is null or p_answer_page is null or p_answer_page not between 1 and 10000 or p_limit is distinct from 20 then
    raise exception 'Invalid query' using errcode='22023'; end if;
  select * into q from qna_private.questions where question_id=p_question_id;
  if not found then return jsonb_build_object('question',null,'answers','[]'::jsonb,'accepted_answer',null,
    'acceptance_token',null,'has_more',false,'page',p_answer_page,'page_size',p_limit); end if;
  select e.* into prior from qna_private.acceptance_state s join qna_private.acceptance_events e using(question_id,event_id)
    where s.question_id=q.question_id;
  select qna_private.question_json(q,a.lifecycle='withdrawn',coalesce(q.author_account_id=mine,false),true)
    || jsonb_build_object('answer_count',(select count(*) from qna_private.answers where question_id=q.question_id))
    into question from auth_private.accounts a where a.account_id=q.author_account_id;
  -- Future approved hiding/removal must filter this public-content join and the
  -- regular-answer query together; it must preserve private events/snapshots.
  select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=mine,false))
    || jsonb_build_object('accepted_revision_id',prior.revision_id,'accepted_at',prior.occurred_at,
      'changed_since_acceptance',a.revision_id<>prior.revision_id) into accepted
    from qna_private.answers a join auth_private.accounts account on account.account_id=a.author_account_id
    where a.question_id=q.question_id and a.answer_id=prior.answer_id;
  with selected as materialized (
    select a.* from qna_private.answers a where a.question_id=p_question_id and a.answer_id is distinct from prior.answer_id
    order by a.created_at desc,a.answer_id desc limit p_limit+1 offset (p_answer_page-1)*p_limit
  ), page as (select * from selected order by created_at desc,answer_id desc limit p_limit)
  select coalesce(jsonb_agg(qna_private.answer_json(p,a.lifecycle='withdrawn',coalesce(p.author_account_id=mine,false))
    order by p.created_at desc,p.answer_id desc),'[]'::jsonb),(select count(*)>p_limit from selected)
    into answers,more from page p join auth_private.accounts a on a.account_id=p.author_account_id;
  return jsonb_build_object('question',question,'answers',answers,'accepted_answer',accepted,'acceptance_token',prior.event_id,
    'has_more',more,'page',p_answer_page,'page_size',p_limit);
end;
$$;

create or replace function public.get_public_qna_answer(p_answer_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=auth_private.active_account_id(),false))
    || jsonb_build_object('answer_page',case when a.answer_id=e.answer_id then 1 else 1+(select count(*) from qna_private.answers newer
      where newer.question_id=a.question_id and newer.answer_id is distinct from e.answer_id
        and (newer.created_at,newer.answer_id)>(a.created_at,a.answer_id))/20 end)
  from qna_private.answers a join qna_private.questions q using(question_id)
    join auth_private.accounts account on account.account_id=a.author_account_id
    left join qna_private.acceptance_state s on s.question_id=q.question_id
    left join qna_private.acceptance_events e on e.event_id=s.event_id where a.answer_id=p_answer_id;
$$;

create function public.get_qna_answer_revision(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('answer_id',r.answer_id,'question_id',a.question_id,'revision_id',r.revision_id,
    'revision_number',r.revision_number,'revision_at',r.revision_at,'is_current',r.revision_id=a.revision_id,
    'body',r.body,'answer_type',r.answer_type,'source_description',r.source_description,'experience_period',r.experience_period,
    'has_evidence',r.evidence_upload_id is not null,'author',qna_private.author_json(r.author_nickname,r.author_cohort,account.lifecycle='withdrawn'))
  from qna_private.answer_revisions r join qna_private.answers a using(answer_id) join qna_private.questions q using(question_id)
    join auth_private.accounts account on account.account_id=a.author_account_id
  where r.answer_id=p_answer_id and r.revision_id=p_revision_id;
$$;
revoke all on function public.get_public_qna(uuid,integer,integer),public.get_public_qna_answer(uuid),public.get_qna_answer_revision(uuid,uuid) from public,anon,authenticated;
grant execute on function public.get_public_qna(uuid,integer,integer),public.get_public_qna_answer(uuid),public.get_qna_answer_revision(uuid,uuid) to anon,authenticated;

commit;
