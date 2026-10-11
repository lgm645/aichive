begin;

-- Private allegations and operational records never participate in public archive DTOs.
-- Content identifiers intentionally have no FK: a lawful unanswered-question delete
-- must not destroy a submission or be blocked by an allegation.
create table qna_private.report_cases (
  case_id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null unique default gen_random_uuid(),
  reporter_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  target_kind text not null check(target_kind in ('question','answer','user')),
  target_id uuid not null,
  target_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  status text not null default 'pending' check(status in ('pending','reviewing','escalated','dismissed','action_taken')),
  version uuid not null default gen_random_uuid(),
  submitted_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  pending_hide_id uuid
);
create unique index qna_one_unresolved_report on qna_private.report_cases(reporter_account_id,target_kind,target_id)
  where status in ('pending','reviewing','escalated');
create index qna_report_queue on qna_private.report_cases(status,submitted_at,case_id);
create table qna_private.report_submissions (
  submission_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references qna_private.report_cases(case_id) on delete restrict,
  reporter_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  reason_code text not null check(reason_code in ('spam','harassment','privacy','misleading','other')),
  explanation text not null check(char_length(explanation) between 1 and 2000 and explanation=qna_private.normalized_text(explanation)),
  context_kind text not null check(context_kind in ('question','answer')),
  context_id uuid not null,
  context_snapshot jsonb not null,
  submitted_at timestamptz not null default clock_timestamp(),
  unique(case_id,reason_code,explanation,context_kind,context_id)
);
create index qna_report_quota on qna_private.report_submissions(reporter_account_id,submitted_at);
create table qna_private.moderation_events (
  event_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references qna_private.report_cases(case_id) on delete restrict,
  actor_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  operation text not null check(operation in ('review','escalate','dismiss','hide','restore','finalize_hide')),
  previous_version uuid not null,
  version uuid not null,
  previous_status text not null,
  status text not null,
  safe_reason text,
  internal_reason text,
  action_id uuid,
  occurred_at timestamptz not null default clock_timestamp(),
  unique(case_id,version),
  check(safe_reason is null or (char_length(safe_reason) between 1 and 500 and safe_reason=qna_private.normalized_text(safe_reason))),
  check(internal_reason is null or (char_length(internal_reason) between 1 and 2000 and internal_reason=qna_private.normalized_text(internal_reason)))
);
create table qna_private.moderation_hide_requests (
  action_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references qna_private.report_cases(case_id) on delete restrict,
  initiator_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  target_kind text not null check(target_kind in ('question','answer')),
  target_id uuid not null,
  question_id uuid not null,
  target_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  visibility_version uuid not null,
  case_version uuid not null,
  safe_reason text not null check(char_length(safe_reason) between 1 and 500 and safe_reason=qna_private.normalized_text(safe_reason)),
  internal_reason text check(char_length(internal_reason) between 1 and 2000 and internal_reason=qna_private.normalized_text(internal_reason)),
  requested_at timestamptz not null default clock_timestamp()
);
create table qna_private.moderation_actions (
  action_id uuid primary key default gen_random_uuid(),
  case_id uuid not null references qna_private.report_cases(case_id) on delete restrict,
  actor_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  initiator_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  target_kind text not null check(target_kind in ('question','answer')),
  target_id uuid not null,
  target_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  operation text not null check(operation in ('hide','restore')),
  safe_reason text not null check(char_length(safe_reason) between 1 and 500 and safe_reason=qna_private.normalized_text(safe_reason)),
  internal_reason text check(char_length(internal_reason) between 1 and 2000 and internal_reason=qna_private.normalized_text(internal_reason)),
  previous_visibility_version uuid not null,
  visibility_version uuid not null,
  occurred_at timestamptz not null default clock_timestamp()
);
create index qna_owner_actions on qna_private.moderation_actions(target_account_id,occurred_at,action_id);
create table qna_private.reconsideration_requests (
  request_id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null unique default gen_random_uuid(),
  action_id uuid not null references qna_private.moderation_actions(action_id) on delete restrict,
  owner_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  explanation text not null check(char_length(explanation) between 1 and 2000 and explanation=qna_private.normalized_text(explanation)),
  submitted_at timestamptz not null default clock_timestamp(),
  unique(action_id,owner_account_id)
);
create table qna_private.reconsideration_state (
  request_id uuid primary key references qna_private.reconsideration_requests(request_id) on delete restrict,
  status text not null default 'pending' check(status in ('pending','reviewing','closed')),
  version uuid not null default gen_random_uuid(),
  safe_reason text,
  updated_at timestamptz not null default clock_timestamp()
);
create table qna_private.reconsideration_events (
  event_id uuid primary key default gen_random_uuid(),
  request_id uuid not null references qna_private.reconsideration_requests(request_id) on delete restrict,
  actor_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  operation text not null check(operation in ('review','close')),
  previous_version uuid not null,
  version uuid not null,
  previous_status text not null,
  status text not null,
  safe_reason text,
  internal_reason text,
  occurred_at timestamptz not null default clock_timestamp(),
  unique(request_id,version),
  check(safe_reason is null or (char_length(safe_reason) between 1 and 500 and safe_reason=qna_private.normalized_text(safe_reason))),
  check(internal_reason is null or (char_length(internal_reason) between 1 and 2000 and internal_reason=qna_private.normalized_text(internal_reason)))
);

