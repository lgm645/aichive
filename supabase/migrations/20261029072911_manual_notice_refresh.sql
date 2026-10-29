-- #81: shared admission for manual and scheduled collection. No user data.
begin;

alter table notice_private.collection_health add column lease_until timestamptz;

do $$ begin
  if not exists(select 1 from pg_roles where rolname='aichive_notice_manual') then
    create role aichive_notice_manual nologin inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls connection limit 12;
  end if;
end $$;
-- Separate login/password at provisioning; only existing notice-only authority.
grant aichive_notice_collect_haksa to aichive_notice_manual;

create table notice_private.collection_hosts (
  host text primary key,
  interval_ms integer not null check(interval_ms between 2000 and 10000),
  next_request_at timestamptz not null default '-infinity',
  retry_after_until timestamptz not null default '-infinity'
);
insert into notice_private.collection_hosts(host,interval_ms) values
 ('cse.knu.ac.kr',10000),('home.knu.ac.kr',5000),('www.knu.ac.kr',2000),
 ('see.knu.ac.kr',2000),('www.kosaf.go.kr',2000),('kudos.knu.ac.kr',2000),('startup.knu.ac.kr',2000);
alter table notice_private.collection_hosts enable row level security;
revoke all on notice_private.collection_hosts from public,anon,authenticated,service_role;
grant select on notice_private.collection_hosts to aichive_notice_collect_haksa;
grant update(next_request_at,retry_after_until) on notice_private.collection_hosts to aichive_notice_collect_haksa;
create policy collection_hosts_collector on notice_private.collection_hosts
 for all to aichive_notice_collect_haksa using(true) with check(true);

create function notice_private.collection_source_host(p_source_id text) returns text
language sql immutable security invoker set search_path='' as $$
 select case p_source_id
  when 'cse' then 'cse.knu.ac.kr' when 'startup' then 'startup.knu.ac.kr'
  when 'knu-main' then 'www.knu.ac.kr' when 'knu-haksa' then 'www.knu.ac.kr'
  when 'see' then 'see.knu.ac.kr' when 'library' then 'kudos.knu.ac.kr'
  when 'kosaf' then 'www.kosaf.go.kr'
  when 'aic' then 'home.knu.ac.kr' when 'seeai' then 'home.knu.ac.kr'
  when 'volunteer' then 'home.knu.ac.kr' when 'knussw' then 'home.knu.ac.kr'
  else null end;
$$;
revoke all on function notice_private.collection_source_host(text) from public,anon,authenticated,service_role;
grant execute on function notice_private.collection_source_host(text) to aichive_notice_collect_haksa;

