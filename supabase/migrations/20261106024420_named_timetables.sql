begin;

alter table timetable_private.timetables
  add column timetable_id uuid not null default gen_random_uuid(),
  add column name text not null default '기본 시간표',
  add column created_at timestamptz not null default now(),
  add column updated_at timestamptz not null default now();
alter table timetable_private.timetables drop constraint timetables_pkey;
alter table timetable_private.timetables add primary key (timetable_id);
alter table timetable_private.timetables add constraint timetable_name_unique unique(account_id,year,term,name);
alter table timetable_private.timetables add constraint timetable_name_length check(char_length(name) between 1 and 40);

create function timetable_private.named_json(t timetable_private.timetables) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('id',t.timetable_id,'name',t.name,'year',t.year,'term',t.term,
    'codes',t.codes,'version',t.version,'updated_at',t.updated_at);
$$;

create function public.list_my_timetables(p_year integer,p_term text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare owner_id uuid:=auth_private.active_account_id(); result jsonb;
begin
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  if p_year is null or p_year not between 2000 and 2100 or p_term is null or p_term not in ('1','summer','summer-bridge','2','winter','winter-bridge') then
    raise exception 'Invalid semester' using errcode='22023'; end if;
  select coalesce(jsonb_agg(timetable_private.named_json(t) order by t.created_at,t.timetable_id),'[]'::jsonb) into result
    from timetable_private.timetables t where account_id=owner_id and year=p_year and term=p_term;
  return result;
end;
$$;

create function public.get_my_named_timetable(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare owner_id uuid:=auth_private.active_account_id(); result jsonb;
begin
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  select timetable_private.named_json(t) into result from timetable_private.timetables t where timetable_id=p_id and account_id=owner_id;
  if result is null then raise exception 'Timetable not found' using errcode='P0002'; end if;
  return result;
end;
$$;

create function public.save_my_named_timetable(p_id uuid,p_year integer,p_term text,p_name text,p_codes text[],p_expected_version bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; current_row timetable_private.timetables; canonical_codes text[]; clean_name text; saved_id uuid;
begin
  select account_id into owner_id from auth_private.accounts where auth_user_id=auth.uid() and lifecycle='active' for update;
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  clean_name:=btrim(regexp_replace(p_name,'\s+',' ','g'));
  if p_year is null or p_year not between 2000 and 2100 or p_term is null or p_term not in ('1','summer','summer-bridge','2','winter','winter-bridge')
    or p_name is null or char_length(p_name)>200 or char_length(clean_name) not between 1 and 40 or clean_name ~ '[[:cntrl:]]'
    or p_expected_version is null or p_expected_version<0 or p_codes is null or cardinality(p_codes)>40
    or coalesce(array_ndims(p_codes),1)<>1
    or exists(select 1 from unnest(p_codes) code where code is null or code !~ '^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$')
    or (select count(distinct code) from unnest(p_codes) code)<>cardinality(p_codes) then
    raise exception 'Invalid timetable' using errcode='22023'; end if;
  select coalesce(array_agg(code order by code),'{}'::text[]) into canonical_codes from unnest(p_codes) code;
  if p_id is null then
    if p_expected_version<>0 then raise exception 'Timetable changed' using errcode='40001'; end if;
    if (select count(*) from timetable_private.timetables where account_id=owner_id and year=p_year and term=p_term)>=20 then
      raise exception 'Timetable limit reached' using errcode='P4701'; end if;
    insert into timetable_private.timetables(account_id,year,term,name,codes)
      values(owner_id,p_year,p_term,clean_name,canonical_codes) returning timetable_id into saved_id;
  else
    select * into current_row from timetable_private.timetables where timetable_id=p_id and account_id=owner_id for update;
    if not found then raise exception 'Timetable not found' using errcode='P0002'; end if;
    if current_row.year<>p_year or current_row.term<>p_term then raise exception 'Timetable semester is fixed' using errcode='22023'; end if;
    if current_row.name=clean_name and current_row.codes=canonical_codes then return timetable_private.named_json(current_row); end if;
    if current_row.version<>p_expected_version then raise exception 'Timetable changed' using errcode='40001'; end if;
    update timetable_private.timetables set name=clean_name,codes=canonical_codes,version=version+1,updated_at=clock_timestamp()
      where timetable_id=p_id;
    saved_id:=p_id;
  end if;
  return public.get_my_named_timetable(saved_id);
end;
$$;

create function public.delete_my_named_timetable(p_id uuid,p_expected_version bigint) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; current_version bigint;
begin
  select account_id into owner_id from auth_private.accounts where auth_user_id=auth.uid() and lifecycle='active' for update;
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  select version into current_version from timetable_private.timetables where timetable_id=p_id and account_id=owner_id for update;
  if not found then raise exception 'Timetable not found' using errcode='P0002'; end if;
  if p_expected_version is null or current_version<>p_expected_version then raise exception 'Timetable changed' using errcode='40001'; end if;
  delete from timetable_private.timetables where timetable_id=p_id;
  return true;
end;
$$;

-- Keep the original single-schedule contracts for previously deployed clients.
create or replace function public.get_my_timetable(p_year integer,p_term text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare saved_list jsonb; chosen jsonb;
begin
  saved_list:=public.list_my_timetables(p_year,p_term); chosen:=saved_list->0;
  return case when chosen is null then '{"codes":[],"version":0}'::jsonb else jsonb_build_object('codes',chosen->'codes','version',chosen->'version') end;
end;
$$;
create or replace function public.save_my_timetable(p_year integer,p_term text,p_codes text[],p_expected_version bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; chosen jsonb; saved jsonb;
begin
  select account_id into owner_id from auth_private.accounts where auth_user_id=auth.uid() and lifecycle='active' for update;
  if owner_id is null then raise exception 'Active account required' using errcode='42501'; end if;
  chosen:=public.list_my_timetables(p_year,p_term)->0;
  saved:=public.save_my_named_timetable((chosen->>'id')::uuid,p_year,p_term,coalesce(chosen->>'name','기본 시간표'),p_codes,p_expected_version);
  return jsonb_build_object('codes',saved->'codes','version',saved->'version');
end;
$$;

revoke all on function timetable_private.named_json(timetable_private.timetables) from public,anon,authenticated,service_role;
revoke all on function public.list_my_timetables(integer,text),public.get_my_named_timetable(uuid),
  public.save_my_named_timetable(uuid,integer,text,text,text[],bigint),public.delete_my_named_timetable(uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function public.list_my_timetables(integer,text),public.get_my_named_timetable(uuid),
  public.save_my_named_timetable(uuid,integer,text,text,text[],bigint),public.delete_my_named_timetable(uuid,bigint) to authenticated;

commit;
