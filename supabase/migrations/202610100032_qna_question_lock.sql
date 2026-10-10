begin;

-- Human-approved policy: no ordinary edit after the first registered answer.
-- Preserve the old RPC signature; attestation cannot bypass this lock.
create or replace function public.edit_qna_question(p_question_id uuid,p_expected_revision_id uuid,p_title text,p_body text,p_category text,p_preserve_topic boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions; s qna_private.settings; clean_title text; clean_body text; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  select * into q from qna_private.questions where question_id=p_question_id for update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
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
revoke all on function public.edit_qna_question(uuid,uuid,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.edit_qna_question(uuid,uuid,text,text,text,boolean) to authenticated;

commit;
