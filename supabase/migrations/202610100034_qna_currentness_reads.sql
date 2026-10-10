begin;

-- Aggregate-only D-09 composition; D-10 state and D-11 sorting remain unchanged.
create or replace function qna_private.answer_json(a qna_private.answers,withdrawn boolean,mine boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'body',a.body,'answer_type',a.answer_type,
    'source_description',a.source_description,'experience_period',a.experience_period,'has_evidence',a.evidence_upload_id is not null,
    'author',qna_private.author_json(a.author_nickname,a.author_cohort,withdrawn),'created_at',a.created_at,'is_mine',mine,
    'revision_id',a.revision_id,'revision_number',a.revision_number,'edited_at',a.edited_at)
    || qna_private.helpfulness_counts(a.answer_id,a.revision_id) || qna_private.my_helpfulness(a.answer_id,a.revision_id) || jsonb_build_object('currentness',qna_private.currentness_summary(a.answer_id,a.revision_id));
$$;

create or replace function public.get_qna_answer_revision(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('answer_id',r.answer_id,'question_id',a.question_id,'revision_id',r.revision_id,
    'revision_number',r.revision_number,'revision_at',r.revision_at,'is_current',r.revision_id=a.revision_id,
    'body',r.body,'answer_type',r.answer_type,'source_description',r.source_description,'experience_period',r.experience_period,
    'has_evidence',r.evidence_upload_id is not null,'author',qna_private.author_json(r.author_nickname,r.author_cohort,account.lifecycle='withdrawn'))
    || qna_private.helpfulness_counts(r.answer_id,r.revision_id) || jsonb_build_object('currentness',qna_private.currentness_summary(r.answer_id,r.revision_id))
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
    || qna_private.helpfulness_counts(p.answer_id,p.revision_id) || jsonb_build_object('currentness',qna_private.currentness_summary(p.answer_id,p.revision_id))
    order by p.revision_number desc),'[]'::jsonb),(select count(*)>p_limit from selected) into revisions,more from page p;
  return jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'created_at',a.created_at,'current_revision_id',a.revision_id,
    'revisions',revisions,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;

revoke all on function qna_private.answer_json(qna_private.answers,boolean,boolean) from public,anon,authenticated;
revoke all on function public.get_qna_answer_revision(uuid,uuid),public.get_qna_answer_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.get_qna_answer_revision(uuid,uuid),public.get_qna_answer_history(uuid,integer,integer) to anon,authenticated;

commit;
