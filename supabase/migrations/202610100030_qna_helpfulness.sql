begin;

-- A revision owns its votes permanently; no backfill or content mutation.
create table qna_private.helpfulness_events (
  event_id uuid primary key default gen_random_uuid(),
  answer_id uuid not null,
  revision_id uuid not null,
  actor_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  occurred_at timestamptz not null default clock_timestamp(),
  previous_event_id uuid,
  previous_value text check(previous_value in ('helpful','not_helpful')),
  value text check(value in ('helpful','not_helpful')),
  unique(answer_id,revision_id,actor_account_id,event_id),
  foreign key(answer_id,revision_id) references qna_private.answer_revisions(answer_id,revision_id) on delete restrict,
  foreign key(answer_id,revision_id,actor_account_id,previous_event_id)
    references qna_private.helpfulness_events(answer_id,revision_id,actor_account_id,event_id) on delete restrict,
  check(value is distinct from previous_value),
  check(previous_event_id is not null or previous_value is null)
);
create index qna_helpfulness_actor on qna_private.helpfulness_events(actor_account_id);
create table qna_private.helpfulness_state (
  answer_id uuid not null,
  revision_id uuid not null,
  actor_account_id uuid not null,
  event_id uuid not null,
  primary key(answer_id,revision_id,actor_account_id),
  foreign key(answer_id,revision_id,actor_account_id,event_id)
    references qna_private.helpfulness_events(answer_id,revision_id,actor_account_id,event_id) on delete restrict
);
create index qna_helpfulness_state_actor on qna_private.helpfulness_state(actor_account_id);
create function qna_private.guard_helpfulness_event() returns trigger
language plpgsql set search_path='' as $$
begin
  raise exception 'Immutable helpfulness history' using errcode='42501';
end;
$$;
create trigger qna_helpfulness_event_guard before update or delete on qna_private.helpfulness_events
  for each row execute function qna_private.guard_helpfulness_event();

create function public.set_qna_helpfulness(p_answer_id uuid,p_expected_revision_id uuid,p_value text,p_expected_event_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; target qna_private.answers; qid uuid; prior qna_private.helpfulness_events; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_answer_id is null or p_expected_revision_id is null or (p_value is not null and p_value not in ('helpful','not_helpful')) then
    raise exception 'Invalid helpfulness' using errcode='22023'; end if;
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.questions where question_id=qid for key share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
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

-- Counts come from authoritative states, never increment/decrement counters.
create function qna_private.helpfulness_counts(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('helpful_count',count(*) filter(where e.value='helpful'),
    'not_helpful_count',count(*) filter(where e.value='not_helpful'))
  from qna_private.helpfulness_state s join qna_private.helpfulness_events e using(answer_id,revision_id,actor_account_id,event_id)
  where s.answer_id=p_answer_id and s.revision_id=p_revision_id;
$$;
create function qna_private.my_helpfulness(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('my_helpfulness',e.value,'helpfulness_token',e.event_id)
  from (select auth_private.active_account_id() as account_id) mine
    left join qna_private.helpfulness_state s on s.answer_id=p_answer_id and s.revision_id=p_revision_id and s.actor_account_id=mine.account_id
    left join qna_private.helpfulness_events e using(answer_id,revision_id,actor_account_id,event_id);
$$;
create or replace function qna_private.answer_json(a qna_private.answers,withdrawn boolean,mine boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'body',a.body,'answer_type',a.answer_type,
    'source_description',a.source_description,'experience_period',a.experience_period,'has_evidence',a.evidence_upload_id is not null,
    'author',qna_private.author_json(a.author_nickname,a.author_cohort,withdrawn),'created_at',a.created_at,'is_mine',mine,
    'revision_id',a.revision_id,'revision_number',a.revision_number,'edited_at',a.edited_at)
    || qna_private.helpfulness_counts(a.answer_id,a.revision_id) || qna_private.my_helpfulness(a.answer_id,a.revision_id);
$$;

alter table qna_private.helpfulness_events enable row level security;
alter table qna_private.helpfulness_state enable row level security;
revoke all on qna_private.helpfulness_events,qna_private.helpfulness_state from public,anon,authenticated;
revoke all on function qna_private.guard_helpfulness_event(),qna_private.helpfulness_counts(uuid,uuid),qna_private.my_helpfulness(uuid,uuid),
  qna_private.answer_json(qna_private.answers,boolean,boolean) from public,anon,authenticated;
revoke all on function public.set_qna_helpfulness(uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.set_qna_helpfulness(uuid,uuid,text,uuid) to authenticated;

commit;
