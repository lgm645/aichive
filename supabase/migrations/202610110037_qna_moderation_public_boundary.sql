begin;

-- PG-4 B: ordinary reads have one effective parent/answer visibility boundary.
-- Historical migration files and immutable revision/event records remain intact.

create or replace function public.list_public_qna(p_query text default '',p_category text default null,p_page integer default 1,p_limit integer default 20) returns jsonb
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
    where qna_private.question_visible(q.question_id) and (terms is null or q.search_document @@ terms) and (p_category is null or q.category=p_category)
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

create or replace function qna_private.ranked_answers(p_question_id uuid,p_sort text) returns table(answer_id uuid,rank_no bigint)
language sql stable set search_path='' as $$
  select a.answer_id,row_number() over(order by
    case when p_sort='helpful' then (qna_private.helpfulness_counts(a.answer_id,a.revision_id)->>'helpful_count')::bigint end desc,
    a.created_at desc,a.answer_id desc)
  from qna_private.answers a
    left join qna_private.acceptance_state s on s.question_id=a.question_id
    left join qna_private.acceptance_events e on e.event_id=s.event_id
  where a.question_id=p_question_id and qna_private.answer_visible(a.answer_id)
    and (not coalesce(qna_private.answer_visible(e.answer_id),false) or a.answer_id is distinct from e.answer_id);
$$;

create or replace function public.get_public_qna(p_question_id uuid,p_answer_page integer,p_limit integer,p_sort text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q qna_private.questions; question jsonb; answers jsonb; accepted jsonb; more boolean;
  prior qna_private.acceptance_events; mine uuid:=auth_private.active_account_id();
begin
  if p_question_id is null or p_answer_page is null or p_answer_page not between 1 and 10000 or p_limit is distinct from 20
    or p_sort is null or p_sort not in ('newest','helpful') then raise exception 'Invalid query' using errcode='22023'; end if;
  select * into q from qna_private.questions where question_id=p_question_id;
  if not found then return jsonb_build_object('question',null,'answers','[]'::jsonb,'accepted_answer',null,
    'acceptance_token',null,'has_more',false,'page',p_answer_page,'page_size',p_limit,'sort',p_sort); end if;
  if not qna_private.question_visible(p_question_id) then return jsonb_build_object('hidden',true,'kind','question','question_id',p_question_id); end if;
  select e.* into prior from qna_private.acceptance_state s join qna_private.acceptance_events e using(question_id,event_id)
    where s.question_id=q.question_id;
  select qna_private.question_json(q,a.lifecycle='withdrawn',coalesce(q.author_account_id=mine,false),true)
    || jsonb_build_object('answer_count',(select count(*) from qna_private.answers where question_id=q.question_id and qna_private.answer_visible(answer_id)))
    into question from auth_private.accounts a where a.account_id=q.author_account_id;
  select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=mine,false))
    || jsonb_build_object('accepted_revision_id',prior.revision_id,'accepted_at',prior.occurred_at,
      'changed_since_acceptance',a.revision_id<>prior.revision_id) into accepted
    from qna_private.answers a join auth_private.accounts account on account.account_id=a.author_account_id
    where a.question_id=q.question_id and a.answer_id=prior.answer_id and qna_private.answer_visible(a.answer_id);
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

