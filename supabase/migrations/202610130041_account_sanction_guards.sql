begin;

-- Authorization incarnations are preconditions, not a capability-grant API.
-- Existing assignments and the canonical restriction Boolean are unchanged.
alter table auth_private.account_capabilities add column grant_version uuid not null default gen_random_uuid();
alter table auth_private.operational_restrictions add column sanction_version uuid not null default gen_random_uuid();

create function auth_private.rotate_capability_grant_version() returns trigger
language plpgsql set search_path='' as $$
begin new.grant_version:=gen_random_uuid(); return new; end;
$$;
create trigger account_capability_incarnation before insert or update on auth_private.account_capabilities
  for each row execute function auth_private.rotate_capability_grant_version();
create function auth_private.rotate_restriction_version() returns trigger
language plpgsql set search_path='' as $$
begin new.sanction_version:=gen_random_uuid(); return new; end;
$$;
create trigger account_restriction_incarnation before update on auth_private.operational_restrictions
  for each row execute function auth_private.rotate_restriction_version();

-- No direct grant: only reviewed feature helpers call this shared SQL boundary.
-- Private reads/actions must also fail closed for an already restricted manager.
create function auth_private.unrestricted_capability_id(p_capability text) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  select a.account_id into actor from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.auth_user_id=auth.uid() and a.lifecycle='active' and u.email_confirmed_at is not null for share of a;
  if actor is null then return null; end if;
  perform 1 from auth_private.operational_restrictions where account_id=actor and restricted=false for share;
  if not found then return null; end if;
  perform 1 from auth_private.account_capabilities where account_id=actor and capability=p_capability for share;
  if not found then return null; end if;
  return actor;
end;
$$;
create or replace function auth_private.verification_reviewer_id() returns uuid
language plpgsql security definer set search_path='' as $$
begin return auth_private.unrestricted_capability_id('verification_reviewer'); end;
$$;
create or replace function qna_private.moderator_id() returns uuid
language plpgsql security definer set search_path='' as $$
begin return auth_private.unrestricted_capability_id('qna_moderator'); end;
$$;
create or replace function notice_private.is_manager(p_owner uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin return coalesce(auth_private.unrestricted_capability_id('notice_source_manager')=p_owner,false); end;
$$;

revoke all on function auth_private.rotate_capability_grant_version(),auth_private.rotate_restriction_version(),
  auth_private.unrestricted_capability_id(text),auth_private.verification_reviewer_id(),qna_private.moderator_id(),notice_private.is_manager(uuid)
  from public,anon,authenticated,service_role;

-- The two service-only image functions below also check restriction directly.

create or replace function public.begin_qna_evidence_delivery(p_answer_id uuid,p_revision_id uuid,p_auth_user_id uuid,p_mode text,p_worker_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare qid uuid; aid uuid; a qna_private.answers; r qna_private.answer_revisions; e qna_private.evidence_uploads;
  m qna_private.evidence_object_map; pid uuid;
begin
  if p_mode is null or p_mode not in ('public','moderator') or p_worker_id is null then
    raise exception 'Invalid evidence request' using errcode='22023'; end if;
  -- p_auth_user_id comes ONLY from server auth.getUser. Browser roles cannot
  -- execute this function. Revalidate the canonical SQL identity/capability.
  if p_auth_user_id is not null then
    select x.account_id into aid from auth_private.accounts x join auth.users u on u.id=x.auth_user_id
      where x.auth_user_id=p_auth_user_id and x.lifecycle='active' and u.email_confirmed_at is not null for share of x;
    if aid is null then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  if p_mode='moderator' then
    perform 1 from auth_private.operational_restrictions where account_id=aid and restricted=false for share;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
    perform 1 from auth_private.account_capabilities where account_id=aid and capability='qna_moderator' for share;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  select question_id into qid from qna_private.answers where answer_id=p_answer_id;
  perform 1 from qna_private.questions where question_id=qid for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  select * into a from qna_private.answers where answer_id=p_answer_id and question_id=qid for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.content_visibility where kind='question' and target_id=qid for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.content_visibility where kind='answer' and target_id=p_answer_id for share;
  if not found or (p_mode='public' and not qna_private.answer_visible(p_answer_id)) then
    raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  select * into r from qna_private.answer_revisions where answer_id=a.answer_id and revision_id=coalesce(p_revision_id,a.revision_id);
  if not found or r.answer_type<>'official' or r.evidence_upload_id is null then
    raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  select * into e from qna_private.evidence_uploads where upload_id=r.evidence_upload_id
    and author_account_id=a.author_account_id and question_id=qid and state='attached';
  select * into m from qna_private.evidence_object_map where evidence_id=e.upload_id and state='ready';
  if e.upload_id is null or m.evidence_id is null then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  if (select count(*) from qna_private.evidence_serving_permits where worker_id=p_worker_id and finished_at is null)>=64 then
    raise exception 'Evidence delivery unavailable' using errcode='53300'; end if;
  insert into qna_private.evidence_serving_permits(question_id,answer_id,revision_id,evidence_id,mode,requester_account_id,worker_id)
    values(qid,a.answer_id,r.revision_id,e.upload_id,p_mode,aid,p_worker_id) returning permit_id into pid;
  return jsonb_build_object('permit_id',pid,'evidence_id',e.upload_id,'answer_id',a.answer_id,'question_id',qid,'revision_id',r.revision_id,
    'object_name',m.vault_path,'mime_type',e.mime_type,'byte_size',e.byte_size,'sha256',m.sha256);
end;
$$;

create or replace function public.revalidate_qna_evidence_delivery(p_permit_id uuid,p_worker_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare p qna_private.evidence_serving_permits;
begin
  select * into p from qna_private.evidence_serving_permits
    where permit_id=p_permit_id and worker_id=p_worker_id and finished_at is null for share;
  if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  if p.requester_account_id is not null then
    perform 1 from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
      where a.account_id=p.requester_account_id and a.lifecycle='active' and u.email_confirmed_at is not null for share of a;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  if p.mode='moderator' then
    perform 1 from auth_private.operational_restrictions where account_id=p.requester_account_id and restricted=false for share;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
    perform 1 from auth_private.account_capabilities where account_id=p.requester_account_id and capability='qna_moderator' for share;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  perform 1 from qna_private.questions where question_id=p.question_id for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.answers where answer_id=p.answer_id and question_id=p.question_id for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.content_visibility where kind='question' and target_id=p.question_id for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.content_visibility where kind='answer' and target_id=p.answer_id for share;
  if not found or (p.mode='public' and not qna_private.answer_visible(p.answer_id)) then
    raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.answer_revisions r
    join qna_private.answers a on a.answer_id=r.answer_id
    join qna_private.evidence_uploads e on e.upload_id=r.evidence_upload_id
    join qna_private.evidence_object_map m on m.evidence_id=e.upload_id
    where r.answer_id=p.answer_id and r.revision_id=p.revision_id and r.answer_type='official'
      and e.upload_id=p.evidence_id and e.author_account_id=a.author_account_id and e.question_id=p.question_id
      and e.state='attached' and m.state='ready' and m.sha256 is not null and m.verified_at is not null;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
end;
$$;

-- CREATE OR REPLACE retains existing service-only ACLs; make them explicit.
revoke all on function public.begin_qna_evidence_delivery(uuid,uuid,uuid,text,uuid),public.revalidate_qna_evidence_delivery(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.begin_qna_evidence_delivery(uuid,uuid,uuid,text,uuid),public.revalidate_qna_evidence_delivery(uuid,uuid) to service_role;

commit;
