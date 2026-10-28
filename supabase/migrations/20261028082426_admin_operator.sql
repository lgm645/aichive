begin;

-- No LOGIN, passwords, app membership or real-account seeds. Provision a
-- separate operator login out of band, or execute as the migration owner.
create role aichive_admin_operator nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
grant usage on schema auth_private to aichive_admin_operator;

create table auth_private.admin_installation (
  singleton boolean primary key default true check (singleton),
  initialized boolean not null default false,
  project_ref text,
  primary_account_id uuid references auth_private.accounts on delete restrict,
  backup_account_id uuid references auth_private.accounts on delete restrict,
  version uuid not null default gen_random_uuid()
);
insert into auth_private.admin_installation(singleton) values(true);

-- Permanent random operation IDs prevent replay; identifying request hashes
-- are cleared with expiring audit. A purged receipt never permits re-execution.
create table auth_private.admin_operator_operations (
  operation_id uuid primary key,
  request_hash text,
  action text not null check(action in ('initialize','revoke','restore')),
  occurred_at timestamptz not null default clock_timestamp(),
  receipt jsonb
);
create table auth_private.admin_operator_events (
  event_id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references auth_private.admin_operator_operations,
  occurred_at timestamptz not null default clock_timestamp(),
  account_id uuid references auth_private.accounts on delete restrict,
  action text not null check(action in ('initialize','revoke','restore')),
  changed_count integer not null check(changed_count between 0 and 4),
  operator_role text not null
);
create index admin_operator_events_expiry on auth_private.admin_operator_events(occurred_at);
alter table auth_private.admin_installation enable row level security;
alter table auth_private.admin_operator_operations enable row level security;
alter table auth_private.admin_operator_events enable row level security;
revoke all on auth_private.admin_installation,auth_private.admin_operator_operations,auth_private.admin_operator_events
  from public,anon,authenticated,service_role,aichive_admin_operator;