create or replace function public.get_public_qna_answer(p_answer_id uuid,p_sort text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if p_answer_id is null or p_sort is null or p_sort not in ('newest','helpful') then raise exception 'Invalid query' using errcode='22023'; end if;
  if exists(select 1 from qna_private.answers where answer_id=p_answer_id)
    and not qna_private.answer_visible(p_answer_id) then return jsonb_build_object('hidden',true,'kind','answer','answer_id',p_answer_id); end if;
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

create or replace function public.get_qna_question_history(p_question_id uuid,p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q qna_private.questions; withdrawn boolean; revisions jsonb; more boolean;
begin
  if p_question_id is null or p_page is null or p_page not between 1 and 10000 or p_limit is distinct from 20 then
    raise exception 'Invalid query' using errcode='22023'; end if;
  select * into q from qna_private.questions where question_id=p_question_id;
  if not found then return null; end if;
  if not qna_private.question_visible(p_question_id) then return jsonb_build_object('hidden',true,'kind','question','question_id',p_question_id); end if;
  select lifecycle='withdrawn' into withdrawn from auth_private.accounts where account_id=q.author_account_id;
  with selected as materialized (
    select * from qna_private.question_revisions where question_id=q.question_id
    order by revision_number desc limit p_limit+1 offset (p_page-1)*p_limit
  ), page as (select * from selected order by revision_number desc limit p_limit)
  select coalesce(jsonb_agg(jsonb_build_object('question_id',p.question_id,'revision_id',p.revision_id,
    'revision_number',p.revision_number,'revision_at',p.revision_at,'is_current',p.revision_id=q.revision_id,
    'title',p.title,'body',p.body,'category',p.category,'author',qna_private.author_json(p.author_nickname,p.author_cohort,withdrawn))
    order by p.revision_number desc),'[]'::jsonb),(select count(*)>p_limit from selected) into revisions,more from page p;
  return jsonb_build_object('question_id',q.question_id,'created_at',q.created_at,'current_revision_id',q.revision_id,
    'revisions',revisions,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;

create or replace function public.get_qna_answer_history(p_answer_id uuid,p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a qna_private.answers; withdrawn boolean; revisions jsonb; more boolean;
begin
  if p_answer_id is null or p_page is null or p_page not between 1 and 10000 or p_limit is distinct from 20 then
    raise exception 'Invalid query' using errcode='22023'; end if;
  select x.* into a from qna_private.answers x join qna_private.questions q using(question_id) where x.answer_id=p_answer_id;
  if not found then return null; end if;
  if not qna_private.answer_visible(p_answer_id) then return jsonb_build_object('hidden',true,'kind','answer','answer_id',p_answer_id); end if;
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

create or replace function public.get_qna_answer_revision(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('answer_id',r.answer_id,'question_id',a.question_id,'revision_id',r.revision_id,
    'revision_number',r.revision_number,'revision_at',r.revision_at,'is_current',r.revision_id=a.revision_id,
    'body',r.body,'answer_type',r.answer_type,'source_description',r.source_description,'experience_period',r.experience_period,
    'has_evidence',r.evidence_upload_id is not null,'author',qna_private.author_json(r.author_nickname,r.author_cohort,account.lifecycle='withdrawn'))
    || qna_private.helpfulness_counts(r.answer_id,r.revision_id) || jsonb_build_object('currentness',qna_private.currentness_summary(r.answer_id,r.revision_id))
  from qna_private.answer_revisions r join qna_private.answers a using(answer_id) join qna_private.questions q using(question_id)
    join auth_private.accounts account on account.account_id=a.author_account_id
  where r.answer_id=p_answer_id and r.revision_id=p_revision_id and qna_private.answer_visible(p_answer_id)
  union all
  select jsonb_build_object('hidden',true,'kind','answer','answer_id',p_answer_id)
    where exists(select 1 from qna_private.answers where answer_id=p_answer_id)
      and not qna_private.answer_visible(p_answer_id);
$$;

create or replace function public.get_my_qna_currentness(p_answer_ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare mine uuid:=auth_private.active_account_id();
begin
  if mine is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_answer_ids is null or cardinality(p_answer_ids) not between 1 and 21
    or array_ndims(p_answer_ids) is distinct from 1 or array_position(p_answer_ids,null) is not null
    or cardinality(p_answer_ids)<>(select count(distinct id) from unnest(p_answer_ids) id) then
    raise exception 'Invalid personal state query' using errcode='22023'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('answer_id',a.answer_id,'revision_id',a.revision_id,'value',e.value,'token',e.state_token)
    order by a.answer_id),'[]'::jsonb)
    from qna_private.answers a join qna_private.questions q using(question_id)
      left join qna_private.currentness_state s on s.answer_id=a.answer_id and s.revision_id=a.revision_id and s.actor_account_id=mine
      left join qna_private.currentness_events e on e.event_id=s.event_id
    where a.answer_id=any(p_answer_ids) and qna_private.answer_visible(a.answer_id));
end;
$$;

create or replace function public.edit_qna_question(p_question_id uuid,p_expected_revision_id uuid,p_title text,p_body text,p_category text,p_preserve_topic boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions; s qna_private.settings; clean_title text; clean_body text; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  select * into q from qna_private.questions where question_id=p_question_id for update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(q.question_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  if q.author_account_id<>writer.account_id then raise exception 'Author required' using errcode='42501'; end if;
  if p_expected_revision_id is distinct from q.revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  if q.first_answer_at is not null or exists(select 1 from qna_private.answers where question_id=q.question_id) then
    raise exception 'Question locked after first answer' using errcode='P2101'; end if;
  select * into strict s from qna_private.settings where singleton;
  if p_title is null or char_length(p_title)>s.title_max*4+32 or p_body is null or char_length(p_body)>s.body_max*4+32
    or p_category is null or p_category not in ('academic','courses','scholarships','campus','other') then
    raise exception 'Invalid question' using errcode='22023'; end if;
  clean_title:=qna_private.normalized_text(p_title,true); clean_body:=qna_private.normalized_text(p_body);
  if char_length(clean_title) not between 1 and s.title_max or char_length(clean_body) not between 1 and s.body_max then
    raise exception 'Invalid question' using errcode='22023'; end if;
  if row(clean_title,clean_body,p_category) is not distinct from row(q.title,q.body,q.category) then return q.revision_id; end if;
  perform qna_private.consume_write(writer.account_id,'question');
  update qna_private.questions set title=clean_title,body=clean_body,category=p_category
    where question_id=q.question_id returning revision_id into id;
  return id;
end;
$$;

create or replace function public.delete_qna_question(p_question_id uuid,p_expected_revision_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions;
begin
  select * into writer from auth_private.qna_writer_identity();
  select * into q from qna_private.questions where question_id=p_question_id for update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(q.question_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  if q.author_account_id<>writer.account_id then raise exception 'Author required' using errcode='42501'; end if;
  if p_expected_revision_id is distinct from q.revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  if q.first_answer_at is not null or exists(select 1 from qna_private.answers where question_id=q.question_id) then
    raise exception 'Question has answers' using errcode='P1702'; end if;
  perform qna_private.consume_write(writer.account_id,'question');
  update qna_private.evidence_uploads set state='abandoned' where question_id=q.question_id and state='pending';
  delete from qna_private.questions where question_id=q.question_id;

  -- The same account lock serializes creation, nickname change and withdrawal.
  -- Active nickname claims remain; only unreferenced historical reservations go.
  delete from auth_private.archive_nickname_reservations r where r.account_id=writer.account_id
    and not exists(select 1 from qna_private.questions x where x.author_account_id=r.account_id
      and auth_private.nickname_comparison_key(x.author_nickname)=r.nickname_key)
    and not exists(select 1 from qna_private.answers x where x.author_account_id=r.account_id
      and auth_private.nickname_comparison_key(x.author_nickname)=r.nickname_key);
  update auth_private.archive_identity set public_attribution=case
    when exists(select 1 from qna_private.questions where author_account_id=writer.account_id)
      or exists(select 1 from qna_private.answers where author_account_id=writer.account_id) then 'retained' else 'none' end
    where account_id=writer.account_id;
end;
$$;

create or replace function public.begin_qna_evidence(p_question_id uuid,p_mime_type text,p_byte_size integer) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_mime_type is null or p_mime_type not in ('image/png','image/jpeg') or p_byte_size is null or p_byte_size not between 1 and 5242880 then
    raise exception 'Invalid evidence' using errcode='22023'; end if;
  perform 1 from qna_private.questions where question_id=p_question_id for share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(p_question_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  perform qna_private.consume_write(writer.account_id,'upload');
  insert into qna_private.evidence_uploads(question_id,author_account_id,mime_type,byte_size)
    values(p_question_id,writer.account_id,p_mime_type,p_byte_size) returning upload_id into id;
  return id;
end;
$$;

create or replace function public.create_qna_answer(p_question_id uuid,p_body text,p_answer_type text,
  p_source_description text default null,p_experience_period text default null,p_evidence_upload_id uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; s qna_private.settings; body text; source text; period text; slot qna_private.evidence_uploads; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  perform 1 from qna_private.questions where question_id=p_question_id for share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(p_question_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  select * into strict s from qna_private.settings where singleton;
  if p_body is null or char_length(p_body)>s.body_max*4+32 or p_answer_type is null or p_answer_type not in ('official','experience','opinion')
    or char_length(p_source_description)>1232 or char_length(p_experience_period)>352 then
    raise exception 'Invalid answer' using errcode='22023'; end if;
  body:=qna_private.normalized_text(p_body); source:=qna_private.normalized_text(p_source_description,true); period:=qna_private.normalized_text(p_experience_period,true);
  if char_length(body) not between 1 and s.body_max
    or (p_answer_type='official' and (source is null or char_length(source) not between 1 and 300 or period is not null or p_evidence_upload_id is null))
    or (p_answer_type='experience' and (period is null or char_length(period) not between 1 and 80 or source is not null or p_evidence_upload_id is not null))
    or (p_answer_type='opinion' and (source is not null or period is not null or p_evidence_upload_id is not null)) then
    raise exception 'Invalid answer' using errcode='22023'; end if;
  if p_answer_type='official' then
    select * into slot from qna_private.evidence_uploads where upload_id=p_evidence_upload_id for update;
    if not found or slot.author_account_id<>writer.account_id or slot.question_id<>p_question_id or slot.state<>'pending' or slot.expires_at<=clock_timestamp() then
      raise exception 'Evidence unavailable' using errcode='42501'; end if;
    if not qna_private.evidence_object_ready(slot.upload_id) then
      raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  perform qna_private.consume_write(writer.account_id,'answer');
  insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,source_description,experience_period,evidence_upload_id)
    values(p_question_id,writer.account_id,writer.nickname,writer.cohort,body,p_answer_type,source,period,p_evidence_upload_id) returning answer_id into id;
  if p_evidence_upload_id is not null then update qna_private.evidence_uploads set state='attached' where upload_id=p_evidence_upload_id; end if;
  perform auth_private.retain_qna_attribution(writer.account_id,writer.nickname);
  return id;
end;
$$;

create or replace function public.edit_qna_answer(p_answer_id uuid,p_expected_revision_id uuid,p_body text,p_answer_type text,
  p_source_description text default null,p_experience_period text default null,p_evidence_upload_id uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; a qna_private.answers; qid uuid; s qna_private.settings; clean_body text; source text; period text;
  evidence uuid; slot qna_private.evidence_uploads; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.questions where question_id=qid for share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(qid) or not qna_private.answer_visible(p_answer_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  select * into a from qna_private.answers where answer_id=p_answer_id for update;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  if a.author_account_id<>writer.account_id then raise exception 'Author required' using errcode='42501'; end if;
  if p_expected_revision_id is distinct from a.revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  select * into strict s from qna_private.settings where singleton;
  if p_body is null or char_length(p_body)>s.body_max*4+32 or p_answer_type is null or p_answer_type not in ('official','experience','opinion')
    or char_length(p_source_description)>1232 or char_length(p_experience_period)>352 then
    raise exception 'Invalid answer' using errcode='22023'; end if;
  clean_body:=qna_private.normalized_text(p_body); source:=qna_private.normalized_text(p_source_description,true); period:=qna_private.normalized_text(p_experience_period,true);
  evidence:=case when p_answer_type='official' then coalesce(p_evidence_upload_id,a.evidence_upload_id) else p_evidence_upload_id end;
  if char_length(clean_body) not between 1 and s.body_max
    or (p_answer_type='official' and (source is null or char_length(source) not between 1 and 300 or period is not null or evidence is null))
    or (p_answer_type='experience' and (period is null or char_length(period) not between 1 and 80 or source is not null or evidence is not null))
    or (p_answer_type='opinion' and (source is not null or period is not null or evidence is not null)) then
    raise exception 'Invalid answer' using errcode='22023'; end if;
  if p_answer_type='official' then
    select * into slot from qna_private.evidence_uploads where upload_id=evidence for update;
    if not found or slot.author_account_id<>writer.account_id or slot.question_id is distinct from a.question_id
      or (p_evidence_upload_id is not null and (slot.state<>'pending' or slot.expires_at<=clock_timestamp()))
      or (p_evidence_upload_id is null and (a.answer_type<>'official' or slot.state<>'attached')) then
      raise exception 'Evidence unavailable' using errcode='42501'; end if;
    if not qna_private.evidence_object_ready(slot.upload_id) then
      raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  if row(clean_body,p_answer_type,source,period,evidence) is not distinct from row(a.body,a.answer_type,a.source_description,a.experience_period,a.evidence_upload_id) then
    return a.revision_id; end if;
  perform qna_private.consume_write(writer.account_id,'answer');
  update qna_private.answers set body=clean_body,answer_type=p_answer_type,source_description=source,
    experience_period=period,evidence_upload_id=evidence where answer_id=a.answer_id returning revision_id into id;
  if p_evidence_upload_id is not null then update qna_private.evidence_uploads set state='attached' where upload_id=p_evidence_upload_id; end if;
  return id;
end;
$$;

create or replace function public.set_qna_acceptance(p_question_id uuid,p_answer_id uuid,p_expected_event_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions; prior qna_private.acceptance_events; target qna_private.answers; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_question_id is null then raise exception 'Invalid question' using errcode='22023'; end if;
  -- Compatible with edit's parent KEY SHARE; then SHARE locks the exact revision.
  -- All accept/change/cancel operations share this lock and the writer account lock.
  select * into q from qna_private.questions where question_id=p_question_id for no key update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(q.question_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  if q.author_account_id<>writer.account_id then raise exception 'Author required' using errcode='42501'; end if;
  select e.* into prior from qna_private.acceptance_state s join qna_private.acceptance_events e using(question_id,event_id)
    where s.question_id=q.question_id;
  if p_expected_event_id is distinct from prior.event_id then
    -- Exact replay of the immediately committed transition is harmless. A token
    -- from any earlier state (including ABA after cancellation) still conflicts.
    if prior.event_id is not null and prior.previous_event_id is not distinct from p_expected_event_id
      and prior.answer_id is not distinct from p_answer_id then return prior.event_id; end if;
    raise exception 'Acceptance conflict' using errcode='40001';
  end if;
  if p_answer_id is not null then
    select * into target from qna_private.answers where answer_id=p_answer_id and question_id=q.question_id for share;
    if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
    if not qna_private.answer_visible(p_answer_id) then raise exception 'Content hidden' using errcode='P2501'; end if;
  end if;
  if prior.answer_id is not distinct from p_answer_id then return prior.event_id; end if;
  insert into qna_private.acceptance_events(question_id,actor_account_id,previous_event_id,previous_answer_id,previous_revision_id,answer_id,revision_id)
    values(q.question_id,writer.account_id,prior.event_id,prior.answer_id,prior.revision_id,p_answer_id,target.revision_id)
    returning event_id into id;
  insert into qna_private.acceptance_state values(q.question_id,id)
    on conflict(question_id) do update set event_id=excluded.event_id;
  return id;
end;
$$;

create or replace function public.set_qna_helpfulness(p_answer_id uuid,p_expected_revision_id uuid,p_value text,p_expected_event_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; target qna_private.answers; qid uuid; prior qna_private.helpfulness_events; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_answer_id is null or p_expected_revision_id is null or (p_value is not null and p_value not in ('helpful','not_helpful')) then
    raise exception 'Invalid helpfulness' using errcode='22023'; end if;
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.questions where question_id=qid for share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(qid) or not qna_private.answer_visible(p_answer_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  -- SHARE pins the revision against edits; independent voters need no exclusive
  -- answer lock. Writer account lock serializes one actor's transitions and auth.
  select * into target from qna_private.answers where answer_id=p_answer_id for share;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  if target.author_account_id=writer.account_id then raise exception 'Self vote forbidden' using errcode='42501'; end if;
  if target.revision_id is distinct from p_expected_revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  select e.* into prior from qna_private.helpfulness_state s join qna_private.helpfulness_events e
    using(answer_id,revision_id,actor_account_id,event_id)
    where s.answer_id=target.answer_id and s.revision_id=target.revision_id and s.actor_account_id=writer.account_id;
  if p_expected_event_id is distinct from prior.event_id then
    if prior.event_id is not null and prior.previous_event_id is not distinct from p_expected_event_id
      and prior.value is not distinct from p_value then return prior.event_id; end if;
    raise exception 'Helpfulness conflict' using errcode='40001';
  end if;
  if prior.value is not distinct from p_value then return prior.event_id; end if;
  insert into qna_private.helpfulness_events(answer_id,revision_id,actor_account_id,previous_event_id,previous_value,value)
    values(target.answer_id,target.revision_id,writer.account_id,prior.event_id,prior.value,p_value) returning event_id into id;
  insert into qna_private.helpfulness_state values(target.answer_id,target.revision_id,writer.account_id,id)
    on conflict(answer_id,revision_id,actor_account_id) do update set event_id=excluded.event_id;
  return id;
end;
$$;

create or replace function public.set_qna_currentness(p_answer_id uuid,p_expected_revision_id uuid,p_value text,p_expected_token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; target qna_private.answers; qid uuid; prior qna_private.currentness_events;
  previous_token uuid; id uuid; token uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_answer_id is null or p_expected_revision_id is null or (p_value is not null and p_value not in ('valid','changed','inaccurate')) then
    raise exception 'Invalid currentness' using errcode='22023'; end if;
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.questions where question_id=qid for share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if not qna_private.question_visible(qid) or not qna_private.answer_visible(p_answer_id) then
    raise exception 'Content hidden' using errcode='P2501'; end if;
  -- Same ordering as existing writers: actor/eligibility, parent, answer.
  -- SHARE pins the revision against edit UPDATE without excluding other voters.
  select * into target from qna_private.answers where answer_id=p_answer_id for share;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  if target.author_account_id=writer.account_id then raise exception 'Self evaluation forbidden' using errcode='42501'; end if;
  if target.revision_id is distinct from p_expected_revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  select e.* into prior from qna_private.currentness_state s join qna_private.currentness_events e
    using(answer_id,revision_id,actor_account_id,event_id)
    where s.answer_id=target.answer_id and s.revision_id=target.revision_id and s.actor_account_id=writer.account_id;
  if p_expected_token is distinct from prior.state_token then
    select state_token into previous_token from qna_private.currentness_events where event_id=prior.previous_event_id;
    if prior.event_id is not null and previous_token is not distinct from p_expected_token
      and prior.value is not distinct from p_value then return prior.state_token; end if;
    raise exception 'Currentness conflict' using errcode='40001';
  end if;
  if prior.value is not distinct from p_value then return prior.state_token; end if;
  insert into qna_private.currentness_events(answer_id,revision_id,actor_account_id,previous_event_id,previous_value,value)
    values(target.answer_id,target.revision_id,writer.account_id,prior.event_id,prior.value,p_value)
    returning event_id,state_token into id,token;
  insert into qna_private.currentness_state values(target.answer_id,target.revision_id,writer.account_id,id)
    on conflict(answer_id,revision_id,actor_account_id) do update set event_id=excluded.event_id;
  return token;
end;
$$;

-- CREATE OR REPLACE preserves each established RPC grant/signature.
revoke all on function qna_private.ranked_answers(uuid,text) from public,anon,authenticated;
commit;
