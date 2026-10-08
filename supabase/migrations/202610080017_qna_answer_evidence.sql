begin;

-- Dedicated private bucket. Only linked public answer evidence is readable;
-- browser roles have no upload/overwrite/delete policy in this bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('qna-evidence','qna-evidence',false,5242880,array['image/png','image/jpeg']);

create function public.begin_qna_evidence(p_question_id uuid,p_mime_type text,p_byte_size integer) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  if p_mime_type is null or p_mime_type not in ('image/png','image/jpeg') or p_byte_size is null or p_byte_size not between 1 and 5242880 then
    raise exception 'Invalid evidence' using errcode='22023'; end if;
  perform 1 from qna_private.questions where question_id=p_question_id for key share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  perform qna_private.consume_write(writer.account_id,'upload');
  insert into qna_private.evidence_uploads(question_id,author_account_id,mime_type,byte_size)
    values(p_question_id,writer.account_id,p_mime_type,p_byte_size) returning upload_id into id;
  return id;
end;
$$;

create function public.abandon_qna_evidence(p_upload_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; slot qna_private.evidence_uploads;
begin
  -- Unpublished artifact compensation remains possible after withdrawal/revoke.
  -- No published content or attached evidence can be removed by this routine.
  select a.account_id into owner_id from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.auth_user_id=auth.uid() and u.email_confirmed_at is not null for update of a;
  if owner_id is null then return false; end if;
  select * into slot from qna_private.evidence_uploads where upload_id=p_upload_id and author_account_id=owner_id for update;
  if not found or slot.state<>'pending' then return false; end if;
  update qna_private.evidence_uploads set state='abandoned' where upload_id=slot.upload_id;
  return true;
end;
$$;

create function public.create_qna_answer(p_question_id uuid,p_body text,p_answer_type text,
  p_source_description text default null,p_experience_period text default null,p_evidence_upload_id uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; s qna_private.settings; body text; source text; period text; slot qna_private.evidence_uploads; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  perform 1 from qna_private.questions where question_id=p_question_id for key share;
  if not found then raise exception 'Question unavailable' using errcode='P0002'; end if;
  select * into strict s from qna_private.settings where singleton;
  if p_body is null or char_length(p_body)>s.body_max*4+32 or p_answer_type is null or p_answer_type not in ('official','experience','opinion')
    or char_length(p_source_description)>1232 or char_length(p_experience_period)>352 then
    raise exception 'Invalid answer' using errcode='22023'; end if;
  body:=qna_private.normalized_text(p_body); source:=qna_private.normalized_text(p_source_description,true); period:=qna_private.normalized_text(p_experience_period,true);
  if char_length(body) not between 1 and s.body_max
    or (p_answer_type='official' and (source is null or char_length(source) not between 1 and 300 or period is not null or p_evidence_upload_id is null))
    or (p_answer_type='experience' and (period is null or char_length(period) not between 1 and 80 or source is not null or p_evidence_upload_id is not null))
    or (p_answer_type='opinion' and (source is not null or period is not null or p_evidence_upload_id is not null)) then
    raise exception 'Invalid answer' using errcode='22023'; end if;
  if p_answer_type='official' then
    select * into slot from qna_private.evidence_uploads where upload_id=p_evidence_upload_id for update;
    if not found or slot.author_account_id<>writer.account_id or slot.question_id<>p_question_id or slot.state<>'pending' or slot.expires_at<=clock_timestamp() then
      raise exception 'Evidence unavailable' using errcode='42501'; end if;
    if not exists(select 1 from storage.objects where bucket_id='qna-evidence' and name=slot.upload_id::text
      and metadata->>'mimetype'=slot.mime_type and (metadata->>'size')::bigint=slot.byte_size) then
      raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  perform qna_private.consume_write(writer.account_id,'answer');
  insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,source_description,experience_period,evidence_upload_id)
    values(p_question_id,writer.account_id,writer.nickname,writer.cohort,body,p_answer_type,source,period,p_evidence_upload_id) returning answer_id into id;
  if p_evidence_upload_id is not null then update qna_private.evidence_uploads set state='attached' where upload_id=p_evidence_upload_id; end if;
  perform auth_private.retain_qna_attribution(writer.account_id,writer.nickname);
  return id;
end;
$$;

create function public.qna_evidence_is_public(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from qna_private.evidence_uploads e join qna_private.answers a on a.evidence_upload_id=e.upload_id
    where e.upload_id=case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p_name::uuid end
      and e.state='attached' and a.answer_type='official');
$$;
create policy qna_evidence_public_read on storage.objects for select to anon,authenticated
  using(bucket_id='qna-evidence' and public.qna_evidence_is_public(name));

-- Necessary random public asset reference only; no author/account identifiers.
create function public.public_qna_evidence(p_answer_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('object_name',e.upload_id,'mime_type',e.mime_type,'byte_size',e.byte_size)
  from qna_private.answers a join qna_private.evidence_uploads e on e.upload_id=a.evidence_upload_id
  where a.answer_id=p_answer_id and a.answer_type='official' and e.state='attached';
$$;

revoke all on function public.begin_qna_evidence(uuid,text,integer),public.abandon_qna_evidence(uuid),
  public.create_qna_answer(uuid,text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.begin_qna_evidence(uuid,text,integer),public.abandon_qna_evidence(uuid),
  public.create_qna_answer(uuid,text,text,text,text,uuid) to authenticated;
revoke all on function public.qna_evidence_is_public(text),public.public_qna_evidence(uuid) from public,anon,authenticated;
grant execute on function public.qna_evidence_is_public(text),public.public_qna_evidence(uuid) to anon,authenticated;

commit;
