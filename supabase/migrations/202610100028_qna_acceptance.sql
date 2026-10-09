begin;

-- No content/revision backfill or mutation. Historical targets remain retained.
alter table qna_private.answers add constraint qna_answer_question_identity unique(question_id,answer_id);
create table qna_private.acceptance_events (
  event_id uuid primary key default gen_random_uuid(),
  question_id uuid not null references qna_private.questions(question_id) on delete restrict,
  actor_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  occurred_at timestamptz not null default clock_timestamp(),
  previous_event_id uuid,
  previous_answer_id uuid,
  previous_revision_id uuid,
  answer_id uuid,
  revision_id uuid,
  unique(question_id,event_id),
  foreign key(question_id,previous_event_id) references qna_private.acceptance_events(question_id,event_id) on delete restrict,
  foreign key(question_id,previous_answer_id) references qna_private.answers(question_id,answer_id) on delete restrict,
  foreign key(previous_answer_id,previous_revision_id) references qna_private.answer_revisions(answer_id,revision_id) on delete restrict,
  foreign key(question_id,answer_id) references qna_private.answers(question_id,answer_id) on delete restrict,
  foreign key(answer_id,revision_id) references qna_private.answer_revisions(answer_id,revision_id) on delete restrict,
  check((previous_answer_id is null)=(previous_revision_id is null)),
  check((answer_id is null)=(revision_id is null)),
  check(answer_id is distinct from previous_answer_id),
  check(previous_event_id is not null or previous_answer_id is null)
);
create index qna_acceptance_history on qna_private.acceptance_events(question_id,occurred_at,event_id);
create table qna_private.acceptance_state (
  question_id uuid primary key references qna_private.questions(question_id) on delete restrict,
  event_id uuid not null,
  foreign key(question_id,event_id) references qna_private.acceptance_events(question_id,event_id) on delete restrict
);
create function qna_private.guard_acceptance_event() returns trigger
language plpgsql set search_path='' as $$
begin
  raise exception 'Immutable acceptance history' using errcode='42501';
end;
$$;
create trigger qna_acceptance_event_guard before update or delete on qna_private.acceptance_events
  for each row execute function qna_private.guard_acceptance_event();

create function public.set_qna_acceptance(p_question_id uuid,p_answer_id uuid,p_expected_event_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; q qna_private.questions; prior qna_private.acceptance_events; target qna_private.answers; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_question_id is null then raise exception 'Invalid question' using errcode='22023'; end if;
  -- Compatible with edit's parent KEY SHARE; then SHARE locks the exact revision.
  -- All accept/change/cancel operations share this lock and the writer account lock.
  select * into q from qna_private.questions where question_id=p_question_id for no key update;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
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

alter table qna_private.acceptance_events enable row level security;
alter table qna_private.acceptance_state enable row level security;
revoke all on qna_private.acceptance_events,qna_private.acceptance_state from public,anon,authenticated;
revoke all on function qna_private.guard_acceptance_event() from public,anon,authenticated;
revoke all on function public.set_qna_acceptance(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.set_qna_acceptance(uuid,uuid,uuid) to authenticated;

commit;
