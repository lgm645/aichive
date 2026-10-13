begin;

-- PG-4 B: previously delivered client-cache bytes are an explicit residual.
-- No new Storage/app response may serve hidden material. The old private
-- bucket is closed even for visible images; only the Q&A byte proxy reads.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('qna-evidence-vault','qna-evidence-vault',false,5242880,array['image/png','image/jpeg']);
drop policy qna_evidence_public_read on storage.objects;
create policy qna_evidence_no_direct_access on storage.objects as restrictive
  for all to anon,authenticated
  using(bucket_id not in ('qna-evidence','qna-evidence-vault'))
  with check(bucket_id not in ('qna-evidence','qna-evidence-vault'));

create table qna_private.content_visibility (
  kind text not null check(kind in ('question','answer')),
  target_id uuid not null,
  state text not null default 'visible' check(state in ('visible','closing','hidden')),
  version uuid not null default gen_random_uuid(),
  primary key(kind,target_id)
);
insert into qna_private.content_visibility(kind,target_id)
  select 'question',question_id from qna_private.questions union all
  select 'answer',answer_id from qna_private.answers;
create function qna_private.initialize_content_visibility() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='questions' then
    insert into qna_private.content_visibility(kind,target_id) values('question',new.question_id);
  else
    insert into qna_private.content_visibility(kind,target_id) values('answer',new.answer_id);
  end if;
  return new;
end;
$$;
create trigger qna_question_visibility_insert after insert on qna_private.questions
  for each row execute function qna_private.initialize_content_visibility();
create trigger qna_answer_visibility_insert after insert on qna_private.answers
  for each row execute function qna_private.initialize_content_visibility();
create function qna_private.question_visible(p_question_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from qna_private.questions q join qna_private.content_visibility v
    on v.kind='question' and v.target_id=q.question_id
    where q.question_id=p_question_id and v.state='visible');
$$;
create function qna_private.answer_visible(p_answer_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from qna_private.answers a join qna_private.content_visibility v
    on v.kind='answer' and v.target_id=a.answer_id
    where a.answer_id=p_answer_id and v.state='visible' and qna_private.question_visible(a.question_id));
$$;
create function qna_private.moderator_id() returns uuid
language plpgsql security definer set search_path='' as $$
declare id uuid;
begin
  select a.account_id into id from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.auth_user_id=auth.uid() and a.lifecycle='active' and u.email_confirmed_at is not null for share of a;
  if id is null then return null; end if;
  perform 1 from auth_private.account_capabilities where account_id=id and capability='qna_moderator' for share;
  if not found then return null; end if;
  return id;
end;
$$;

create table qna_private.evidence_object_map (
  evidence_id uuid primary key references qna_private.evidence_uploads(upload_id) on delete restrict,
  vault_path text not null unique default ('objects/'||gen_random_uuid()::text)
    check(vault_path ~ '^objects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  state text not null check(state in ('legacy','allocated','ready','abandoned')),
  sha256 text check(sha256 ~ '^[0-9a-f]{64}$'),
  verified_at timestamptz,
  check(state<>'ready' or (sha256 is not null and verified_at is not null))
);
create table qna_private.evidence_conversion_journal (
  evidence_id uuid primary key references qna_private.evidence_object_map(evidence_id) on delete restrict,
  source_path text not null unique,
  state text not null default 'inventoried' check(state in ('inventoried','verified','retiring','closed','blocked')),
  source_sha256 text check(source_sha256 ~ '^[0-9a-f]{64}$'),
  copied_at timestamptz,
  verified_at timestamptz,
  mapped_at timestamptz,
  retired_at timestamptz,
  closed_at timestamptz,
  last_error_code text check(last_error_code in ('copy_failed','integrity_failed','retire_failed','closure_failed','unexpected_versions')),
  attempts integer not null default 0 check(attempts>=0),
  check(source_path=evidence_id::text),
  check(state<>'closed' or (source_sha256 is not null and closed_at is not null and retired_at is not null))
);
-- Every attached historical reference is inventoried, including images that
-- are absent from the answer's current revision. Missing bytes block conversion.
insert into qna_private.evidence_object_map(evidence_id,state)
  select e.upload_id,'legacy' from qna_private.evidence_uploads e
  where e.state='attached' and exists(select 1 from qna_private.answer_revisions r where r.evidence_upload_id=e.upload_id);
insert into qna_private.evidence_conversion_journal(evidence_id,source_path)
  select evidence_id,evidence_id::text from qna_private.evidence_object_map where state='legacy';
-- Reservations outlive logical references. Neither restore nor retry may
-- recreate an old path and reactivate an unversioned legacy signed token.
create table qna_private.retired_evidence_paths (
  bucket_id text not null check(bucket_id='qna-evidence'),
  object_name text not null,
  reserved_at timestamptz not null default clock_timestamp(),
  primary key(bucket_id,object_name)
);
insert into qna_private.retired_evidence_paths(bucket_id,object_name)
  select 'qna-evidence',source_path from qna_private.evidence_conversion_journal;
create function qna_private.guard_evidence_storage_path() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from qna_private.retired_evidence_paths r
      where r.bucket_id=new.bucket_id and r.object_name=new.name)
    or (tg_op='UPDATE' and exists(select 1 from qna_private.retired_evidence_paths r
      where r.bucket_id=old.bucket_id and r.object_name=old.name)) then
    raise exception 'Retired Q&A evidence path' using errcode='42501';
  end if;
  if new.bucket_id='qna-evidence-vault' and not exists(select 1 from qna_private.evidence_object_map m
    where m.vault_path=new.name and m.state in ('allocated','legacy')) then
    raise exception 'Unallocated Q&A evidence path' using errcode='42501';
  end if;
  return new;
