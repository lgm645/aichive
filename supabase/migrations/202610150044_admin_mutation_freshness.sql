begin;

-- F-01: expected incarnations are preconditions, never authority. Only existing
-- scoped administrator read DTOs expose these values; no new public API/grant.
create function auth_private.admin_form_context(p_capability text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare actor uuid:=auth_private.active_account_id(); grant_token uuid; restriction_token uuid;
begin
  if actor is null or p_capability is null or p_capability not in ('verification_reviewer','notice_source_manager','qna_moderator') then return null; end if;
  perform 1 from auth_private.accounts where account_id=actor and lifecycle='active' for share;
  if not found or auth_private.active_account_id() is distinct from actor then return null; end if;
  -- Capability transitions lock the capability before rotating restriction.
  select grant_version into grant_token from auth_private.account_capabilities where account_id=actor and capability=p_capability for share;
  if not found then return null; end if;
  select sanction_version into restriction_token from auth_private.operational_restrictions where account_id=actor and not restricted for share;
  if not found then return null; end if;
  return jsonb_build_object('grant_version',grant_token,'restriction_version',restriction_token);
end;
$$;

create function auth_private.require_fresh_admin(p_capability text,p_expected_grant_version uuid,p_expected_restriction_version uuid,p_subject uuid default null) returns uuid
language plpgsql volatile security definer set search_path='' as $$
declare actor uuid:=auth_private.active_account_id(); context jsonb;
  denied text:=case p_capability when 'verification_reviewer' then 'Reviewer required' when 'notice_source_manager' then 'Capability required' else 'Moderator required' end;
begin
  if actor is null then raise exception '%',denied using errcode='42501'; end if;
  -- No SHARE-to-UPDATE upgrade: duplicate actions take this ordered lock first.
  perform account_id from auth_private.accounts where account_id in (actor,p_subject) order by account_id for update;
  context:=auth_private.admin_form_context(p_capability);
  if context is null then raise exception '%',denied using errcode='42501'; end if;
  if (context->>'grant_version')::uuid is distinct from p_expected_grant_version
    or (context->>'restriction_version')::uuid is distinct from p_expected_restriction_version then
    raise exception 'Administrator form expired; reload' using errcode='40001'; end if;
  return actor;
end;
$$;

-- Read-only, resource-specific request incarnations reuse existing durable
-- audit history. Proof views do not invalidate an undecided verification form.
-- They are opaque comparison values, not signatures or authentication tokens.
create function auth_private.verification_review_version(p_application_id uuid) returns uuid
language sql stable security definer set search_path='' as $$
  select md5(jsonb_build_array(a.application_id,a.account_id,a.state,a.expires_at,v.state,v.verified_cohort,
    (select coalesce(jsonb_agg(e.event_id order by e.event_id),'[]'::jsonb) from auth_private.verification_events e
      where e.subject_account_id=a.account_id and e.transition<>'proof-access'))::text)::uuid
    from auth_private.verification_applications a join auth_private.member_verifications v using(account_id)
    where a.application_id=p_application_id;
$$;
create function notice_private.management_version(p_action text,p_subject text) returns uuid
language sql stable security definer set search_path='' as $$
  select md5(jsonb_build_array(p_action,p_subject,coalesce(max(audit_id),0))::text)::uuid
    from notice_private.source_audit where action=p_action and subject=p_subject;
$$;
revoke all on function auth_private.admin_form_context(text),auth_private.require_fresh_admin(text,uuid,uuid,uuid),
  auth_private.verification_review_version(uuid),notice_private.management_version(text,text) from public,anon,authenticated,service_role;

-- Eight replacement signatures follow. Defaults preserve argument ordering,
-- never tokenless execution: every null/missing incarnation is rejected above.

drop function public.decide_verification(uuid,text,text,integer);
create function public.decide_verification(p_application_id uuid,p_decision text,p_reason text,p_cohort integer default null,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null,p_expected_resource_version uuid default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare reviewer uuid; a auth_private.verification_applications; p auth_private.verification_proofs; decision_time timestamptz:=clock_timestamp();
begin
  reviewer:=auth_private.require_fresh_admin('verification_reviewer',p_expected_grant_version,p_expected_restriction_version,(select account_id from auth_private.verification_applications where application_id=p_application_id));
  if reviewer is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  if p_decision not in ('approved','rejected') or p_decision is null
    or (p_decision='approved' and (p_reason is distinct from 'eligible' or p_cohort is null or p_cohort<=0))
    or (p_decision='rejected' and (p_reason is null or p_reason not in ('insufficient_evidence','ineligible') or p_cohort is not null)) then
    raise exception 'Invalid decision' using errcode='22023';
  end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=a.account_id and lifecycle='active' for update;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id for update;
  if p_expected_resource_version is null or auth_private.verification_review_version(p_application_id) is distinct from p_expected_resource_version then
    raise exception 'Verification form expired; reload' using errcode='40001'; end if;
  if a.state <> 'pending' then raise exception 'Already decided' using errcode='40001'; end if;
  if a.expires_at<=clock_timestamp() then raise exception 'Application expired' using errcode='42501'; end if;
  if not exists(select 1 from auth_private.member_verifications where account_id=a.account_id and state='unverified') then
    raise exception 'Unverified member required' using errcode='42501'; end if;
  select * into p from auth_private.verification_proofs where application_id=a.application_id for update;
  if p.uploaded_at is null or p.cleanup_state <> 'pending' or p.delete_by<=clock_timestamp() then raise exception 'Proof unavailable' using errcode='42501'; end if;
  decision_time:=clock_timestamp();
  if p_decision='approved' then
    update auth_private.member_verifications set state='verified',verified_cohort=p_cohort where account_id=a.account_id;
  end if;
  -- Rejection notice becomes durably available in the applicant status at commit.
  update auth_private.verification_applications set state=p_decision,decided_at=decision_time,reviewer_account_id=reviewer,
    reason=p_reason,notice_at=case when p_decision='rejected' then decision_time else null end where application_id=a.application_id;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,reason)
    values(a.application_id,a.account_id,reviewer,p_decision,p_reason);
  return true;
end;
$$;
revoke all on function public.decide_verification(uuid,text,text,integer,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.decide_verification(uuid,text,text,integer,uuid,uuid,uuid) to authenticated;

drop function public.revoke_verification(uuid,text);
create function public.revoke_verification(p_application_id uuid,p_reason text,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null,p_expected_resource_version uuid default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare reviewer uuid; a auth_private.verification_applications;
begin
  reviewer:=auth_private.require_fresh_admin('verification_reviewer',p_expected_grant_version,p_expected_restriction_version,(select account_id from auth_private.verification_applications where application_id=p_application_id));
  if reviewer is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  if p_reason is null or p_reason not in ('fraud','wrong_approval') then raise exception 'Invalid revoke reason' using errcode='22023'; end if;
  select * into a from auth_private.verification_applications where application_id=p_application_id and state='approved';
  if not found then raise exception 'Approved application required' using errcode='42501'; end if;
  perform 1 from auth_private.accounts where account_id=a.account_id and lifecycle='active' for update;
  if not found then raise exception 'Active account required' using errcode='42501'; end if;
  if p_expected_resource_version is null or auth_private.verification_review_version(p_application_id) is distinct from p_expected_resource_version then
    raise exception 'Verification form expired; reload' using errcode='40001'; end if;
  update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=a.account_id and state='verified';
  if not found then raise exception 'Verified member required' using errcode='40001'; end if;
  insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,reason)
    values(a.application_id,a.account_id,reviewer,'revoked',p_reason);
  return true;
end;
$$;
revoke all on function public.revoke_verification(uuid,text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.revoke_verification(uuid,text,uuid,uuid,uuid) to authenticated;

drop function public.review_notice_source_request(uuid,text,text,text);
create function public.review_notice_source_request(p_request_id uuid,p_state text,p_public_reason text,p_source_id text default null,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null,p_expected_resource_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := auth_private.require_fresh_admin('notice_source_manager',p_expected_grant_version,p_expected_restriction_version); r notice_private.source_requests; old_value jsonb;
begin
  p_public_reason := notice_private.valid_text(p_public_reason,500,true,true);
  select * into r from notice_private.source_requests where request_id=p_request_id for update;
  if r.request_id is null then raise exception 'Request missing' using errcode='P0002'; end if;
  if p_expected_resource_version is null or notice_private.management_version('review_request',p_request_id::text) is distinct from p_expected_resource_version then
    raise exception 'Management form expired; reload' using errcode='40001'; end if;
  if not ((r.state='reviewing' and p_state in ('planned','rejected')) or (r.state='planned' and p_state in ('supported','rejected'))) then raise exception 'Invalid transition' using errcode='22023'; end if;
  if p_state='supported' then
    perform s.source_id from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=p_source_id and s.state='active' for share of s;
    if not found then raise exception 'Registered active source required' using errcode='22023'; end if;
  elsif p_source_id is not null then raise exception 'Unexpected source' using errcode='22023'; end if;
  old_value := notice_private.request_dto(r,owner_id);
  update notice_private.source_requests set state=p_state,public_reason=p_public_reason,source_id=p_source_id where request_id=r.request_id returning * into r;
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value)
    values(owner_id,'review_request',r.request_id::text,p_public_reason,old_value,notice_private.request_dto(r,owner_id));
  return notice_private.request_dto(r,owner_id,true);
end;
$$;
revoke all on function public.review_notice_source_request(uuid,text,text,text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.review_notice_source_request(uuid,text,text,text,uuid,uuid,uuid) to authenticated;

drop function public.manage_notice_source(text,text,text,text,text,text,text);
create function public.manage_notice_source(p_source_id text,p_display_name text,p_public_url text,p_description text,p_category text,p_state text,p_reason text,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null,p_expected_resource_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := auth_private.require_fresh_admin('notice_source_manager',p_expected_grant_version,p_expected_restriction_version); s public.notice_sources; old_value jsonb;
begin
  p_display_name := notice_private.valid_text(p_display_name,120); p_description := notice_private.valid_text(p_description,300,false,true);
  p_category := notice_private.valid_text(p_category,80); p_reason := notice_private.valid_text(p_reason,500,true,true);
  if p_state is null or p_state not in ('active','paused','retired') or (p_public_url is not null and notice_private.safe_http_url(p_public_url) is null) then raise exception 'Invalid metadata' using errcode='22023'; end if;
  select * into s from public.notice_sources where source_id=p_source_id for update;
  if s.source_id is null then raise exception 'Source missing' using errcode='P0002'; end if;
  if p_expected_resource_version is null or notice_private.management_version('source_metadata',p_source_id) is distinct from p_expected_resource_version then
    raise exception 'Management form expired; reload' using errcode='40001'; end if;
  if p_state='active' and not exists(select 1 from notice_private.collectors where source_id=p_source_id) then raise exception 'Collector registration required' using errcode='22023'; end if;
  old_value := notice_private.source_dto(s);
  update public.notice_sources set display_name=p_display_name,public_url=p_public_url,description=p_description,category=p_category,state=p_state where source_id=p_source_id returning * into s;
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value) values(owner_id,'source_metadata',p_source_id,p_reason,old_value,notice_private.source_dto(s));
  return notice_private.source_dto(s);
end;
$$;
revoke all on function public.manage_notice_source(text,text,text,text,text,text,text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.manage_notice_source(text,text,text,text,text,text,text,uuid,uuid,uuid) to authenticated;

drop function public.set_notice_default_sources(text[],text);
create function public.set_notice_default_sources(p_source_ids text[],p_reason text,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null,p_expected_resource_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := auth_private.require_fresh_admin('notice_source_manager',p_expected_grant_version,p_expected_restriction_version); old_value jsonb; result jsonb;
begin
  p_reason := notice_private.valid_text(p_reason,500,true,true);
  if p_source_ids is null or cardinality(p_source_ids)>50 or exists(select 1 from unnest(p_source_ids) id where id is null)
    or cardinality(p_source_ids)<>(select count(distinct id) from unnest(p_source_ids) id) then raise exception 'Invalid defaults' using errcode='22023'; end if;
  perform singleton from notice_private.settings where singleton for update;
  if p_expected_resource_version is null or notice_private.management_version('defaults','new_accounts') is distinct from p_expected_resource_version then
    raise exception 'Management form expired; reload' using errcode='40001'; end if;
  perform s.source_id from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=any(p_source_ids) and s.state='active' order by s.source_id for share of s;
  if (select count(*) from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=any(p_source_ids) and s.state='active')<>cardinality(p_source_ids) then raise exception 'Active registered defaults required' using errcode='22023'; end if;
  old_value := coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
  delete from notice_private.default_sources where true;
  insert into notice_private.default_sources select id from unnest(p_source_ids) id;
  result := coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value) values(owner_id,'defaults','new_accounts',p_reason,old_value,result);
  return result;
end;
$$;
revoke all on function public.set_notice_default_sources(text[],text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.set_notice_default_sources(text[],text,uuid,uuid,uuid) to authenticated;

drop function public.finalize_qna_hide(uuid,uuid);
create function public.finalize_qna_hide(p_action_id uuid,p_expected_version uuid,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; request qna_private.moderation_hide_requests; c qna_private.report_cases; v qna_private.content_visibility;
  parent uuid; token uuid; prior_version uuid;
begin
  actor:=auth_private.require_fresh_admin('qna_moderator',p_expected_grant_version,p_expected_restriction_version);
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
revoke all on function public.finalize_qna_hide(uuid,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.finalize_qna_hide(uuid,uuid,uuid,uuid) to authenticated;

drop function public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid);
create function public.moderate_qna_report(p_case_id uuid,p_expected_version uuid,p_operation text,p_safe_reason text,p_internal_reason text,
  p_expected_visibility_version uuid default null,p_hide_action_id uuid default null,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; c qna_private.report_cases; e qna_private.moderation_events; v qna_private.content_visibility;
  applied qna_private.moderation_actions; initial qna_private.moderation_events; request qna_private.moderation_hide_requests;
  safe text; rationale text; parent uuid; old_version uuid; old_status text; token uuid; action uuid; next_status text; replay boolean:=false;
begin
  actor:=auth_private.require_fresh_admin('qna_moderator',p_expected_grant_version,p_expected_restriction_version);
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
      return public.finalize_qna_hide(action,c.version,p_expected_grant_version,p_expected_restriction_version);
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
revoke all on function public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid,uuid,uuid) to authenticated;

drop function public.review_qna_reconsideration(uuid,uuid,text,text,text);
create function public.review_qna_reconsideration(p_request_id uuid,p_expected_version uuid,p_operation text,p_safe_reason text,p_internal_reason text,p_expected_grant_version uuid default null,p_expected_restriction_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; s qna_private.reconsideration_state; e qna_private.reconsideration_events; safe text; rationale text; prior uuid; previous text; next_status text;
begin
  actor:=auth_private.require_fresh_admin('qna_moderator',p_expected_grant_version,p_expected_restriction_version); safe:=qna_private.normalized_text(p_safe_reason); rationale:=qna_private.normalized_text(p_internal_reason);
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
revoke all on function public.review_qna_reconsideration(uuid,uuid,text,text,text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.review_qna_reconsideration(uuid,uuid,text,text,text,uuid,uuid) to authenticated;

create or replace function public.reviewer_verifications(p_application_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if auth_private.verification_reviewer_id() is null then raise exception 'Reviewer required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(auth_private.verification_applicant_json(a)
    || jsonb_build_object('nickname',p.nickname,'member_verification',v.state,'management',auth_private.admin_form_context('verification_reviewer')||jsonb_build_object('resource_version',auth_private.verification_review_version(a.application_id))) order by a.submitted_at,a.application_id)
    from (select a.* from auth_private.verification_applications a join auth_private.accounts c using(account_id)
      join auth_private.verification_proofs proof using(application_id)
      where c.lifecycle='active' and ((p_application_id is null and a.state='pending' and a.expires_at>clock_timestamp() and proof.uploaded_at is not null)
        or a.application_id=p_application_id) order by a.submitted_at,a.application_id limit 100) a
    left join public.account_profiles p using(account_id) join auth_private.member_verifications v using(account_id)), '[]'::jsonb);
end;
$$;

create or replace function public.my_notice_access() returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); verified boolean; restricted boolean; manager boolean;
begin
  select v.state='verified',r.restricted into verified,restricted from auth_private.member_verifications v
    join auth_private.operational_restrictions r using(account_id) where v.account_id=owner_id;
  manager := notice_private.is_manager(owner_id);
  return jsonb_build_object('can_request',verified and not restricted,'can_view_requests',verified or manager,'can_manage',manager)||case when manager then jsonb_build_object('management',auth_private.admin_form_context('notice_source_manager')||jsonb_build_object('resource_version',notice_private.management_version('defaults','new_accounts'))) else '{}'::jsonb end;
end;
$$;

create or replace function notice_private.request_dto(r notice_private.source_requests,p_owner uuid,p_manager boolean default false) returns jsonb
language plpgsql volatile set search_path='' as $$
begin
  -- The caller's aggregate may have selected an older tuple. Lock and reread
  -- the request before pairing its displayed decision with the audit version.
  if p_manager then select x.* into r from notice_private.source_requests x where x.request_id=r.request_id for share; end if;
  return jsonb_build_object('request_id',r.request_id,'name',r.name,'state',r.state,'created_at',r.created_at,
    'public_reason',r.public_reason,'source_id',r.source_id,'own',coalesce(r.requester_id=p_owner,false),
    'requester_cancelled',r.requester_cancelled_at is not null)
    || case when p_manager or r.requester_id=p_owner then jsonb_build_object('url',notice_private.safe_http_url(r.candidate_url),'reason',r.reason,'notes',r.notes) else '{}'::jsonb end
    || case when p_manager then jsonb_build_object('management',auth_private.admin_form_context('notice_source_manager')||jsonb_build_object('resource_version',notice_private.management_version('review_request',r.request_id::text))) else '{}'::jsonb end;
end;
$$;

create or replace function public.get_my_notice_source(p_source_id text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); result jsonb; context jsonb;
begin
  context:=auth_private.admin_form_context('notice_source_manager');
  select notice_private.source_dto(s)||jsonb_build_object('subscribed',exists(select 1 from notice_private.subscriptions sub
    where sub.account_id=owner_id and sub.source_id=s.source_id))||case when context is null then '{}'::jsonb else jsonb_build_object('management',context||jsonb_build_object('resource_version',notice_private.management_version('source_metadata',s.source_id))) end into result
    from public.notice_sources s where s.source_id=p_source_id;
  return result;
end;
$$;

create or replace function public.get_qna_moderation_queue(p_page integer default 1,p_limit integer default 20) returns jsonb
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
  return jsonb_build_object('cases',cases,'reconsiderations',requests,'page',p_page,'limit',p_limit,'management',auth_private.admin_form_context('qna_moderator'));
end;
$$;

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
  return jsonb_build_object('management',auth_private.admin_form_context('qna_moderator'),'target_visibility_version',observed_visibility.version,'target_visibility',observed_visibility.state,'restore_action_id',restore_id,'case_id',c.case_id,'target_kind',c.target_kind,'target_id',c.target_id,'reporter_account_id',c.reporter_account_id,
    'target_account_id',c.target_account_id,'reporter_lifecycle',(select a.lifecycle from auth_private.accounts a where a.account_id=c.reporter_account_id),
    'target_lifecycle',(select a.lifecycle from auth_private.accounts a where a.account_id=c.target_account_id),
    'status',c.status,'version',c.version,'submitted_at',c.submitted_at,'pending_hide_id',c.pending_hide_id,'submissions',submissions,'context',context,'audit',history,'actions',actions);
end;
$$;

-- Existing read RPC signatures/grants remain unchanged; row-locking readers are VOLATILE.
alter function public.reviewer_verifications(uuid) volatile;
alter function public.my_notice_access() volatile;
alter function public.get_my_notice_source(text) volatile;
alter function public.get_qna_moderation_queue(integer,integer) volatile;
alter function public.get_qna_moderation_case(uuid) volatile;
commit;
