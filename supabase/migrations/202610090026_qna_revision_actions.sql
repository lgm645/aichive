begin;

create function public.edit_qna_question(p_question_id uuid,p_expected_revision_id uuid,p_title text,p_body text,p_category text,p_preserve_topic boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions; s qna_private.settings; clean_title text; clean_body text; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  select * into q from qna_private.questions where question_id=p_question_id for update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if q.author_account_id<>writer.account_id then raise exception 'Author required' using errcode='42501'; end if;
  if p_expected_revision_id is distinct from q.revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  -- Human-approved author attestation, not an objective semantic classifier.
  -- This check runs after the same lock used by deletion and first-answer creation.
  if q.first_answer_at is not null and p_preserve_topic is distinct from true then
    raise exception 'Topic confirmation required' using errcode='P1701'; end if;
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

create function public.delete_qna_question(p_question_id uuid,p_expected_revision_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions;
begin
  select * into writer from auth_private.qna_writer_identity();
  -- KEY SHARE in create_qna_answer/begin_qna_evidence conflicts with this lock.
  select * into q from qna_private.questions where question_id=p_question_id for update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  if q.author_account_id<>writer.account_id then raise exception 'Author required' using errcode='42501'; end if;
  if p_expected_revision_id is distinct from q.revision_id then raise exception 'Revision conflict' using errcode='40001'; end if;
  if q.first_answer_at is not null or exists(select 1 from qna_private.answers where question_id=q.question_id) then
    raise exception 'Question has answers' using errcode='P1702'; end if;
  perform qna_private.consume_write(writer.account_id,'question');
  update qna_private.evidence_uploads set state='abandoned' where question_id=q.question_id and state='pending';
  delete from qna_private.questions where question_id=q.question_id;
end;
$$;

create or replace function public.abandon_qna_evidence(p_upload_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; slot qna_private.evidence_uploads;
begin
  select a.account_id into owner_id from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.auth_user_id=auth.uid() and u.email_confirmed_at is not null for update of a;
  if owner_id is null then return false; end if;
  select * into slot from qna_private.evidence_uploads where upload_id=p_upload_id and author_account_id=owner_id for update;
  if not found or slot.state='attached' then return false; end if;
  if slot.state='pending' then update qna_private.evidence_uploads set state='abandoned' where upload_id=slot.upload_id; end if;
  -- Deleted-parent slots are already abandoned; retryable compensation remains safe.
  return true;
end;
$$;

create function public.edit_qna_answer(p_answer_id uuid,p_expected_revision_id uuid,p_body text,p_answer_type text,
  p_source_description text default null,p_experience_period text default null,p_evidence_upload_id uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; a qna_private.answers; qid uuid; s qna_private.settings; clean_body text; source text; period text;
  evidence uuid; slot qna_private.evidence_uploads; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.questions where question_id=qid for key share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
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
    if not exists(select 1 from storage.objects where bucket_id='qna-evidence' and name=slot.upload_id::text
      and metadata->>'mimetype'=slot.mime_type and (metadata->>'size')::bigint=slot.byte_size) then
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

create function public.get_public_qna_answer(p_answer_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=auth_private.active_account_id(),false))
  from qna_private.answers a join qna_private.questions q using(question_id)
    join auth_private.accounts account on account.account_id=a.author_account_id where a.answer_id=p_answer_id;
$$;

create function public.get_qna_question_history(p_question_id uuid,p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q qna_private.questions; withdrawn boolean; revisions jsonb; more boolean;
begin
  if p_question_id is null or p_page is null or p_page not between 1 and 10000 or p_limit is distinct from 20 then
    raise exception 'Invalid query' using errcode='22023'; end if;
  select * into q from qna_private.questions where question_id=p_question_id;
  if not found then return null; end if;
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

create function public.get_qna_answer_history(p_answer_id uuid,p_page integer default 1,p_limit integer default 20) returns jsonb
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
    order by p.revision_number desc),'[]'::jsonb),(select count(*)>p_limit from selected) into revisions,more from page p;
  return jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'created_at',a.created_at,'current_revision_id',a.revision_id,
    'revisions',revisions,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;

create function public.public_qna_revision_evidence(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('object_name',e.upload_id,'mime_type',e.mime_type,'byte_size',e.byte_size)
  from qna_private.answer_revisions r join qna_private.answers a using(answer_id)
    join qna_private.questions q on q.question_id=a.question_id
    join qna_private.evidence_uploads e on e.upload_id=r.evidence_upload_id
  where r.answer_id=p_answer_id and r.revision_id=p_revision_id and r.answer_type='official' and e.state='attached';
$$;

revoke all on function public.edit_qna_question(uuid,uuid,text,text,text,boolean),public.delete_qna_question(uuid,uuid),
  public.edit_qna_answer(uuid,uuid,text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.edit_qna_question(uuid,uuid,text,text,text,boolean),public.delete_qna_question(uuid,uuid),
  public.edit_qna_answer(uuid,uuid,text,text,text,text,uuid) to authenticated;
revoke all on function public.get_public_qna_answer(uuid),public.get_qna_question_history(uuid,integer,integer),
  public.get_qna_answer_history(uuid,integer,integer),public.public_qna_revision_evidence(uuid,uuid) from public,anon,authenticated;
grant execute on function public.get_public_qna_answer(uuid),public.get_qna_question_history(uuid,integer,integer),
  public.get_qna_answer_history(uuid,integer,integer),public.public_qna_revision_evidence(uuid,uuid) to anon,authenticated;

commit;
