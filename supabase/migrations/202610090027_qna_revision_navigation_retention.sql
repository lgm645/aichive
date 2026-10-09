-- Repair deletion attribution and current-answer navigation without rewriting
-- already applied revision migrations or changing Auth privilege/policy axes.
begin;

create or replace function public.delete_qna_question(p_question_id uuid,p_expected_revision_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions;
begin
  select * into writer from auth_private.qna_writer_identity();
  select * into q from qna_private.questions where question_id=p_question_id for update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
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

create or replace function public.get_public_qna_answer(p_answer_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select qna_private.answer_json(a,account.lifecycle='withdrawn',coalesce(a.author_account_id=auth_private.active_account_id(),false))
    || jsonb_build_object('answer_page',1+(select count(*) from qna_private.answers newer
      where newer.question_id=a.question_id and (newer.created_at,newer.answer_id)>(a.created_at,a.answer_id))/20)
  from qna_private.answers a join qna_private.questions q using(question_id)
    join auth_private.accounts account on account.account_id=a.author_account_id where a.answer_id=p_answer_id;
$$;

revoke all on function public.delete_qna_question(uuid,uuid),public.get_public_qna_answer(uuid) from public,anon,authenticated;
grant execute on function public.delete_qna_question(uuid,uuid) to authenticated;
grant execute on function public.get_public_qna_answer(uuid) to anon,authenticated;

commit;
