begin;

create table timetable_private.attachment_drafts (
  draft_id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth_private.accounts,
  snapshot jsonb not null,
  content_hash text not null,
  expires_at timestamptz not null default (now()+interval '24 hours'),
  unique(account_id,content_hash)
);
alter table timetable_private.attachment_drafts enable row level security;
revoke all on timetable_private.attachment_drafts from public,anon,authenticated,service_role;

create function public.prepare_my_timetable_attachment(p_id uuid,p_expected_version bigint,p_courses jsonb,p_appearance jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; saved timetable_private.timetables; c jsonb; m jsonb; key text; field jsonb;
  actual_codes text[]; value jsonb; digest text; prepared timetable_private.attachment_drafts;
begin
  select account_id into owner_id from auth_private.accounts where auth_user_id=auth.uid() and lifecycle='active' for update;
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  select * into saved from timetable_private.timetables where timetable_id=p_id and account_id=owner_id for share;
  if not found then raise exception 'Timetable not found' using errcode='P0002'; end if;
  if p_expected_version is null or saved.version<>p_expected_version then raise exception 'Timetable changed' using errcode='40001'; end if;
  if jsonb_typeof(p_courses) is distinct from 'array' then raise exception 'Invalid courses' using errcode='22023'; end if;
  if jsonb_array_length(p_courses) not between 1 and 40 or octet_length(p_courses::text)>512000 then raise exception 'Invalid courses' using errcode='22023'; end if;
  for c in select jsonb_array_elements(p_courses) loop
    if jsonb_typeof(c) is distinct from 'object' then raise exception 'Invalid course' using errcode='22023'; end if;
    if exists(select 1 from jsonb_object_keys(c) k where k not in ('code','name','instructor','department','category','credits','location','rawTime','meetings')) then raise exception 'Invalid course fields' using errcode='22023'; end if;
    foreach key in array array['code','name','instructor','department','category','location','rawTime'] loop
      if jsonb_typeof(c->key) is distinct from 'string' or char_length(c->>key)>5000 then raise exception 'Invalid course text' using errcode='22023'; end if;
    end loop;
    if (c->>'code') !~ '^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$' or char_length(c->>'name') not between 1 and 300
      or jsonb_typeof(c->'credits') is distinct from 'number' then raise exception 'Invalid course' using errcode='22023'; end if;
    if (c->>'credits')::numeric not between 0 and 30 then raise exception 'Invalid credits' using errcode='22023'; end if;
    if jsonb_typeof(c->'meetings') is distinct from 'array' then raise exception 'Invalid meetings' using errcode='22023'; end if;
    if jsonb_array_length(c->'meetings')>100 then raise exception 'Invalid meetings' using errcode='22023'; end if;
    for m in select jsonb_array_elements(c->'meetings') loop
      if jsonb_typeof(m) is distinct from 'object' then raise exception 'Invalid meeting' using errcode='22023'; end if;
      if exists(select 1 from jsonb_object_keys(m) k where k not in ('day','start','end')) then raise exception 'Invalid meeting fields' using errcode='22023'; end if;
      foreach key in array array['day','start','end'] loop
        if jsonb_typeof(m->key) is distinct from 'number' then raise exception 'Invalid meeting number' using errcode='22023'; end if;
        if mod((m->>key)::numeric,1)<>0 then raise exception 'Invalid meeting number' using errcode='22023'; end if;
      end loop;
      if (m->>'day')::numeric not between 0 and 6 or (m->>'start')::numeric<0 or (m->>'end')::numeric>1440 or (m->>'start')::numeric>=(m->>'end')::numeric then raise exception 'Invalid meeting bounds' using errcode='22023'; end if;
    end loop;
  end loop;
  select array_agg(entry.course_json->>'code' order by entry.course_json->>'code') into actual_codes from jsonb_array_elements(p_courses) as entry(course_json);
  if actual_codes is distinct from saved.codes then raise exception 'Course selection changed' using errcode='22023'; end if;
  if jsonb_typeof(p_appearance) is distinct from 'object' then raise exception 'Invalid appearance' using errcode='22023'; end if;
  if exists(select 1 from jsonb_object_keys(p_appearance) k where k not in ('fields','fontSize','colorSeed')) then raise exception 'Invalid appearance fields' using errcode='22023'; end if;
  if jsonb_typeof(p_appearance->'fields') is distinct from 'array' then raise exception 'Invalid display fields' using errcode='22023'; end if;
  if jsonb_array_length(p_appearance->'fields') not between 1 and 6 then raise exception 'Invalid display fields' using errcode='22023'; end if;
  for field in select jsonb_array_elements(p_appearance->'fields') loop
    if jsonb_typeof(field)<>'string' or (field#>>'{}') not in ('name','time','location','instructor','code','credits') then raise exception 'Invalid display field' using errcode='22023'; end if;
  end loop;
  if (select count(distinct f) from jsonb_array_elements(p_appearance->'fields') f)<>jsonb_array_length(p_appearance->'fields') then raise exception 'Duplicate display field' using errcode='22023'; end if;
  foreach key in array array['fontSize','colorSeed'] loop
    if jsonb_typeof(p_appearance->key) is distinct from 'number' then raise exception 'Invalid appearance number' using errcode='22023'; end if;
    if mod((p_appearance->>key)::numeric,1)<>0 then raise exception 'Invalid appearance number' using errcode='22023'; end if;
  end loop;
  if (p_appearance->>'fontSize')::numeric not between 10 and 20 or (p_appearance->>'colorSeed')::numeric not between 0 and 4294967295 then raise exception 'Invalid appearance bounds' using errcode='22023'; end if;
  value:=jsonb_build_object('name',saved.name,'year',saved.year,'term',saved.term,'courses',p_courses,'appearance',p_appearance);
  digest:=md5(value::text);
  delete from timetable_private.attachment_drafts where account_id=owner_id and expires_at<=now();
  select * into prepared from timetable_private.attachment_drafts where account_id=owner_id and content_hash=digest;
  if not found then
    if (select count(*) from timetable_private.attachment_drafts where account_id=owner_id)>=50 then raise exception 'Attachment draft limit' using errcode='P4701'; end if;
    insert into timetable_private.attachment_drafts(account_id,snapshot,content_hash)
      values(owner_id,value||jsonb_build_object('attached_at',clock_timestamp()),digest) returning * into prepared;
  end if;
  return jsonb_build_object('id',prepared.draft_id,'snapshot',prepared.snapshot,'expires_at',prepared.expires_at);
end;
$$;

-- Public feature boundary for Q&A composition; no other account's draft can be read.
create function public.get_my_prepared_timetable_attachment(p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=auth_private.active_account_id(); prepared timetable_private.attachment_drafts;
begin
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  select * into prepared from timetable_private.attachment_drafts where draft_id=p_id and account_id=owner_id and expires_at>now() for share;
  if not found then raise exception 'Attachment not found or expired' using errcode='P0002'; end if;
  return jsonb_build_object('id',prepared.draft_id,'snapshot',prepared.snapshot,'expires_at',prepared.expires_at);
end;
$$;
create function timetable_private.clear_attachment_drafts_on_withdrawal() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.lifecycle='withdrawn' then delete from timetable_private.attachment_drafts where account_id=new.account_id; end if;
  return new;
end;
$$;
create trigger timetable_draft_withdrawal after update of lifecycle on auth_private.accounts for each row execute function timetable_private.clear_attachment_drafts_on_withdrawal();

create table qna_private.timetable_attachments (
  attachment_id uuid primary key default gen_random_uuid(),
  question_id uuid not null references qna_private.questions on delete cascade,
  position integer not null check(position between 1 and 3),
  snapshot jsonb not null,
  unique(question_id,position)
);
alter table qna_private.timetable_attachments enable row level security;
revoke all on qna_private.timetable_attachments from public,anon,authenticated,service_role;
create function qna_private.immutable_timetable_attachment() returns trigger language plpgsql set search_path='' as $$
begin
  -- Existing Q&A permits author deletion before the first answer. Only its parent cascade may remove these copies.
  if tg_op='DELETE' and not exists(select 1 from qna_private.questions where question_id=old.question_id) then return old; end if;
  raise exception 'Published timetable attachments are immutable' using errcode='42501';
end;
$$;
create trigger qna_timetable_attachment_immutable before update or delete on qna_private.timetable_attachments for each row execute function qna_private.immutable_timetable_attachment();

create function public.create_qna_question_with_timetables(p_title text,p_body text,p_category text,p_attachment_ids uuid[]) returns uuid
language plpgsql security definer set search_path='' as $$
declare question uuid; prepared jsonb; attachment uuid; ordinal integer:=0;
begin
  if p_attachment_ids is null or cardinality(p_attachment_ids) not between 1 and 3 or coalesce(array_ndims(p_attachment_ids),1)<>1
    or exists(select 1 from unnest(p_attachment_ids) id where id is null)
    or (select count(distinct id) from unnest(p_attachment_ids) id)<>cardinality(p_attachment_ids) then raise exception 'Invalid timetable attachments' using errcode='22023'; end if;
  -- The existing writer contract locks the active account and retains rate/archive behavior.
  question:=public.create_qna_question(p_title,p_body,p_category);
  foreach attachment in array p_attachment_ids loop
    prepared:=public.get_my_prepared_timetable_attachment(attachment); ordinal:=ordinal+1;
    insert into qna_private.timetable_attachments(question_id,position,snapshot) values(question,ordinal,prepared->'snapshot');
  end loop;
  return question;
end;
$$;
create function public.get_qna_timetables(p_question_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if p_question_id is null then raise exception 'Invalid question' using errcode='22023'; end if;
  if not exists(select 1 from qna_private.questions where question_id=p_question_id) then return null; end if;
  if not qna_private.question_visible(p_question_id) then return jsonb_build_object('hidden',true,'kind','question','question_id',p_question_id); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',attachment_id,'snapshot',snapshot) order by position),'[]'::jsonb) into result
    from qna_private.timetable_attachments where question_id=p_question_id;
  return result;
end;
$$;

revoke all on function timetable_private.clear_attachment_drafts_on_withdrawal(),qna_private.immutable_timetable_attachment() from public,anon,authenticated,service_role;
revoke all on function public.prepare_my_timetable_attachment(uuid,bigint,jsonb,jsonb),public.get_my_prepared_timetable_attachment(uuid),
  public.create_qna_question_with_timetables(text,text,text,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.prepare_my_timetable_attachment(uuid,bigint,jsonb,jsonb),public.get_my_prepared_timetable_attachment(uuid),
  public.create_qna_question_with_timetables(text,text,text,uuid[]) to authenticated;
revoke all on function public.get_qna_timetables(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_qna_timetables(uuid) to anon,authenticated;

commit;