create function qna_private.guard_moderation_history() returns trigger
language plpgsql set search_path='' as $$
begin raise exception 'Immutable moderation history' using errcode='42501'; end;
$$;
create trigger qna_report_submission_immutable before update or delete on qna_private.report_submissions for each row execute function qna_private.guard_moderation_history();
create trigger qna_moderation_event_immutable before update or delete on qna_private.moderation_events for each row execute function qna_private.guard_moderation_history();
create trigger qna_hide_request_immutable before update or delete on qna_private.moderation_hide_requests for each row execute function qna_private.guard_moderation_history();
create trigger qna_moderation_action_immutable before update or delete on qna_private.moderation_actions for each row execute function qna_private.guard_moderation_history();
create trigger qna_reconsideration_request_immutable before update or delete on qna_private.reconsideration_requests for each row execute function qna_private.guard_moderation_history();
create trigger qna_reconsideration_event_immutable before update or delete on qna_private.reconsideration_events for each row execute function qna_private.guard_moderation_history();

-- Reporter gate has no verification/cohort/profile dependency. The account lock
-- serializes supplements, both rolling quotas, withdrawal and restriction checks.
create function qna_private.reporter_id() returns uuid
language plpgsql security definer set search_path='' as $$
declare a auth_private.accounts; restricted boolean;
begin
  perform public.ensure_my_account();
  select x.* into a from auth_private.accounts x join auth.users u on u.id=x.auth_user_id
    where x.auth_user_id=auth.uid() and u.email_confirmed_at is not null for update of x;
  if not found or a.lifecycle<>'active' then raise exception 'Reporting authentication required' using errcode='42501'; end if;
  select r.restricted into restricted from auth_private.operational_restrictions r where r.account_id=a.account_id for share;
  if restricted is distinct from false then raise exception 'Reporting restricted' using errcode='42501'; end if;
  return a.account_id;
end;
$$;
-- Owner recourse deliberately survives verification/restriction changes. It is
-- still bound to the authenticated, active archive identity; withdrawal denies.
create function qna_private.recourse_owner_id() returns uuid
language plpgsql security definer set search_path='' as $$
declare a auth_private.accounts;
begin
  select x.* into a from auth_private.accounts x where x.auth_user_id=auth.uid() for update;
  if not found or a.lifecycle<>'active' then raise exception 'Active owner required' using errcode='42501'; end if;
  return a.account_id;
end;
$$;
create function qna_private.require_moderator() returns uuid
language plpgsql security definer set search_path='' as $$
declare id uuid;
begin
  id:=qna_private.moderator_id();
  if id is null then raise exception 'Q&A moderator required' using errcode='42501'; end if;
  return id;
end;
$$;
create function qna_private.report_receipt(c qna_private.report_cases) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('receipt_id',c.receipt_id,'submitted_at',c.submitted_at,'status',
    case c.status when 'pending' then 'received' when 'reviewing' then 'reviewing' when 'escalated' then 'reviewing' else 'completed' end);
$$;
create function qna_private.moderation_result(c qna_private.report_cases,p_action_id uuid default null) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('case_id',c.case_id,'status',c.status,'version',c.version,
    'action_id',coalesce(c.pending_hide_id,p_action_id),'completion',case when c.pending_hide_id is null then 'complete' else 'waiting' end);
$$;

