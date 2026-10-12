begin;

-- F1: case-local versions cannot fence changes made through another case.
-- Preserve historical rows; new restore actions explicitly identify the hide
-- they reverse, and new hide events retain the observed target version.
alter table qna_private.moderation_actions add column restores_action_id uuid
  references qna_private.moderation_actions(action_id) on delete restrict;
alter table qna_private.moderation_actions add constraint qna_restore_binding_kind
  check(restores_action_id is null or operation='restore');
alter table qna_private.moderation_events add column expected_visibility_version uuid;
create unique index qna_action_visibility_identity
  on qna_private.moderation_actions(target_kind,target_id,visibility_version);

-- No callable legacy mutation remains. Five-argument non-content operations
-- still resolve through defaults; old hide/restore clients fail closed.
drop function public.moderate_qna_report(uuid,uuid,text,text,text);
create function public.moderate_qna_report(p_case_id uuid,p_expected_version uuid,p_operation text,p_safe_reason text,p_internal_reason text,
  p_expected_visibility_version uuid default null,p_hide_action_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; c qna_private.report_cases; e qna_private.moderation_events; v qna_private.content_visibility;
  applied qna_private.moderation_actions; initial qna_private.moderation_events; request qna_private.moderation_hide_requests;
  safe text; rationale text; parent uuid; old_version uuid; old_status text; token uuid; action uuid; next_status text; replay boolean:=false;
begin
  actor:=qna_private.require_moderator();
  safe:=qna_private.normalized_text(p_safe_reason); rationale:=qna_private.normalized_text(p_internal_reason);
  if p_case_id is null or p_expected_version is null or p_operation is null or p_operation not in ('review','escalate','dismiss','hide','restore')
    or (safe is not null and char_length(safe) not between 1 and 500) or (rationale is not null and char_length(rationale) not between 1 and 2000)
    or (p_operation in ('dismiss','hide','restore') and safe is null) then raise exception 'Invalid moderation action' using errcode='22023'; end if;
  select x.* into c from qna_private.report_cases x where x.case_id=p_case_id for update;
  if not found then raise exception 'Report unavailable' using errcode='P0002'; end if;
  if p_operation in ('hide','restore') then
    if c.target_kind='user' then raise exception 'Account sanctions are unavailable' using errcode='42501'; end if;
    -- Account/capability -> case -> canonical parent/answer -> visibility.
    -- Every mutation and replay check uses this same locked global state.
    parent:=qna_private.lock_moderation_target(c.target_kind,c.target_id);
    if parent is null then raise exception 'Moderation target unavailable' using errcode='P0002'; end if;
    select x.* into v from qna_private.content_visibility x where x.kind=c.target_kind and x.target_id=c.target_id for update;
    if not found or p_expected_visibility_version is null then raise exception 'Moderation conflict' using errcode='40001'; end if;
    if (p_operation='hide' and p_hide_action_id is not null) or (p_operation='restore' and p_hide_action_id is null) then
      raise exception 'Moderation conflict' using errcode='40001'; end if;
  elsif p_expected_visibility_version is not null or p_hide_action_id is not null then
    raise exception 'Invalid moderation action' using errcode='22023';
  end if;

  if c.version is distinct from p_expected_version then
    select x.* into e from qna_private.moderation_events x where x.case_id=c.case_id and x.version=c.version;
    replay:=e.previous_version=p_expected_version and e.actor_account_id=actor and e.operation=p_operation
      and e.safe_reason is not distinct from safe and e.internal_reason is not distinct from rationale;
    if e.operation='finalize_hide' and p_operation='hide' and e.actor_account_id=actor then
      select x.* into initial from qna_private.moderation_events x where x.case_id=c.case_id and x.operation='hide'
        and x.previous_version=p_expected_version and x.action_id=e.action_id and x.actor_account_id=actor
        and x.safe_reason is not distinct from safe and x.internal_reason is not distinct from rationale;
      replay:=found;
    elsif p_operation='hide' then initial:=e;
    end if;
    if replay then
      if p_operation not in ('hide','restore') then return qna_private.moderation_result(c,e.action_id); end if;
      select a.* into applied from qna_private.moderation_actions a where a.action_id=e.action_id
        and a.case_id=c.case_id and a.target_kind=c.target_kind and a.target_id=c.target_id and a.operation=p_operation;
      if p_operation='restore' and v.state='visible' and applied.visibility_version=v.version
        and applied.previous_visibility_version=p_expected_visibility_version and applied.restores_action_id=p_hide_action_id then
        return qna_private.moderation_result(c,e.action_id);
      elsif p_operation='hide' and initial.expected_visibility_version=p_expected_visibility_version then
        if v.state='hidden' and applied.visibility_version=v.version then return qna_private.moderation_result(c,e.action_id); end if;
        select r.* into request from qna_private.moderation_hide_requests r where r.action_id=e.action_id and r.case_id=c.case_id;
        if v.state='closing' and c.pending_hide_id=e.action_id and request.visibility_version=v.version then
          return qna_private.moderation_result(c,e.action_id); end if;
      end if;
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
    if (p_operation='hide' and c.status not in ('reviewing','action_taken')) or (p_operation='restore' and c.status<>'action_taken') then
      raise exception 'Invalid report transition' using errcode='22023'; end if;
    if v.version is distinct from p_expected_visibility_version or v.state='closing' then
      raise exception 'Moderation conflict' using errcode='40001'; end if;
    if p_operation='hide' and v.state='hidden' then return qna_private.moderation_result(c); end if;
    if p_operation='restore' then
      -- The client action ID is only a precondition. Derive ownership and its
      -- exact completed visibility token from immutable canonical history.
      perform 1 from qna_private.moderation_actions a where a.action_id=p_hide_action_id and a.operation='hide'
        and a.case_id=c.case_id and a.target_kind=c.target_kind and a.target_id=c.target_id
        and a.target_account_id=c.target_account_id and a.visibility_version=v.version;
      if not found or v.state<>'hidden' then raise exception 'Moderation conflict' using errcode='40001'; end if;
    end if;
    action:=gen_random_uuid(); token:=gen_random_uuid();
    if p_operation='hide' then
      update qna_private.content_visibility set state='closing',version=token where kind=v.kind and target_id=v.target_id;
      update qna_private.report_cases set status='reviewing',version=gen_random_uuid(),pending_hide_id=action,updated_at=clock_timestamp() where case_id=c.case_id returning * into c;
      insert into qna_private.moderation_hide_requests(action_id,case_id,initiator_account_id,target_kind,target_id,question_id,target_account_id,visibility_version,case_version,safe_reason,internal_reason)
        values(action,c.case_id,actor,c.target_kind,c.target_id,parent,c.target_account_id,token,c.version,safe,rationale);
      insert into qna_private.moderation_events(case_id,actor_account_id,operation,previous_version,version,previous_status,status,safe_reason,internal_reason,action_id,expected_visibility_version)
        values(c.case_id,actor,'hide',old_version,c.version,old_status,c.status,safe,rationale,action,v.version);
      return public.finalize_qna_hide(action,c.version);
    end if;
    update qna_private.content_visibility set state='visible',version=token where kind=v.kind and target_id=v.target_id;
    insert into qna_private.moderation_actions(action_id,case_id,actor_account_id,initiator_account_id,target_kind,target_id,target_account_id,
      operation,safe_reason,internal_reason,previous_visibility_version,visibility_version,restores_action_id)
      values(action,c.case_id,actor,actor,c.target_kind,c.target_id,c.target_account_id,'restore',safe,rationale,v.version,token,p_hide_action_id);
    next_status:='action_taken';
  end if;
  update qna_private.report_cases set status=next_status,version=gen_random_uuid(),updated_at=clock_timestamp() where case_id=c.case_id returning * into c;
  insert into qna_private.moderation_events(case_id,actor_account_id,operation,previous_version,version,previous_status,status,safe_reason,internal_reason,action_id,expected_visibility_version)
    values(c.case_id,actor,p_operation,old_version,c.version,old_status,c.status,safe,rationale,action,p_expected_visibility_version);
  return qna_private.moderation_result(c,action);
end;
$$;

revoke all on function public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid) to authenticated;

