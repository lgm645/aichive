-- Issue #65: operational metadata only. No historical success is inferred.
begin;

create table notice_private.collection_health (
  source_id text primary key references public.notice_sources(source_id),
  attempt_token uuid not null,
  last_attempt_at timestamptz not null,
  last_finished_at timestamptz,
  last_success_at timestamptz,
  status text not null check (status in ('running','success','failed')),
  failure_code text check (failure_code in ('SOURCE_FETCH_FAILED','SOURCE_EMPTY','NOTICE_WRITE_FAILED','COLLECTION_HEALTH_FAILED')),
  check ((status='running' and last_finished_at is null and failure_code is null)
    or (status='success' and last_finished_at is not null and last_success_at=last_finished_at and failure_code is null)
    or (status='failed' and last_finished_at is not null and failure_code is not null))
);
alter table notice_private.collection_health enable row level security;
revoke all on notice_private.collection_health from public, anon, authenticated, service_role;
grant select, insert, update on notice_private.collection_health to aichive_notice_collect_haksa;
create policy collection_health_writer on notice_private.collection_health
  for all to aichive_notice_collect_haksa
  using (source_id in ('aic','cse','knu-haksa','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer'))
  with check (source_id in ('aic','cse','knu-haksa','knu-main','knussw','kosaf','library','see','seeai','startup','volunteer'));

create function notice_private.begin_collection_attempt(p_source_id text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare v_token uuid := gen_random_uuid();
begin
  if not exists (select 1 from public.notice_sources s join notice_private.collectors c using(source_id)
      where s.source_id=p_source_id and s.state='active') then
    raise exception 'SOURCE_NOT_COLLECTIBLE' using errcode='42501';
  end if;
  insert into notice_private.collection_health(source_id,attempt_token,last_attempt_at,status)
    values(p_source_id,v_token,clock_timestamp(),'running')
    on conflict(source_id) do update set attempt_token=excluded.attempt_token,
      last_attempt_at=excluded.last_attempt_at,last_finished_at=null,status='running',failure_code=null;
  return v_token;
end $$;

create function notice_private.finish_collection_attempt(p_source_id text,p_token uuid,p_error text default null) returns void
language plpgsql security invoker set search_path='' as $$
declare v_now timestamptz := clock_timestamp();
begin
  if p_error is not null and p_error not in ('SOURCE_FETCH_FAILED','SOURCE_EMPTY','NOTICE_WRITE_FAILED','COLLECTION_HEALTH_FAILED') then
    raise exception 'INVALID_COLLECTION_RESULT' using errcode='22023';
  end if;
  update notice_private.collection_health set last_finished_at=v_now,
    status=case when p_error is null then 'success' else 'failed' end,
    last_success_at=case when p_error is null then v_now else last_success_at end,
    failure_code=p_error
    where source_id=p_source_id and attempt_token=p_token and status='running';
  if not found then raise exception 'STALE_COLLECTION_ATTEMPT' using errcode='40001'; end if;
end $$;
revoke all on function notice_private.begin_collection_attempt(text),
  notice_private.finish_collection_attempt(text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function notice_private.begin_collection_attempt(text),
  notice_private.finish_collection_attempt(text,uuid,text) to aichive_notice_collect_haksa;

-- Match existing bounded public metadata RPCs. Tokens/errors stay private.
create function public.get_notice_collection_health(p_source_ids text[]) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if p_source_ids is null or cardinality(p_source_ids)>50 or exists(
    select 1 from unnest(p_source_ids) id where id is null or length(id)>128 or length(id)=0
  ) then raise exception 'INVALID_SOURCE_IDS' using errcode='22023'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'source_id',s.source_id,'status',coalesce(h.status,'unknown'),
    'last_attempt_at',h.last_attempt_at,'last_finished_at',h.last_finished_at,'last_success_at',h.last_success_at
  ) order by s.source_id) from public.notice_sources s
    left join notice_private.collection_health h using(source_id)
    where s.source_id=any(p_source_ids)), '[]'::jsonb);
end $$;
revoke all on function public.get_notice_collection_health(text[]) from public;
grant execute on function public.get_notice_collection_health(text[]) to anon,authenticated;
commit;