create function public.submit_qna_report(p_target_kind text,p_context_kind text,p_context_id uuid,p_reason_code text,p_explanation text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; target uuid; owner uuid; parent uuid; c qna_private.report_cases; q qna_private.questions; a qna_private.answers;
  report_explanation text; snapshot jsonb; quota_time timestamptz; fresh boolean:=false;
begin
  actor:=qna_private.reporter_id();
  report_explanation:=qna_private.normalized_text(p_explanation);
  if p_target_kind is null or p_target_kind not in ('question','answer','user') or p_context_kind is null or p_context_kind not in ('question','answer')
    or p_context_id is null or p_reason_code is null or p_reason_code not in ('spam','harassment','privacy','misleading','other')
    or report_explanation is null or char_length(report_explanation) not between 1 and 2000
    or (p_target_kind<>'user' and p_target_kind<>p_context_kind) then
    raise exception 'Invalid report' using errcode='22023'; end if;
  -- Resolve identity from content, never from an actor/account supplied by client.
  if p_context_kind='question' then
    select x.* into q from qna_private.questions x where x.question_id=p_context_id;
    owner:=q.author_account_id; parent:=q.question_id;
  else
    select x.* into a from qna_private.answers x where x.answer_id=p_context_id;
    owner:=a.author_account_id; parent:=a.question_id;
  end if;
  if owner is null then raise exception 'Report context unavailable' using errcode='P0002'; end if;
  target:=case when p_target_kind='user' then owner else p_context_id end;
  if p_target_kind='user' and target=actor then raise exception 'Self user report denied' using errcode='42501'; end if;
  -- Case -> parent -> answer -> visibility is shared with moderation. Inverting
  -- case/content ordering would deadlock a supplement against a moderator hide.
  select x.* into c from qna_private.report_cases x where x.reporter_account_id=actor and x.target_kind=p_target_kind
    and x.target_id=target and x.status in ('pending','reviewing','escalated') for update;
  if found then
    if exists(select 1 from qna_private.report_submissions s where s.case_id=c.case_id and s.reason_code=p_reason_code
      and s.explanation=report_explanation and s.context_kind=p_context_kind and s.context_id=p_context_id) then
      return qna_private.report_receipt(c); end if;
  else
    insert into qna_private.report_cases(reporter_account_id,target_kind,target_id,target_account_id)
      values(actor,p_target_kind,target,owner) returning * into c;
    fresh:=true;
  end if;
  select x.* into q from qna_private.questions x where x.question_id=parent for share;
  if not found then raise exception 'Report context unavailable' using errcode='P0002'; end if;
  if p_context_kind='answer' then
    select x.* into a from qna_private.answers x where x.answer_id=p_context_id and x.question_id=q.question_id for share;
    if not found then raise exception 'Report context unavailable' using errcode='P0002'; end if;
  end if;
  perform 1 from qna_private.content_visibility v where v.kind='question' and v.target_id=q.question_id for share;
  if p_context_kind='answer' then perform 1 from qna_private.content_visibility v where v.kind='answer' and v.target_id=a.answer_id for share; end if;
  if not qna_private.question_visible(q.question_id) or (p_context_kind='answer' and not qna_private.answer_visible(a.answer_id)) then
    raise exception 'Report context unavailable' using errcode='P0002'; end if;
  quota_time:=clock_timestamp();
  if (select count(*) from qna_private.report_submissions s where s.reporter_account_id=actor and s.submitted_at>quota_time-interval '10 minutes')>=5
    or (select count(*) from qna_private.report_submissions s where s.reporter_account_id=actor and s.submitted_at>quota_time-interval '24 hours')>=20 then
    raise exception 'Report quota exceeded' using errcode='P0001'; end if;
  snapshot:=case when p_context_kind='question' then jsonb_build_object('question_id',q.question_id,'revision_id',q.revision_id,
    'author_account_id',q.author_account_id,'author_nickname',q.author_nickname,'title',q.title,'body',q.body,'category',q.category)
    else jsonb_build_object('question_id',q.question_id,'answer_id',a.answer_id,'revision_id',a.revision_id,
      'author_account_id',a.author_account_id,'author_nickname',a.author_nickname,'body',a.body,'answer_type',a.answer_type,
      'source_description',a.source_description,'experience_period',a.experience_period,'evidence_upload_id',a.evidence_upload_id) end;
  insert into qna_private.report_submissions(case_id,reporter_account_id,reason_code,explanation,context_kind,context_id,context_snapshot,submitted_at)
    values(c.case_id,actor,p_reason_code,report_explanation,p_context_kind,p_context_id,snapshot,quota_time);
  if not fresh then update qna_private.report_cases set version=gen_random_uuid(),updated_at=quota_time where case_id=c.case_id returning * into c; end if;
  return qna_private.report_receipt(c);
end;
$$;

create function public.list_my_qna_report_receipts() returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  actor:=qna_private.recourse_owner_id();
  return coalesce((select jsonb_agg(qna_private.report_receipt(c) order by c.submitted_at desc,c.receipt_id) from qna_private.report_cases c where c.reporter_account_id=actor),'[]'::jsonb);
end;
$$;

create function public.get_my_qna_reporting_access() returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  actor:=auth_private.active_account_id();
  return jsonb_build_object('can_report',actor is not null and exists(select 1 from auth_private.operational_restrictions r where r.account_id=actor and not r.restricted),
    'is_moderator',qna_private.moderator_id() is not null);
end;
$$;

-- Returns null for a deleted target. Account/capability and case locks precede
-- the canonical parent/answer UPDATE locks used to fence all serving admission.
create function qna_private.lock_moderation_target(p_kind text,p_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare parent uuid;
begin
  if p_kind='question' then parent:=p_id;
  elsif p_kind='answer' then select a.question_id into parent from qna_private.answers a where a.answer_id=p_id;
  else return null; end if;
  perform 1 from qna_private.questions q where q.question_id=parent for update;
  if not found then return null; end if;
  if p_kind='answer' then
    perform 1 from qna_private.answers a where a.answer_id=p_id and a.question_id=parent for update;
    if not found then return null; end if;
  end if;
  return parent;
end;
$$;

create function public.finalize_qna_hide(p_action_id uuid,p_expected_version uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; request qna_private.moderation_hide_requests; c qna_private.report_cases; v qna_private.content_visibility;
  parent uuid; token uuid; prior_version uuid;
begin
  actor:=qna_private.require_moderator();
  select r.* into request from qna_private.moderation_hide_requests r where r.action_id=p_action_id;
  if not found then raise exception 'Hide request unavailable' using errcode='P0002'; end if;
  select x.* into c from qna_private.report_cases x where x.case_id=request.case_id for update;
  if c.pending_hide_id is null then
    if exists(select 1 from qna_private.moderation_actions a where a.action_id=p_action_id and a.operation='hide')
      and (p_expected_version=request.case_version or p_expected_version=c.version)
      and exists(select 1 from qna_private.moderation_events e where e.case_id=c.case_id and e.version=c.version and e.action_id=p_action_id and e.operation='finalize_hide') then
      return qna_private.moderation_result(c,p_action_id); end if;
    raise exception 'Moderation conflict' using errcode='40001';
  end if;
  if c.pending_hide_id<>p_action_id or c.version is distinct from p_expected_version or request.case_version<>c.version then
    raise exception 'Moderation conflict' using errcode='40001'; end if;
  parent:=qna_private.lock_moderation_target(request.target_kind,request.target_id);
  if parent is null then raise exception 'Moderation target unavailable' using errcode='P0002'; end if;
  select x.* into v from qna_private.content_visibility x where x.kind=request.target_kind and x.target_id=request.target_id for update;
  if not found or v.state<>'closing' or v.version<>request.visibility_version then raise exception 'Moderation conflict' using errcode='40001'; end if;
  if exists(select 1 from qna_private.evidence_serving_permits p where p.mode='public' and p.finished_at is null
    and ((request.target_kind='question' and p.question_id=request.target_id) or (request.target_kind='answer' and p.answer_id=request.target_id))) then
    return qna_private.moderation_result(c,p_action_id); end if;
  token:=gen_random_uuid(); prior_version:=c.version;
  update qna_private.content_visibility set state='hidden',version=token where kind=v.kind and target_id=v.target_id;
  insert into qna_private.moderation_actions(action_id,case_id,actor_account_id,initiator_account_id,target_kind,target_id,target_account_id,
    operation,safe_reason,internal_reason,previous_visibility_version,visibility_version)
    values(request.action_id,c.case_id,actor,request.initiator_account_id,request.target_kind,request.target_id,request.target_account_id,
      'hide',request.safe_reason,request.internal_reason,v.version,token);
  update qna_private.report_cases set status='action_taken',version=gen_random_uuid(),pending_hide_id=null,updated_at=clock_timestamp() where case_id=c.case_id returning * into c;
  insert into qna_private.moderation_events(case_id,actor_account_id,operation,previous_version,version,previous_status,status,safe_reason,internal_reason,action_id)
    values(c.case_id,actor,'finalize_hide',prior_version,c.version,'reviewing',c.status,request.safe_reason,request.internal_reason,p_action_id);
  return qna_private.moderation_result(c,p_action_id);
end;
$$;

create function public.moderate_qna_report(p_case_id uuid,p_expected_version uuid,p_operation text,p_safe_reason text,p_internal_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; c qna_private.report_cases; e qna_private.moderation_events; v qna_private.content_visibility;
  safe text; rationale text; parent uuid; old_version uuid; old_status text; token uuid; action uuid; next_status text;
begin
  actor:=qna_private.require_moderator();
  safe:=qna_private.normalized_text(p_safe_reason); rationale:=qna_private.normalized_text(p_internal_reason);
  if p_case_id is null or p_expected_version is null or p_operation is null or p_operation not in ('review','escalate','dismiss','hide','restore')
    or (safe is not null and char_length(safe) not between 1 and 500) or (rationale is not null and char_length(rationale) not between 1 and 2000)
    or (p_operation in ('dismiss','hide','restore') and safe is null) then raise exception 'Invalid moderation action' using errcode='22023'; end if;
  select x.* into c from qna_private.report_cases x where x.case_id=p_case_id for update;
  if not found then raise exception 'Report unavailable' using errcode='P0002'; end if;
  if c.version is distinct from p_expected_version then
    select x.* into e from qna_private.moderation_events x where x.case_id=c.case_id and x.version=c.version;
    if e.previous_version=p_expected_version and e.actor_account_id=actor and e.operation=p_operation
      and e.safe_reason is not distinct from safe and e.internal_reason is not distinct from rationale then
      return qna_private.moderation_result(c,e.action_id); end if;
    -- A synchronous hide may have fenced and finalized in this same RPC.
    if e.operation='finalize_hide' and p_operation='hide' and e.actor_account_id=actor then
      if exists(select 1 from qna_private.moderation_events initial where initial.case_id=c.case_id and initial.operation='hide'
        and initial.previous_version=p_expected_version and initial.action_id=e.action_id and initial.actor_account_id=actor
        and initial.safe_reason is not distinct from safe and initial.internal_reason is not distinct from rationale) then
        return qna_private.moderation_result(c,e.action_id); end if;
    end if;
    raise exception 'Moderation conflict' using errcode='40001';
  end if;
  if c.pending_hide_id is not null then raise exception 'Hide is waiting for response close' using errcode='40001'; end if;
  old_version:=c.version; old_status:=c.status;
  if p_operation='review' then
    if c.status='reviewing' then return qna_private.moderation_result(c); end if;
    if c.status not in ('pending','escalated') then raise exception 'Invalid report transition' using errcode='22023'; end if;
    next_status:='reviewing';
  elsif p_operation='escalate' then
    if c.target_kind<>'user' or c.status not in ('pending','reviewing','escalated') then raise exception 'Invalid report transition' using errcode='22023'; end if;
    if c.status='escalated' then return qna_private.moderation_result(c); end if;
    next_status:='escalated';
  elsif p_operation='dismiss' then
    if c.status='dismissed' then return qna_private.moderation_result(c); end if;
    if c.status not in ('reviewing','escalated') then raise exception 'Invalid report transition' using errcode='22023'; end if;
    next_status:='dismissed';
  else
    if c.target_kind='user' then raise exception 'Account sanctions are unavailable' using errcode='42501'; end if;
    if (p_operation='hide' and c.status not in ('reviewing','action_taken')) or (p_operation='restore' and c.status<>'action_taken') then
      raise exception 'Invalid report transition' using errcode='22023'; end if;
    parent:=qna_private.lock_moderation_target(c.target_kind,c.target_id);
    if parent is null then raise exception 'Moderation target unavailable' using errcode='P0002'; end if;
    select x.* into v from qna_private.content_visibility x where x.kind=c.target_kind and x.target_id=c.target_id for update;
    if not found or v.state='closing' then raise exception 'Moderation conflict' using errcode='40001'; end if;
    if (p_operation='hide' and v.state='hidden') or (p_operation='restore' and v.state='visible') then return qna_private.moderation_result(c); end if;
    action:=gen_random_uuid(); token:=gen_random_uuid();
    if p_operation='hide' then
      update qna_private.content_visibility set state='closing',version=token where kind=v.kind and target_id=v.target_id;
      update qna_private.report_cases set status='reviewing',version=gen_random_uuid(),pending_hide_id=action,updated_at=clock_timestamp() where case_id=c.case_id returning * into c;
      insert into qna_private.moderation_hide_requests(action_id,case_id,initiator_account_id,target_kind,target_id,question_id,target_account_id,visibility_version,case_version,safe_reason,internal_reason)
        values(action,c.case_id,actor,c.target_kind,c.target_id,parent,c.target_account_id,token,c.version,safe,rationale);
      insert into qna_private.moderation_events(case_id,actor_account_id,operation,previous_version,version,previous_status,status,safe_reason,internal_reason,action_id)
        values(c.case_id,actor,'hide',old_version,c.version,old_status,c.status,safe,rationale,action);
      return public.finalize_qna_hide(action,c.version);
    end if;
    -- Restore only the selected status; independently hidden children, immutable
    -- revisions, acceptance pointers and votes remain untouched.
    update qna_private.content_visibility set state='visible',version=token where kind=v.kind and target_id=v.target_id;
    insert into qna_private.moderation_actions(action_id,case_id,actor_account_id,initiator_account_id,target_kind,target_id,target_account_id,operation,safe_reason,internal_reason,previous_visibility_version,visibility_version)
      values(action,c.case_id,actor,actor,c.target_kind,c.target_id,c.target_account_id,'restore',safe,rationale,v.version,token);
    next_status:='action_taken';
  end if;
  update qna_private.report_cases set status=next_status,version=gen_random_uuid(),updated_at=clock_timestamp() where case_id=c.case_id returning * into c;
  insert into qna_private.moderation_events(case_id,actor_account_id,operation,previous_version,version,previous_status,status,safe_reason,internal_reason,action_id)
    values(c.case_id,actor,p_operation,old_version,c.version,old_status,c.status,safe,rationale,action);
  return qna_private.moderation_result(c,action);
end;
$$;

create function public.get_qna_moderation_queue(p_page integer default 1,p_limit integer default 20) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; cases jsonb; requests jsonb;
begin
  actor:=qna_private.require_moderator();
  if p_page is null or p_page not between 1 and 10000 or p_limit is null or p_limit not between 1 and 50 then raise exception 'Invalid page' using errcode='22023'; end if;
  select coalesce(jsonb_agg(t.dto order by t.submitted_at,t.case_id),'[]'::jsonb) into cases from (
    select c.case_id,c.submitted_at,jsonb_build_object('case_id',c.case_id,'target_kind',c.target_kind,'target_id',c.target_id,
      'reporter_account_id',c.reporter_account_id,'target_account_id',c.target_account_id,'status',c.status,'version',c.version,
      'submitted_at',c.submitted_at,'pending_hide_id',c.pending_hide_id,'submission_count',(select count(*) from qna_private.report_submissions s where s.case_id=c.case_id)) dto
    from qna_private.report_cases c order by (c.status in ('pending','reviewing','escalated')) desc,c.submitted_at,c.case_id limit p_limit offset (p_page-1)*p_limit
  ) t;
  select coalesce(jsonb_agg(t.dto order by t.submitted_at,t.request_id),'[]'::jsonb) into requests from (
    select r.request_id,r.submitted_at,jsonb_build_object('request_id',r.request_id,'action_id',r.action_id,'owner_account_id',r.owner_account_id,
      'explanation',r.explanation,'submitted_at',r.submitted_at,'status',s.status,'version',s.version,'safe_reason',s.safe_reason) dto
    from qna_private.reconsideration_requests r join qna_private.reconsideration_state s using(request_id)
    order by (s.status<>'closed') desc,r.submitted_at,r.request_id limit p_limit offset (p_page-1)*p_limit
  ) t;
  return jsonb_build_object('cases',cases,'reconsiderations',requests,'page',p_page,'limit',p_limit);
end;
$$;

create function public.get_qna_moderation_case(p_case_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; c qna_private.report_cases; context jsonb; submissions jsonb; history jsonb; actions jsonb; related_questions uuid[]; related_answers uuid[];
begin
  actor:=qna_private.require_moderator();
  select x.* into c from qna_private.report_cases x where x.case_id=p_case_id;
  if not found then raise exception 'Report unavailable' using errcode='P0002'; end if;
  select coalesce(array_agg(distinct (s.context_snapshot->>'question_id')::uuid),'{}'::uuid[]) into related_questions from qna_private.report_submissions s where s.case_id=c.case_id;
  select coalesce(array_agg(distinct s.context_id) filter(where s.context_kind='answer'),'{}'::uuid[]) into related_answers from qna_private.report_submissions s where s.case_id=c.case_id;
  if c.target_kind='question' then
    select coalesce(array_agg(a.answer_id),'{}'::uuid[]) into related_answers from qna_private.answers a where a.question_id=c.target_id;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('submission_id',s.submission_id,'reason_code',s.reason_code,'explanation',s.explanation,
    'context_kind',s.context_kind,'context_id',s.context_id,'context_snapshot',s.context_snapshot,'submitted_at',s.submitted_at) order by s.submitted_at,s.submission_id),'[]'::jsonb)
    into submissions from qna_private.report_submissions s where s.case_id=c.case_id;
  context:=jsonb_build_object('available',case when c.target_kind='question' then exists(select 1 from qna_private.questions q where q.question_id=c.target_id)
    when c.target_kind='answer' then exists(select 1 from qna_private.answers a where a.answer_id=c.target_id) else exists(select 1 from auth_private.accounts a where a.account_id=c.target_id) end,
    'questions',coalesce((select jsonb_agg(jsonb_build_object('question_id',q.question_id,'author_account_id',q.author_account_id,'author_nickname',q.author_nickname,
      'title',q.title,'body',q.body,'category',q.category,'revision_id',q.revision_id,'revision_number',q.revision_number,'created_at',q.created_at,
      'visibility',v.state,'history',coalesce((select jsonb_agg(to_jsonb(r) order by r.revision_number) from qna_private.question_revisions r where r.question_id=q.question_id),'[]'::jsonb)))
      from qna_private.questions q join qna_private.content_visibility v on v.kind='question' and v.target_id=q.question_id where q.question_id=any(related_questions)),'[]'::jsonb),
    'answers',coalesce((select jsonb_agg(jsonb_build_object('question_id',a.question_id,'answer_id',a.answer_id,'author_account_id',a.author_account_id,'author_nickname',a.author_nickname,
      'body',a.body,'answer_type',a.answer_type,'source_description',a.source_description,'experience_period',a.experience_period,'evidence_upload_id',a.evidence_upload_id,
      'revision_id',a.revision_id,'revision_number',a.revision_number,'created_at',a.created_at,'visibility',v.state,
      'history',coalesce((select jsonb_agg(to_jsonb(r) order by r.revision_number) from qna_private.answer_revisions r where r.answer_id=a.answer_id),'[]'::jsonb)))
      from qna_private.answers a join qna_private.content_visibility v on v.kind='answer' and v.target_id=a.answer_id where a.answer_id=any(related_answers)),'[]'::jsonb));
  select coalesce(jsonb_agg(to_jsonb(e) order by e.occurred_at,e.event_id),'[]'::jsonb) into history from qna_private.moderation_events e where e.case_id=c.case_id;
  select coalesce(jsonb_agg(to_jsonb(a) order by a.occurred_at,a.action_id),'[]'::jsonb) into actions from qna_private.moderation_actions a where a.case_id=c.case_id;
  return jsonb_build_object('case_id',c.case_id,'target_kind',c.target_kind,'target_id',c.target_id,'reporter_account_id',c.reporter_account_id,
    'target_account_id',c.target_account_id,'reporter_lifecycle',(select a.lifecycle from auth_private.accounts a where a.account_id=c.reporter_account_id),
    'target_lifecycle',(select a.lifecycle from auth_private.accounts a where a.account_id=c.target_account_id),
    'status',c.status,'version',c.version,'submitted_at',c.submitted_at,'pending_hide_id',c.pending_hide_id,'submissions',submissions,'context',context,'audit',history,'actions',actions);
end;
$$;

create function public.get_my_qna_moderation_actions() returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  actor:=qna_private.recourse_owner_id();
  return coalesce((select jsonb_agg(jsonb_build_object('action_id',a.action_id,'target_kind',a.target_kind,'target_id',a.target_id,
    'operation',a.operation,'occurred_at',a.occurred_at,'safe_reason',a.safe_reason,
    'reconsideration',case when r.request_id is null then null else jsonb_build_object('receipt_id',r.receipt_id,'submitted_at',r.submitted_at,
      'status',s.status,'safe_reason',s.safe_reason) end) order by a.occurred_at desc,a.action_id)
    from qna_private.moderation_actions a left join qna_private.reconsideration_requests r on r.action_id=a.action_id and r.owner_account_id=actor
    left join qna_private.reconsideration_state s using(request_id) where a.target_account_id=actor),'[]'::jsonb);
end;
$$;

create function public.request_qna_reconsideration(p_action_id uuid,p_explanation text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; action qna_private.moderation_actions; request qna_private.reconsideration_requests; state qna_private.reconsideration_state; explanation text;
begin
  actor:=qna_private.recourse_owner_id();
  select a.* into action from qna_private.moderation_actions a where a.action_id=p_action_id and a.target_account_id=actor;
  if not found then raise exception 'Owner action unavailable' using errcode='P0002'; end if;
  select r.* into request from qna_private.reconsideration_requests r where r.action_id=p_action_id and r.owner_account_id=actor;
  if not found then
    explanation:=qna_private.normalized_text(p_explanation);
    if explanation is null or char_length(explanation) not between 1 and 2000 then raise exception 'Invalid reconsideration' using errcode='22023'; end if;
    insert into qna_private.reconsideration_requests(action_id,owner_account_id,explanation) values(p_action_id,actor,explanation) returning * into request;
    insert into qna_private.reconsideration_state(request_id) values(request.request_id);
  end if;
  select s.* into state from qna_private.reconsideration_state s where s.request_id=request.request_id;
  return jsonb_build_object('receipt_id',request.receipt_id,'submitted_at',request.submitted_at,'status',state.status);
end;
$$;

create function public.review_qna_reconsideration(p_request_id uuid,p_expected_version uuid,p_operation text,p_safe_reason text,p_internal_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; s qna_private.reconsideration_state; e qna_private.reconsideration_events; safe text; rationale text; prior uuid; previous text; next_status text;
begin
  actor:=qna_private.require_moderator(); safe:=qna_private.normalized_text(p_safe_reason); rationale:=qna_private.normalized_text(p_internal_reason);
  if p_request_id is null or p_expected_version is null or p_operation is null or p_operation not in ('review','close')
    or (safe is not null and char_length(safe) not between 1 and 500) or (rationale is not null and char_length(rationale) not between 1 and 2000)
    or (p_operation='close' and safe is null) then raise exception 'Invalid reconsideration action' using errcode='22023'; end if;
  select x.* into s from qna_private.reconsideration_state x where x.request_id=p_request_id for update;
  if not found then raise exception 'Reconsideration unavailable' using errcode='P0002'; end if;
  if s.version is distinct from p_expected_version then
    select x.* into e from qna_private.reconsideration_events x where x.request_id=s.request_id and x.version=s.version;
    if e.previous_version=p_expected_version and e.actor_account_id=actor and e.operation=p_operation and e.safe_reason is not distinct from safe and e.internal_reason is not distinct from rationale then
      return jsonb_build_object('request_id',s.request_id,'status',s.status,'version',s.version); end if;
    raise exception 'Reconsideration conflict' using errcode='40001';
  end if;
  next_status:=case when p_operation='review' then 'reviewing' else 'closed' end;
  if s.status=next_status then return jsonb_build_object('request_id',s.request_id,'status',s.status,'version',s.version); end if;
  if s.status='closed' or (p_operation='close' and s.status<>'reviewing') then raise exception 'Invalid reconsideration transition' using errcode='22023'; end if;
  prior:=s.version; previous:=s.status;
  update qna_private.reconsideration_state set status=next_status,version=gen_random_uuid(),safe_reason=case when p_operation='close' then safe else null end,
    updated_at=clock_timestamp() where request_id=s.request_id returning * into s;
  insert into qna_private.reconsideration_events(request_id,actor_account_id,operation,previous_version,version,previous_status,status,safe_reason,internal_reason)
    values(s.request_id,actor,p_operation,prior,s.version,previous,s.status,safe,rationale);
  return jsonb_build_object('request_id',s.request_id,'status',s.status,'version',s.version);
end;
$$;

alter table qna_private.report_cases enable row level security;
alter table qna_private.report_submissions enable row level security;
alter table qna_private.moderation_events enable row level security;
alter table qna_private.moderation_hide_requests enable row level security;
alter table qna_private.moderation_actions enable row level security;
alter table qna_private.reconsideration_requests enable row level security;
alter table qna_private.reconsideration_state enable row level security;
alter table qna_private.reconsideration_events enable row level security;
revoke all on qna_private.report_cases,qna_private.report_submissions,qna_private.moderation_events,qna_private.moderation_hide_requests,
  qna_private.moderation_actions,qna_private.reconsideration_requests,qna_private.reconsideration_state,qna_private.reconsideration_events from public,anon,authenticated,service_role;
revoke all on function qna_private.guard_moderation_history(),qna_private.reporter_id(),qna_private.recourse_owner_id(),qna_private.require_moderator(),
  qna_private.report_receipt(qna_private.report_cases),qna_private.moderation_result(qna_private.report_cases,uuid),qna_private.lock_moderation_target(text,uuid) from public,anon,authenticated,service_role;
revoke all on function public.submit_qna_report(text,text,uuid,text,text),public.list_my_qna_report_receipts(),public.get_my_qna_reporting_access(),public.moderate_qna_report(uuid,uuid,text,text,text),
  public.finalize_qna_hide(uuid,uuid),public.get_qna_moderation_queue(integer,integer),public.get_qna_moderation_case(uuid),public.get_my_qna_moderation_actions(),
  public.request_qna_reconsideration(uuid,text),public.review_qna_reconsideration(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.submit_qna_report(text,text,uuid,text,text),public.list_my_qna_report_receipts(),public.get_my_qna_reporting_access(),public.moderate_qna_report(uuid,uuid,text,text,text),
  public.finalize_qna_hide(uuid,uuid),public.get_qna_moderation_queue(integer,integer),public.get_qna_moderation_case(uuid),public.get_my_qna_moderation_actions(),
  public.request_qna_reconsideration(uuid,text),public.review_qna_reconsideration(uuid,uuid,text,text,text) to authenticated;

commit;