-- Moderator detail and completed-hide replay definitions are appended below.

create or replace function public.get_qna_moderation_case(p_case_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; c qna_private.report_cases; context jsonb; submissions jsonb; history jsonb; actions jsonb; related_questions uuid[]; related_answers uuid[]; observed_visibility qna_private.content_visibility; restore_id uuid;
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
  select x.* into observed_visibility from qna_private.content_visibility x where x.kind=c.target_kind and x.target_id=c.target_id;
  select a.action_id into restore_id from qna_private.moderation_actions a where observed_visibility.state='hidden'
    and a.operation='hide' and a.case_id=c.case_id and a.target_kind=c.target_kind and a.target_id=c.target_id
    and a.visibility_version=observed_visibility.version and a.target_account_id=c.target_account_id;
  return jsonb_build_object('target_visibility_version',observed_visibility.version,'target_visibility',observed_visibility.state,'restore_action_id',restore_id,'case_id',c.case_id,'target_kind',c.target_kind,'target_id',c.target_id,'reporter_account_id',c.reporter_account_id,
    'target_account_id',c.target_account_id,'reporter_lifecycle',(select a.lifecycle from auth_private.accounts a where a.account_id=c.reporter_account_id),
    'target_lifecycle',(select a.lifecycle from auth_private.accounts a where a.account_id=c.target_account_id),
    'status',c.status,'version',c.version,'submitted_at',c.submitted_at,'pending_hide_id',c.pending_hide_id,'submissions',submissions,'context',context,'audit',history,'actions',actions);
end;
$$;

-- A replay must not present an obsolete completed hide as the current action.
create or replace function public.finalize_qna_hide(p_action_id uuid,p_expected_version uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; request qna_private.moderation_hide_requests; c qna_private.report_cases; v qna_private.content_visibility;
  parent uuid; token uuid; prior_version uuid;
begin
  actor:=qna_private.require_moderator();
  select r.* into request from qna_private.moderation_hide_requests r where r.action_id=p_action_id;
  if not found then raise exception 'Hide request unavailable' using errcode='P0002'; end if;
  select x.* into c from qna_private.report_cases x where x.case_id=request.case_id for update;
  parent:=qna_private.lock_moderation_target(request.target_kind,request.target_id);
  if parent is null then raise exception 'Moderation target unavailable' using errcode='P0002'; end if;
  select x.* into v from qna_private.content_visibility x where x.kind=request.target_kind and x.target_id=request.target_id for update;
  if v.target_id is null then raise exception 'Moderation conflict' using errcode='40001'; end if;
  if c.pending_hide_id is null then
    if exists(select 1 from qna_private.moderation_actions a where a.action_id=p_action_id and a.operation='hide'
      and a.case_id=c.case_id and a.target_kind=v.kind and a.target_id=v.target_id and a.visibility_version=v.version and v.state='hidden')
      and (p_expected_version=request.case_version or p_expected_version=c.version)
      and exists(select 1 from qna_private.moderation_events e where e.case_id=c.case_id and e.version=c.version and e.action_id=p_action_id and e.operation='finalize_hide') then
      return qna_private.moderation_result(c,p_action_id); end if;
    raise exception 'Moderation conflict' using errcode='40001';
  end if;
  if c.pending_hide_id<>p_action_id or c.version is distinct from p_expected_version or request.case_version<>c.version then
    raise exception 'Moderation conflict' using errcode='40001'; end if;
  if v.state<>'closing' or v.version<>request.visibility_version then raise exception 'Moderation conflict' using errcode='40001'; end if;
  -- Both gates are mandatory. No completed action/owner notice is emitted
  -- while any conversion is incomplete or any ordinary HTTP sender is live.
  if exists(select 1 from qna_private.evidence_serving_permits p where p.mode='public' and p.finished_at is null
    and ((request.target_kind='question' and p.question_id=request.target_id) or (request.target_kind='answer' and p.answer_id=request.target_id))) then
    return qna_private.moderation_result(c,p_action_id); end if;
  if not qna_private.evidence_target_closed(request.target_kind,request.target_id) then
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

commit;