create function auth_private.admin_operator_state(p_project text,p_primary uuid,p_backup uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if p_project is null or p_project='lghltubfcrtfiumgscpa'
    or p_project !~ '^([a-z0-9]{20}|local-[a-z0-9-]{1,40})$'
    or (p_primary is null and p_backup is null) or p_primary=p_backup then
    raise exception 'ADMIN_INVALID_TARGET' using errcode='22023';
  end if;
  select jsonb_build_object('project_ref',p_project,
    'installation',(select to_jsonb(i) from auth_private.admin_installation i where singleton),
    'accounts',(select jsonb_agg(jsonb_build_object(
      'account_id',ids.id,'exists',a.account_id is not null,'active',coalesce(a.lifecycle='active',false),
      'confirmed',coalesce(u.email_confirmed_at is not null,false),
      'profile',exists(select 1 from public.account_profiles p where p.account_id=ids.id),
      'restricted',coalesce(r.restricted,true),'restriction_version',r.sanction_version,
      'capabilities',coalesce((select jsonb_agg(jsonb_build_object('capability',c.capability,'grant_version',c.grant_version) order by c.capability)
        from auth_private.account_capabilities c where c.account_id=ids.id),'[]'::jsonb)) order by ids.position)
      from (values(p_primary,1),(p_backup,2)) ids(id,position)
      left join auth_private.accounts a on a.account_id=ids.id
      left join auth.users u on u.id=a.auth_user_id
      left join auth_private.operational_restrictions r on r.account_id=ids.id)) into result;
  return result;
end;
$$;

create function auth_private.preview_admin_operator(p_project text,p_primary uuid,p_backup uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare snapshot jsonb; issued timestamptz:=clock_timestamp();
begin
  snapshot:=auth_private.admin_operator_state(p_project,p_primary,p_backup);
  return jsonb_build_object('state',snapshot,'fingerprint',md5(snapshot::text),'previewed_at',issued,
    'expires_at',issued+interval '5 minutes');
end;
$$;

create function auth_private.apply_admin_operator(p_project text,p_primary uuid,p_backup uuid,
  p_action text,p_target uuid,p_operation uuid,p_fingerprint text,p_previewed_at timestamptz) returns jsonb
language plpgsql security definer set search_path='' as $$
declare installation auth_private.admin_installation; previous auth_private.admin_operator_operations;
  snapshot jsonb; item jsonb; target uuid; targets uuid[]; changed integer; result_receipt jsonb;
  request_hash text; counts jsonb:='[]'::jsonb;
  capabilities constant text[]:=array['verification_reviewer','notice_source_manager','qna_moderator','account_sanction_manager'];
begin
  if p_action is null or p_action not in ('initialize','revoke','restore') or p_operation is null
    or (p_action='initialize' and (p_target is not null or p_primary is null or p_backup is null))
    or (p_action<>'initialize' and (p_target is null or (p_target is distinct from p_primary and p_target is distinct from p_backup))) then
    raise exception 'ADMIN_INVALID_OPERATION' using errcode='22023';
  end if;
  -- This row serializes all operator mutations and retention, including two
  -- simultaneous initialization requests. Account locks also serialize lifecycle.
  select * into installation from auth_private.admin_installation where singleton for update;
  if not found then raise exception 'ADMIN_INSTALLATION_MISSING' using errcode='55000'; end if;
  perform auth_private.admin_operator_state(p_project,p_primary,p_backup);
  request_hash:=md5(jsonb_build_array(p_project,p_primary,p_backup,p_action,p_target)::text);
  select * into previous from auth_private.admin_operator_operations where operation_id=p_operation;
  if found then
    if previous.request_hash is null then raise exception 'ADMIN_RECEIPT_EXPIRED' using errcode='55000'; end if;
    if previous.request_hash<>request_hash then raise exception 'ADMIN_OPERATION_CONFLICT' using errcode='22023'; end if;
    return previous.receipt || jsonb_build_object('replayed',true);
  end if;
  if p_previewed_at is null or p_previewed_at>clock_timestamp() or p_previewed_at<clock_timestamp()-interval '5 minutes' then
    raise exception 'ADMIN_PREVIEW_EXPIRED' using errcode='22023';
  end if;
  if p_action='initialize' and installation.initialized then
    raise exception 'ADMIN_ALREADY_INITIALIZED' using errcode='55000';
  end if;
  if p_action<>'initialize' and (not installation.initialized or installation.project_ref is distinct from p_project
    or installation.primary_account_id is distinct from p_primary or installation.backup_account_id is distinct from p_backup) then
    raise exception 'ADMIN_ROSTER_MISMATCH' using errcode='42501';
  end if;
  perform 1 from auth_private.accounts where account_id in (p_primary,p_backup) order by account_id for update;
  perform 1 from auth_private.operational_restrictions where account_id in (p_primary,p_backup) order by account_id for update;
  perform 1 from auth.users where id in (select auth_user_id from auth_private.accounts where account_id in (p_primary,p_backup)) order by id for share;
  snapshot:=auth_private.admin_operator_state(p_project,p_primary,p_backup);
  if p_fingerprint is null or md5(snapshot::text)<>p_fingerprint then
    raise exception 'ADMIN_STATE_CHANGED' using errcode='40001';
  end if;
  targets:=case when p_action='initialize' then array[p_primary,p_backup] else array[p_target] end;
  for item in select value from jsonb_array_elements(snapshot->'accounts') loop
    if (item->>'account_id')::uuid=any(targets) and p_action<>'revoke' then
      if not (item->>'exists')::boolean or not (item->>'active')::boolean or not (item->>'confirmed')::boolean
        or not (item->>'profile')::boolean or (item->>'restricted')::boolean then
        raise exception 'ADMIN_ACCOUNT_INELIGIBLE' using errcode='42501';
      end if;
      if exists(select 1 from jsonb_array_elements(item->'capabilities') c where not (c->>'capability'=any(capabilities))) then
        raise exception 'ADMIN_UNEXPECTED_CAPABILITY' using errcode='42501';
      end if;
    end if;
  end loop;
  if p_action='initialize' then
    update auth_private.admin_installation set initialized=true,project_ref=p_project,
      primary_account_id=p_primary,backup_account_id=p_backup,version=gen_random_uuid() where singleton;
  end if;
  insert into auth_private.admin_operator_operations(operation_id,request_hash,action) values(p_operation,request_hash,p_action);
  foreach target in array targets loop
    if p_action='revoke' then
      delete from auth_private.account_capabilities where account_id=target and capability=any(capabilities);
    else
      insert into auth_private.account_capabilities(account_id,capability)
        select target,c from unnest(capabilities) c on conflict do nothing;
    end if;
    get diagnostics changed=row_count;
    insert into auth_private.admin_operator_events(operation_id,account_id,action,changed_count,operator_role)
      values(p_operation,target,p_action,changed,session_user);
    counts:=counts||jsonb_build_array(jsonb_build_object('slot',case when target=p_primary then 'primary' else 'backup' end,'changed_count',changed));
  end loop;
  update auth_private.admin_installation set version=gen_random_uuid() where singleton;
  result_receipt:=jsonb_build_object('operation_id',p_operation,'action',p_action,'results',counts,'replayed',false);
  update auth_private.admin_operator_operations set receipt=result_receipt where operation_id=p_operation;
  return result_receipt;
end;
$$;

create function auth_private.purge_admin_operator_audit() returns jsonb
language plpgsql security definer set search_path='' as $$
declare redacted integer; removed integer; roster_unlink boolean;
begin
  perform 1 from auth_private.admin_installation where singleton for update;
  -- Every pre-unlink request hash includes BOTH roster IDs, even a revoke
  -- targeting only the other slot. Inspect the roster before clearing it.
  select exists(select 1 from auth_private.admin_installation i join auth_private.accounts a
    on a.account_id in (i.primary_account_id,i.backup_account_id)
    where a.withdrawn_at<=clock_timestamp()-interval '90 days') into roster_unlink;
  -- Erase all links to withdrawn accounts by the earlier deadline. Hashes
  -- containing those IDs are personal data too, not permanent replay tokens.
  update auth_private.admin_operator_operations o set request_hash=null,receipt=null
    where o.occurred_at<clock_timestamp()-interval '180 days' or roster_unlink or exists(
      select 1 from auth_private.admin_operator_events e join auth_private.accounts a on a.account_id=e.account_id
      where e.operation_id=o.operation_id and a.withdrawn_at<=clock_timestamp()-interval '90 days');
  update auth_private.admin_operator_events e set account_id=null where exists(
    select 1 from auth_private.accounts a where a.account_id=e.account_id and a.withdrawn_at<=clock_timestamp()-interval '90 days');
  get diagnostics redacted=row_count;
  update auth_private.admin_installation i set primary_account_id=null where exists(
    select 1 from auth_private.accounts a where a.account_id=i.primary_account_id and a.withdrawn_at<=clock_timestamp()-interval '90 days');
  update auth_private.admin_installation i set backup_account_id=null where exists(
    select 1 from auth_private.accounts a where a.account_id=i.backup_account_id and a.withdrawn_at<=clock_timestamp()-interval '90 days');
  delete from auth_private.admin_operator_events where occurred_at<=clock_timestamp()-interval '180 days';
  get diagnostics removed=row_count;
  return jsonb_build_object('redacted',redacted,'removed',removed);
end;
$$;

create function auth_private.read_admin_operator_audit(p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if p_page is null or p_page<1 or p_page>10000 then raise exception 'ADMIN_INVALID_PAGE' using errcode='22023'; end if;
  return coalesce((select jsonb_agg(to_jsonb(e)) from (select e.event_id,e.operation_id,e.occurred_at,
      case when a.withdrawn_at<=clock_timestamp()-interval '90 days' then null else e.account_id end as account_id,
      e.action,e.changed_count,e.operator_role
    from auth_private.admin_operator_events e left join auth_private.accounts a on a.account_id=e.account_id
    where e.occurred_at>clock_timestamp()-interval '180 days'
    order by e.occurred_at desc,e.event_id limit 50 offset (p_page-1)*50) e),'[]'::jsonb);
end;
$$;

-- Roster accounts may inspect security history through their ordinary session,
-- but this grants no appointment, mutation, proof or generic user access.
create function public.my_admin_operator_audit(p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  actor:=auth_private.unrestricted_capability_id('verification_reviewer');
  if actor is null or not exists(select 1 from auth_private.admin_installation
      where initialized and actor in (primary_account_id,backup_account_id)) then
    raise exception 'ADMIN_AUDIT_DENIED' using errcode='42501';
  end if;
  return auth_private.read_admin_operator_audit(p_page);
end;
$$;

create function public.has_initial_admin_access() returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  actor:=auth_private.unrestricted_capability_id('verification_reviewer');
  return actor is not null and exists(select 1 from auth_private.admin_installation
    where initialized and actor in (primary_account_id,backup_account_id));
end;
$$;

revoke all on function auth_private.admin_operator_state(text,uuid,uuid),auth_private.preview_admin_operator(text,uuid,uuid),
  auth_private.apply_admin_operator(text,uuid,uuid,text,uuid,uuid,text,timestamptz),auth_private.purge_admin_operator_audit(),
  auth_private.read_admin_operator_audit(integer) from public,anon,authenticated,service_role;
grant execute on function auth_private.preview_admin_operator(text,uuid,uuid),
  auth_private.apply_admin_operator(text,uuid,uuid,text,uuid,uuid,text,timestamptz),auth_private.purge_admin_operator_audit(),
  auth_private.read_admin_operator_audit(integer) to aichive_admin_operator;
revoke all on function public.my_admin_operator_audit(integer) from public,anon,service_role;
grant execute on function public.my_admin_operator_audit(integer) to authenticated;
revoke all on function public.has_initial_admin_access() from public,anon,service_role;
grant execute on function public.has_initial_admin_access() to authenticated;

commit;