end;
$$;
create trigger qna_evidence_storage_path_guard before insert or update on storage.objects
  for each row execute function qna_private.guard_evidence_storage_path();

create function qna_private.evidence_object_ready(p_evidence_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from qna_private.evidence_uploads e join qna_private.evidence_object_map m on m.evidence_id=e.upload_id
    join storage.objects o on o.bucket_id='qna-evidence-vault' and o.name=m.vault_path
    where e.upload_id=p_evidence_id and m.state='ready' and m.sha256 is not null and m.verified_at is not null
      and o.metadata->>'mimetype'=e.mime_type and (o.metadata->>'size')::bigint=e.byte_size);
$$;
-- Safe metadata only. The app proxy obtains physical paths through the
-- service-only delivery RPC, never a caller-visible descriptor or signed URL.
create or replace function public.qna_evidence_is_public(p_name text) returns boolean
language sql stable security definer set search_path='' as $$ select false; $$;
create or replace function public.public_qna_evidence(p_answer_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('mime_type',e.mime_type,'byte_size',e.byte_size)
    from qna_private.answers a join qna_private.evidence_uploads e on e.upload_id=a.evidence_upload_id
    where a.answer_id=p_answer_id and a.answer_type='official' and e.state='attached'
      and e.author_account_id=a.author_account_id and e.question_id=a.question_id
      and qna_private.answer_visible(a.answer_id) and qna_private.evidence_object_ready(e.upload_id);
$$;
create or replace function public.public_qna_revision_evidence(p_answer_id uuid,p_revision_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('mime_type',e.mime_type,'byte_size',e.byte_size)
    from qna_private.answer_revisions r join qna_private.answers a using(answer_id)
      join qna_private.evidence_uploads e on e.upload_id=r.evidence_upload_id
    where a.answer_id=p_answer_id and r.revision_id=p_revision_id and r.answer_type='official' and e.state='attached'
      and e.author_account_id=a.author_account_id and e.question_id=a.question_id
      and qna_private.answer_visible(a.answer_id) and qna_private.evidence_object_ready(e.upload_id);
$$;

-- A permit is durable before Storage download or HTTP emission. A committed
-- 'closing' state stops admission; hide may finalize only after every relevant
-- ordinary permit has finished AFTER the underlying HTTP response closes.
-- No timeout/TTL reclaims an orphan: stopped-sender proof is required to recover.
create table qna_private.evidence_serving_permits (
  permit_id uuid primary key default gen_random_uuid(),
  question_id uuid not null references qna_private.questions(question_id) on delete restrict,
  answer_id uuid not null references qna_private.answers(answer_id) on delete restrict,
  revision_id uuid not null references qna_private.answer_revisions(revision_id) on delete restrict,
  evidence_id uuid not null references qna_private.evidence_uploads(upload_id) on delete restrict,
  mode text not null check(mode in ('public','moderator')),
  requester_account_id uuid references auth_private.accounts(account_id) on delete restrict,
  worker_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz
);
create index qna_active_question_delivery on qna_private.evidence_serving_permits(question_id)
  where finished_at is null and mode='public';
create index qna_active_answer_delivery on qna_private.evidence_serving_permits(answer_id)
  where finished_at is null and mode='public';
create index qna_active_worker_delivery on qna_private.evidence_serving_permits(worker_id) where finished_at is null;

create function public.allocate_qna_evidence_object(p_evidence_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare slot qna_private.evidence_uploads; m qna_private.evidence_object_map; aid uuid;
begin
  select author_account_id into aid from qna_private.evidence_uploads where upload_id=p_evidence_id;
  perform 1 from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.account_id=aid and a.lifecycle='active' and u.email_confirmed_at is not null for share of a;
  if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  perform 1 from auth_private.member_verifications where account_id=aid and state='verified' and verified_cohort is not null for share;
  if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  perform 1 from auth_private.operational_restrictions where account_id=aid and restricted=false for share;
  if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  select * into slot from qna_private.evidence_uploads where upload_id=p_evidence_id;
  perform 1 from qna_private.questions where question_id=slot.question_id for share;
  if not found or not qna_private.question_visible(slot.question_id) then
    raise exception 'Evidence unavailable' using errcode='42501'; end if;
  select * into slot from qna_private.evidence_uploads where upload_id=p_evidence_id for update;
  if slot.state<>'pending' or slot.expires_at<=clock_timestamp() then
    raise exception 'Evidence unavailable' using errcode='42501'; end if;
  insert into qna_private.evidence_object_map(evidence_id,state) values(p_evidence_id,'allocated') on conflict(evidence_id) do nothing;
  select * into strict m from qna_private.evidence_object_map where evidence_id=p_evidence_id;
  if m.state not in ('allocated','ready') then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  return jsonb_build_object('evidence_id',p_evidence_id,'object_name',m.vault_path,'mime_type',slot.mime_type,'byte_size',slot.byte_size);
end;
$$;
create function public.confirm_qna_evidence_object(p_evidence_id uuid,p_sha256 text) returns void
language plpgsql security definer set search_path='' as $$
declare slot qna_private.evidence_uploads; m qna_private.evidence_object_map;
begin
  if p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$' then raise exception 'Invalid evidence digest' using errcode='22023'; end if;
  select * into slot from qna_private.evidence_uploads where upload_id=p_evidence_id for update;
  select * into m from qna_private.evidence_object_map where evidence_id=p_evidence_id for update;
  if slot.upload_id is null or slot.state<>'pending' or m.evidence_id is null or m.state not in ('allocated','ready')
    or (m.sha256 is not null and m.sha256<>p_sha256) then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  if not exists(select 1 from storage.objects where bucket_id='qna-evidence-vault' and name=m.vault_path
      and metadata->>'mimetype'=slot.mime_type and (metadata->>'size')::bigint=slot.byte_size) then
    raise exception 'Evidence unavailable' using errcode='42501'; end if;
  update qna_private.evidence_object_map set state='ready',sha256=p_sha256,verified_at=coalesce(verified_at,clock_timestamp()) where evidence_id=p_evidence_id;
end;
$$;
create function public.qna_unpublished_evidence_object(p_evidence_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
  declare m qna_private.evidence_object_map; slot qna_private.evidence_uploads;
begin
  select * into slot from qna_private.evidence_uploads where upload_id=p_evidence_id for update;
  if slot.upload_id is null or slot.state<>'abandoned'
    or exists(select 1 from qna_private.answer_revisions where evidence_upload_id=p_evidence_id) then
    raise exception 'Evidence unavailable' using errcode='42501'; end if;
  select * into m from qna_private.evidence_object_map where evidence_id=p_evidence_id;
  if m.evidence_id is null then return null; end if;
  return jsonb_build_object('evidence_id',p_evidence_id,'object_name',m.vault_path,'mime_type',slot.mime_type,'byte_size',slot.byte_size);
end;
$$;
create function public.finish_qna_unpublished_evidence_object(p_evidence_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform public.qna_unpublished_evidence_object(p_evidence_id);
  if exists(select 1 from qna_private.evidence_object_map m join storage.objects o on o.bucket_id='qna-evidence-vault' and o.name=m.vault_path
    where m.evidence_id=p_evidence_id) then raise exception 'Evidence cleanup incomplete' using errcode='42501'; end if;
  update qna_private.evidence_object_map set state='abandoned' where evidence_id=p_evidence_id;
end;
$$;

create function public.begin_qna_evidence_delivery(p_answer_id uuid,p_revision_id uuid,p_auth_user_id uuid,p_mode text,p_worker_id uuid) returns jsonb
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
create function public.finish_qna_evidence_delivery(p_permit_id uuid,p_worker_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  update qna_private.evidence_serving_permits set finished_at=coalesce(finished_at,clock_timestamp())
    where permit_id=p_permit_id and worker_id=p_worker_id;
  if not found then raise exception 'Evidence delivery unavailable' using errcode='42501'; end if;
end;
$$;

create function public.qna_evidence_vault_inventory(p_limit integer default 50) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(row_data),'[]'::jsonb) from (
    select jsonb_build_object('evidence_id',e.upload_id,'object_name',m.vault_path,'source_path',j.source_path,'state',j.state,
      'mime_type',e.mime_type,'byte_size',e.byte_size,'sha256',m.sha256,
      'source_versions',coalesce((select jsonb_agg(jsonb_build_object('version',to_jsonb(o)->>'version','archived_at',to_jsonb(o)->>'archived_at'))
        from storage.objects o where o.bucket_id='qna-evidence' and o.name=j.source_path),'[]'::jsonb)) row_data
    from qna_private.evidence_conversion_journal j join qna_private.evidence_object_map m using(evidence_id)
      join qna_private.evidence_uploads e on e.upload_id=j.evidence_id
    where j.state<>'closed' order by j.evidence_id limit greatest(1,least(coalesce(p_limit,50),50))
  ) bounded;
$$;
create function public.verify_qna_evidence_conversion(p_evidence_id uuid,p_source_sha256 text,p_copy_sha256 text,p_byte_size integer,p_mime_type text) returns void
language plpgsql security definer set search_path='' as $$
declare e qna_private.evidence_uploads; m qna_private.evidence_object_map; j qna_private.evidence_conversion_journal;
begin
  select * into e from qna_private.evidence_uploads where upload_id=p_evidence_id;
  select * into m from qna_private.evidence_object_map where evidence_id=p_evidence_id for update;
  select * into j from qna_private.evidence_conversion_journal where evidence_id=p_evidence_id for update;
  if e.upload_id is null or j.evidence_id is null or p_source_sha256 is null or p_source_sha256 !~ '^[0-9a-f]{64}$'
    or p_source_sha256 is distinct from p_copy_sha256 or p_byte_size is distinct from e.byte_size or p_mime_type is distinct from e.mime_type
    or (m.sha256 is not null and m.sha256<>p_source_sha256) then raise exception 'Evidence integrity failure' using errcode='22023'; end if;
  if j.state='closed' then return; end if;
  if not exists(select 1 from storage.objects where bucket_id='qna-evidence-vault' and name=m.vault_path
    and metadata->>'mimetype'=e.mime_type and (metadata->>'size')::bigint=e.byte_size) then
    raise exception 'Evidence integrity failure' using errcode='22023'; end if;
  update qna_private.evidence_object_map set sha256=p_source_sha256,verified_at=coalesce(verified_at,clock_timestamp()) where evidence_id=p_evidence_id;
  update qna_private.evidence_conversion_journal set state='verified',source_sha256=p_source_sha256,
    copied_at=coalesce(copied_at,clock_timestamp()),verified_at=coalesce(verified_at,clock_timestamp()),mapped_at=coalesce(mapped_at,clock_timestamp()),
    last_error_code=null,attempts=attempts+1 where evidence_id=p_evidence_id;
end;
$$;
create function public.retire_qna_evidence_conversion(p_evidence_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from qna_private.evidence_object_map where evidence_id=p_evidence_id for update;
  update qna_private.evidence_conversion_journal set state='retiring',last_error_code=null
    where evidence_id=p_evidence_id and state in ('verified','retiring','blocked') and source_sha256 is not null;
  if not found and not exists(select 1 from qna_private.evidence_conversion_journal where evidence_id=p_evidence_id and state='closed') then
    raise exception 'Evidence conversion unavailable' using errcode='42501'; end if;
end;
$$;
create function public.close_qna_evidence_conversion(p_evidence_id uuid,p_fresh_access_denied boolean) returns void
language plpgsql security definer set search_path='' as $$
declare m qna_private.evidence_object_map; j qna_private.evidence_conversion_journal;
begin
  select * into m from qna_private.evidence_object_map where evidence_id=p_evidence_id for update;
  select * into j from qna_private.evidence_conversion_journal where evidence_id=p_evidence_id for update;
  if j.state='closed' then return; end if;
  if j.evidence_id is null or j.state<>'retiring' or p_fresh_access_denied is distinct from true or m.sha256 is null
    or exists(select 1 from storage.objects where bucket_id='qna-evidence' and name=j.source_path)
    or not exists(select 1 from storage.objects o join qna_private.evidence_uploads e on e.upload_id=p_evidence_id
      where o.bucket_id='qna-evidence-vault' and o.name=m.vault_path and o.metadata->>'mimetype'=e.mime_type and (o.metadata->>'size')::bigint=e.byte_size) then
    raise exception 'Evidence closure incomplete' using errcode='42501'; end if;
  update qna_private.evidence_conversion_journal set state='closed',retired_at=clock_timestamp(),closed_at=clock_timestamp(),last_error_code=null where evidence_id=p_evidence_id;
  update qna_private.evidence_object_map set state='ready' where evidence_id=p_evidence_id;
end;
$$;
create function public.block_qna_evidence_conversion(p_evidence_id uuid,p_error_code text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_error_code is null or p_error_code not in ('copy_failed','integrity_failed','retire_failed','closure_failed','unexpected_versions') then
    raise exception 'Invalid conversion failure' using errcode='22023'; end if;
  update qna_private.evidence_conversion_journal set state='blocked',last_error_code=p_error_code,attempts=attempts+1
    where evidence_id=p_evidence_id and state<>'closed';
end;
$$;

alter table qna_private.content_visibility enable row level security;
alter table qna_private.evidence_object_map enable row level security;
alter table qna_private.evidence_conversion_journal enable row level security;
alter table qna_private.retired_evidence_paths enable row level security;
alter table qna_private.evidence_serving_permits enable row level security;
revoke all on qna_private.content_visibility,qna_private.evidence_object_map,qna_private.evidence_conversion_journal,
  qna_private.retired_evidence_paths,qna_private.evidence_serving_permits from public,anon,authenticated,service_role;
revoke all on function qna_private.initialize_content_visibility(),qna_private.question_visible(uuid),qna_private.answer_visible(uuid),
  qna_private.moderator_id(),qna_private.guard_evidence_storage_path(),qna_private.evidence_object_ready(uuid) from public,anon,authenticated,service_role;
revoke all on function public.allocate_qna_evidence_object(uuid),public.confirm_qna_evidence_object(uuid,text),
  public.qna_unpublished_evidence_object(uuid),public.finish_qna_unpublished_evidence_object(uuid),
  public.begin_qna_evidence_delivery(uuid,uuid,uuid,text,uuid),public.finish_qna_evidence_delivery(uuid,uuid),
  public.qna_evidence_vault_inventory(integer),public.verify_qna_evidence_conversion(uuid,text,text,integer,text),
  public.retire_qna_evidence_conversion(uuid),public.close_qna_evidence_conversion(uuid,boolean),public.block_qna_evidence_conversion(uuid,text)
  from public,anon,authenticated,service_role;
grant execute on function public.allocate_qna_evidence_object(uuid),public.confirm_qna_evidence_object(uuid,text),
  public.qna_unpublished_evidence_object(uuid),public.finish_qna_unpublished_evidence_object(uuid),
  public.begin_qna_evidence_delivery(uuid,uuid,uuid,text,uuid),public.finish_qna_evidence_delivery(uuid,uuid),
  public.qna_evidence_vault_inventory(integer),public.verify_qna_evidence_conversion(uuid,text,text,integer,text),
  public.retire_qna_evidence_conversion(uuid),public.close_qna_evidence_conversion(uuid,boolean),public.block_qna_evidence_conversion(uuid,text)
  to service_role;

commit;