create or replace function notice_private.begin_collection_attempt(p_source_id text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_token uuid:=gen_random_uuid(); v_now timestamptz:=clock_timestamp(); v_result uuid;
begin
 if notice_private.collection_source_host(p_source_id) is null or not exists(
  select 1 from public.notice_sources s join notice_private.collectors c using(source_id)
  where s.source_id=p_source_id and s.state='active'
 ) then raise exception 'SOURCE_NOT_COLLECTIBLE' using errcode='42501'; end if;
 insert into notice_private.collection_health as h
  (source_id,attempt_token,last_attempt_at,last_finished_at,status,failure_code,lease_until)
 values(p_source_id,v_token,v_now,null,'running',null,v_now+interval '4 minutes')
 on conflict(source_id) do update set attempt_token=excluded.attempt_token,
  last_attempt_at=excluded.last_attempt_at,last_finished_at=null,status='running',failure_code=null,lease_until=excluded.lease_until
 where h.last_attempt_at<=v_now-interval '5 seconds'
  and (h.status<>'running' or coalesce(h.lease_until,h.last_attempt_at+interval '15 minutes')<=v_now)
 returning attempt_token into v_result;
 return v_result; -- NULL = another live attempt or shared five-second cooldown.
end $$;

create or replace function notice_private.finish_collection_attempt(p_source_id text,p_token uuid,p_error text default null) returns void
language plpgsql security invoker set search_path='' as $$
declare v_now timestamptz:=clock_timestamp();
begin
 if p_error is not null and p_error not in ('SOURCE_FETCH_FAILED','SOURCE_EMPTY','NOTICE_WRITE_FAILED','COLLECTION_HEALTH_FAILED') then
  raise exception 'INVALID_COLLECTION_RESULT' using errcode='22023'; end if;
 update notice_private.collection_health set last_finished_at=v_now,
  status=case when p_error is null then 'success' else 'failed' end,
  last_success_at=case when p_error is null then v_now else last_success_at end,
  failure_code=p_error,lease_until=null
 where source_id=p_source_id and attempt_token=p_token and status='running'
  and coalesce(lease_until,last_attempt_at+interval '15 minutes')>v_now;
 if not found then raise exception 'STALE_COLLECTION_ATTEMPT' using errcode='40001'; end if;
end $$;

create function notice_private.reserve_collection_request(p_source_id text,p_token uuid) returns timestamptz
language plpgsql security invoker set search_path='' as $$
declare v_now timestamptz:=clock_timestamp(); v_slot timestamptz;
begin
 perform 1 from notice_private.collection_health where source_id=p_source_id
  and attempt_token=p_token and status='running' and lease_until>v_now for update;
 if not found then raise exception 'STALE_COLLECTION_ATTEMPT' using errcode='40001'; end if;
 update notice_private.collection_hosts set
  next_request_at=greatest(next_request_at,retry_after_until,v_now)+interval_ms*interval '1 millisecond'
 where host=notice_private.collection_source_host(p_source_id) and next_request_at<v_now+interval '3 minutes'
 returning next_request_at-interval_ms*interval '1 millisecond' into v_slot;
 if v_slot is null then raise exception 'COLLECTION_HOST_BUSY' using errcode='55000'; end if;
 return v_slot;
end $$;

create function notice_private.postpone_collection_host(p_source_id text,p_token uuid,p_seconds double precision) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if p_seconds is null or p_seconds<0 or p_seconds='NaN'::double precision then
  raise exception 'INVALID_RETRY_AFTER' using errcode='22023'; end if;
 perform 1 from notice_private.collection_health where source_id=p_source_id
  and attempt_token=p_token and status='running' and lease_until>clock_timestamp() for update;
 if not found then raise exception 'STALE_COLLECTION_ATTEMPT' using errcode='40001'; end if;
 update notice_private.collection_hosts set next_request_at=greatest(next_request_at,
  case when p_seconds>31536000 then 'infinity'::timestamptz
   else clock_timestamp()+p_seconds*interval '1 second' end),
  retry_after_until=greatest(retry_after_until,case when p_seconds>31536000 then 'infinity'::timestamptz
   else clock_timestamp()+p_seconds*interval '1 second' end)
 where host=notice_private.collection_source_host(p_source_id);
end $$;

-- Already reserved requests must also observe a later sibling's Retry-After.
create function notice_private.collection_request_not_before(p_source_id text,p_token uuid) returns timestamptz
language plpgsql security invoker set search_path='' as $$
declare v_slot timestamptz;
begin
 select case when host.retry_after_until>clock_timestamp() then host.retry_after_until else null end
 into v_slot from notice_private.collection_hosts host join notice_private.collection_health health
  on host.host=notice_private.collection_source_host(health.source_id)
 where health.source_id=p_source_id and health.attempt_token=p_token
  and health.status='running' and health.lease_until>clock_timestamp();
 if not found then raise exception 'STALE_COLLECTION_ATTEMPT' using errcode='40001'; end if;
 return v_slot;
end $$;
revoke all on function notice_private.collection_request_not_before(text,uuid) from public,anon,authenticated,service_role;
grant execute on function notice_private.collection_request_not_before(text,uuid) to aichive_notice_collect_haksa;
revoke all on function notice_private.reserve_collection_request(text,uuid),
 notice_private.postpone_collection_host(text,uuid,double precision) from public,anon,authenticated,service_role;
grant execute on function notice_private.reserve_collection_request(text,uuid),
 notice_private.postpone_collection_host(text,uuid,double precision) to aichive_notice_collect_haksa;

-- Fixed compiled-source scope, derived from the current account, in one bounded read.
create function public.get_manual_notice_sources(p_scope text,p_source_id text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_owner uuid:=notice_private.require_account();
begin
 if p_scope is null or p_scope not in ('all','mine','source')
  or (p_scope='source' and p_source_id is null)
  or (p_source_id is not null and (length(p_source_id)=0 or length(p_source_id)>128)) then
  raise exception 'INVALID_COLLECTION_SCOPE' using errcode='22023'; end if;
 return coalesce((select jsonb_agg(source_id order by source_id) from (
  select s.source_id from public.notice_sources s join notice_private.collectors c using(source_id)
  where s.state='active' and notice_private.collection_source_host(s.source_id) is not null
   and (p_source_id is null or s.source_id=p_source_id)
   and (p_scope<>'mine' or exists(select 1 from notice_private.subscriptions sub where sub.source_id=s.source_id and sub.account_id=v_owner))
  order by s.source_id limit 11
 ) eligible),'[]'::jsonb);
end $$;
revoke all on function public.get_manual_notice_sources(text,text) from public,anon,authenticated,service_role;
grant execute on function public.get_manual_notice_sources(text,text) to authenticated;
commit;
