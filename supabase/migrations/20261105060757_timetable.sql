begin;

create schema timetable_private;
revoke all on schema timetable_private from public, anon, authenticated, service_role;

create table timetable_private.timetables (
  account_id uuid not null references auth_private.accounts on delete cascade,
  year integer not null check (year between 2000 and 2100),
  term text not null check (term in ('1', 'summer', 'summer-bridge', '2', 'winter', 'winter-bridge')),
  codes text[] not null check (cardinality(codes) <= 40),
  version bigint not null default 1 check (version > 0),
  primary key (account_id, year, term)
);
alter table timetable_private.timetables enable row level security;
create policy timetable_owner on timetable_private.timetables to authenticated
using (account_id = auth_private.active_account_id())
with check (account_id = auth_private.active_account_id());

create function public.get_my_timetable(p_year integer, p_term text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare owner_id uuid := auth_private.active_account_id(); result jsonb;
begin
  if owner_id is null then raise exception 'Active account required' using errcode = '42501'; end if;
  if p_year is null or p_year not between 2000 and 2100 or p_term is null
    or p_term not in ('1', 'summer', 'summer-bridge', '2', 'winter', 'winter-bridge') then
    raise exception 'Invalid semester' using errcode = '22023';
  end if;
  select jsonb_build_object('codes', codes, 'version', version) into result
  from timetable_private.timetables where account_id = owner_id and year = p_year and term = p_term;
  return coalesce(result, '{"codes":[],"version":0}'::jsonb);
end;
$$;

create function public.save_my_timetable(p_year integer, p_term text, p_codes text[], p_expected_version bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; current_row timetable_private.timetables; canonical_codes text[];
begin
  -- The same account lock serializes save, withdrawal and concurrent first inserts.
  select account_id into owner_id from auth_private.accounts
  where auth_user_id = auth.uid() and lifecycle = 'active' for update;
  if owner_id is null then raise exception 'Active account required' using errcode = '42501'; end if;
  if p_year is null or p_year not between 2000 and 2100 or p_term is null
    or p_term not in ('1', 'summer', 'summer-bridge', '2', 'winter', 'winter-bridge')
    or p_expected_version is null or p_expected_version < 0 or p_codes is null
    or cardinality(p_codes) > 40 or coalesce(array_ndims(p_codes), 1) <> 1
    or exists (select 1 from unnest(p_codes) code where code is null or code !~ '^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$')
    or (select count(distinct code) from unnest(p_codes) code) <> cardinality(p_codes) then
    raise exception 'Invalid timetable' using errcode = '22023';
  end if;
  select coalesce(array_agg(code order by code), '{}'::text[]) into canonical_codes from unnest(p_codes) code;
  select * into current_row from timetable_private.timetables
  where account_id = owner_id and year = p_year and term = p_term for update;
  if found then
    if current_row.codes = canonical_codes then
      return jsonb_build_object('codes', current_row.codes, 'version', current_row.version);
    end if;
    if current_row.version <> p_expected_version then raise exception 'Timetable changed' using errcode = '40001'; end if;
    update timetable_private.timetables set codes = canonical_codes, version = version + 1
    where account_id = owner_id and year = p_year and term = p_term;
  else
    if p_expected_version <> 0 then raise exception 'Timetable changed' using errcode = '40001'; end if;
    insert into timetable_private.timetables(account_id, year, term, codes) values (owner_id, p_year, p_term, canonical_codes);
  end if;
  return public.get_my_timetable(p_year, p_term);
end;
$$;

create function timetable_private.on_withdrawal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.lifecycle = 'withdrawn' then delete from timetable_private.timetables where account_id = new.account_id; end if;
  return new;
end;
$$;
create trigger timetable_withdrawal after update of lifecycle on auth_private.accounts
for each row execute function timetable_private.on_withdrawal();

revoke all on all functions in schema timetable_private from public, anon, authenticated, service_role;
revoke all on function public.get_my_timetable(integer, text), public.save_my_timetable(integer, text, text[], bigint) from public, anon, authenticated, service_role;
grant execute on function public.get_my_timetable(integer, text), public.save_my_timetable(integer, text, text[], bigint) to authenticated;

commit;
