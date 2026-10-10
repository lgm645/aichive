begin;

-- Independent D-09 history. Internal event IDs never leave this schema;
-- the actor's optimistic state token is unrelated to the event ID.
create table qna_private.currentness_events (
  event_id uuid primary key default gen_random_uuid(),
  state_token uuid not null unique default gen_random_uuid(),
  answer_id uuid not null,
  revision_id uuid not null,
  actor_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  occurred_at timestamptz not null default clock_timestamp(),
  previous_event_id uuid,
  previous_value text check(previous_value in ('valid','changed','inaccurate')),
  value text check(value in ('valid','changed','inaccurate')),
  unique(answer_id,revision_id,actor_account_id,event_id),
  foreign key(answer_id,revision_id) references qna_private.answer_revisions(answer_id,revision_id) on delete restrict,
  foreign key(answer_id,revision_id,actor_account_id,previous_event_id)
    references qna_private.currentness_events(answer_id,revision_id,actor_account_id,event_id) on delete restrict,
  check(value is distinct from previous_value),
  check(previous_event_id is not null or previous_value is null)
);
create index qna_currentness_actor on qna_private.currentness_events(actor_account_id);
create index qna_currentness_reports on qna_private.currentness_events(answer_id,revision_id,occurred_at) where value='changed';
create table qna_private.currentness_state (
  answer_id uuid not null,
  revision_id uuid not null,
  actor_account_id uuid not null,
  event_id uuid not null,
  primary key(answer_id,revision_id,actor_account_id),
  foreign key(answer_id,revision_id,actor_account_id,event_id)
    references qna_private.currentness_events(answer_id,revision_id,actor_account_id,event_id) on delete restrict
);
create index qna_currentness_state_actor on qna_private.currentness_state(actor_account_id);
create function qna_private.guard_currentness_event() returns trigger
language plpgsql set search_path='' as $$
begin
  raise exception 'Immutable currentness history' using errcode='42501';
end;
$$;
create trigger qna_currentness_event_guard before update or delete on qna_private.currentness_events
  for each row execute function qna_private.guard_currentness_event();

create function public.set_qna_currentness(p_answer_id uuid,p_expected_revision_id uuid,p_value text,p_expected_token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; target qna_private.answers; qid uuid; prior qna_private.currentness_events;
  previous_token uuid; id uuid; token uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_answer_id is null or p_expected_revision_id is null or (p_value is not null and p_value not in ('valid','changed','inaccurate')) then
    raise exception 'Invalid currentness' using errcode='22023'; end if;
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  if not found then raise exception 'Answer unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.questions where question_id=qid for key share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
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

-- Approved B: current selections own counts and recent selection times;
-- historical changed events independently own first/last report times.
create function qna_private.currentness_summary(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'valid_count',count(*) filter(where e.value='valid'),
    'changed_count',count(*) filter(where e.value='changed'),
    'inaccurate_count',count(*) filter(where e.value='inaccurate'),
    'valid_latest_at',max(e.occurred_at) filter(where e.value='valid'),
    'changed_latest_at',max(e.occurred_at) filter(where e.value='changed'),
    'inaccurate_latest_at',max(e.occurred_at) filter(where e.value='inaccurate'))
    || (select jsonb_build_object('first_changed_report_at',min(occurred_at),'last_changed_report_at',max(occurred_at))
      from qna_private.currentness_events where answer_id=p_answer_id and revision_id=p_revision_id and value='changed')
  from qna_private.currentness_state s join qna_private.currentness_events e using(answer_id,revision_id,actor_account_id,event_id)
  where s.answer_id=p_answer_id and s.revision_id=p_revision_id;
$$;

-- Bounded, authenticated personal state is separate from public answer DTOs.
-- Tokens belong only to the requesting actor and are not internal event IDs.
create function public.get_my_qna_currentness(p_answer_ids uuid[]) returns jsonb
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
    where a.answer_id=any(p_answer_ids));
end;
$$;

alter table qna_private.currentness_events enable row level security;
alter table qna_private.currentness_state enable row level security;
revoke all on qna_private.currentness_events,qna_private.currentness_state from public,anon,authenticated;
revoke all on function qna_private.guard_currentness_event(),qna_private.currentness_summary(uuid,uuid) from public,anon,authenticated;
revoke all on function public.set_qna_currentness(uuid,uuid,text,uuid),public.get_my_qna_currentness(uuid[]) from public,anon,authenticated;
grant execute on function public.set_qna_currentness(uuid,uuid,text,uuid),public.get_my_qna_currentness(uuid[]) to authenticated;

commit;
