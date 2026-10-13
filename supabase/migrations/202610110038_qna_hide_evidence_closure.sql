begin;

-- Forward repair for the observed 035-037 partial-conversion failure. Public
-- admission being closed does not prove that an old signed Storage URL has
-- stopped returning bytes. The caller holds the canonical parent/answer and
-- visibility locks, so neither a new child nor a new revision can enter here.
-- Conversion locks follow the same map -> journal order as the service RPCs.
create function qna_private.evidence_target_closed(p_kind text,p_target_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare ref record; e qna_private.evidence_uploads; m qna_private.evidence_object_map;
  j qna_private.evidence_conversion_journal; reserved boolean;
begin
  if p_kind='question' then
    if not exists(select 1 from qna_private.questions where question_id=p_target_id) then return false; end if;
  elsif p_kind='answer' then
    if not exists(select 1 from qna_private.answers where answer_id=p_target_id) then return false; end if;
  else return false;
  end if;
  -- Include the current row independently of revision history, and every old
  -- official revision, including independently hidden or deleted children.
  for ref in
    select a.evidence_upload_id evidence_id,a.author_account_id,a.question_id
      from qna_private.answers a
      where ((p_kind='question' and a.question_id=p_target_id) or (p_kind='answer' and a.answer_id=p_target_id))
        and a.answer_type='official'
    union
    select r.evidence_upload_id,a.author_account_id,a.question_id
      from qna_private.answer_revisions r join qna_private.answers a using(answer_id)
      where ((p_kind='question' and a.question_id=p_target_id) or (p_kind='answer' and a.answer_id=p_target_id))
        and r.answer_type='official'
    order by evidence_id,author_account_id,question_id
  loop
    select * into e from qna_private.evidence_uploads where upload_id=ref.evidence_id for share;
    if not found or e.state<>'attached' or e.author_account_id<>ref.author_account_id or e.question_id<>ref.question_id then
      return false;
    end if;
    select * into m from qna_private.evidence_object_map where evidence_id=e.upload_id for share;
    if not found or m.state<>'ready' or m.sha256 is null or m.verified_at is null then return false; end if;
    select * into j from qna_private.evidence_conversion_journal where evidence_id=e.upload_id for share;
    perform 1 from qna_private.retired_evidence_paths where bucket_id='qna-evidence' and object_name=e.upload_id::text for share;
    reserved:=found;

    -- Do not count only the active version: every matching legacy Storage row
    -- (including archived versions) must be absent. Its permanent reservation
    -- prevents insertion/replacement after this check, including service-role.
    if exists(select 1 from storage.objects where bucket_id='qna-evidence' and name=e.upload_id::text) then return false; end if;
    if j.evidence_id is not null then
      if j.state<>'closed' or j.source_path<>e.upload_id::text or j.source_sha256 is distinct from m.sha256
        or j.copied_at is null or j.verified_at is null or j.mapped_at is null
        or j.retired_at is null or j.closed_at is null or j.last_error_code is not null or not reserved then return false; end if;
    elsif reserved then
      -- A legacy reservation without its journal cannot masquerade as a new
      -- vault-only upload. New private uploads have neither legacy artifact.
      return false;
    end if;
    perform 1 from storage.objects o where o.bucket_id='qna-evidence-vault' and o.name=m.vault_path
      and to_jsonb(o)->>'archived_at' is null and o.metadata->>'mimetype'=e.mime_type
      and o.metadata->>'size'=e.byte_size::text for share;
    if not found then return false; end if;
  end loop;
  return true;
end;
$$;

create or replace function public.finalize_qna_hide(p_action_id uuid,p_expected_version uuid) returns jsonb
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

revoke all on function qna_private.evidence_target_closed(text,uuid) from public,anon,authenticated,service_role;
revoke all on function public.finalize_qna_hide(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.finalize_qna_hide(uuid,uuid) to authenticated;

commit;
