begin;

create table auth_private.account_sanction_actions (
  action_id uuid primary key default gen_random_uuid(),
  subject_account_id uuid not null references auth_private.accounts on delete restrict,
  actor_account_id uuid references auth_private.accounts on delete restrict,
  grant_version uuid,
  actor_restriction_version uuid,
  operation text not null check(operation in ('legacy_observation','warn','retract','restrict','release')),
  reference_id uuid,
  referral_id uuid,
  referral_version uuid,
  reverses_action_id uuid references auth_private.account_sanction_actions on delete restrict,
  previous_version uuid,
  version uuid not null,
  previous_restricted boolean not null,
  restricted boolean not null,
  safe_reason text,
  internal_reason text,
  occurred_at timestamptz,
  recorded_at timestamptz not null default clock_timestamp(),
  unique(subject_account_id,version),
  unique(subject_account_id,previous_version),
  unique(reverses_action_id),
  check((operation='legacy_observation')=(actor_account_id is null and occurred_at is null)),
  check(operation='legacy_observation' or (actor_account_id is not null and grant_version is not null and actor_restriction_version is not null and occurred_at is not null
    and reference_id is not null and previous_version is not null and char_length(safe_reason) between 1 and 500 and char_length(internal_reason) between 1 and 2000)),
  check((operation in ('retract','release'))=(reverses_action_id is not null)),
  check(operation not in ('warn','retract') or restricted=previous_restricted),
  check(operation<>'restrict' or (not previous_restricted and restricted)),
  check(operation<>'release' or (previous_restricted and not restricted))
);
create index account_sanction_owner_history on auth_private.account_sanction_actions(subject_account_id,recorded_at desc,action_id);
create table auth_private.account_sanction_state (
  account_id uuid primary key references auth_private.accounts on delete restrict,
  version uuid not null,
  active_restriction_id uuid references auth_private.account_sanction_actions on delete restrict
);
create table auth_private.account_sanction_appeals (
  appeal_id uuid primary key default gen_random_uuid(),
  action_id uuid not null unique references auth_private.account_sanction_actions on delete restrict,
  subject_account_id uuid not null references auth_private.accounts on delete restrict,
  explanation text not null check(char_length(explanation) between 1 and 2000),
  submitted_at timestamptz not null default clock_timestamp()
);
create table auth_private.account_sanction_appeal_state (
  appeal_id uuid primary key references auth_private.account_sanction_appeals on delete restrict,
  version uuid not null default gen_random_uuid(),
  status text not null default 'pending' check(status in ('pending','reviewing','closed')),
  safe_reason text,
  updated_at timestamptz not null default clock_timestamp()
);
create table auth_private.account_sanction_appeal_events (
  event_id uuid primary key default gen_random_uuid(),
  appeal_id uuid not null references auth_private.account_sanction_appeals on delete restrict,
  actor_account_id uuid not null references auth_private.accounts on delete restrict,
  grant_version uuid not null,
  actor_restriction_version uuid not null,
  operation text not null check(operation in ('review','close')),
  previous_version uuid not null,
  version uuid not null,
  previous_status text not null,
  status text not null,
  safe_reason text not null check(char_length(safe_reason) between 1 and 500),
  internal_reason text not null check(char_length(internal_reason) between 1 and 2000),
  occurred_at timestamptz not null default clock_timestamp(),
  unique(appeal_id,previous_version), unique(appeal_id,version)
);

-- Observe existing flags without fabricating their original actor/time/reason or
-- imposing a new restriction. Legacy privileged accounts receive no new power.
insert into auth_private.account_sanction_actions(subject_account_id,operation,version,previous_restricted,restricted)
  select account_id,'legacy_observation',sanction_version,true,true from auth_private.operational_restrictions where restricted;
insert into auth_private.account_sanction_state(account_id,version,active_restriction_id)
  select r.account_id,r.sanction_version,a.action_id from auth_private.operational_restrictions r
  left join auth_private.account_sanction_actions a on a.subject_account_id=r.account_id and a.operation='legacy_observation';

create function auth_private.immutable_account_sanction_history() returns trigger
language plpgsql set search_path='' as $$
begin raise exception 'Immutable account sanction history' using errcode='42501'; end;
$$;
create trigger account_sanction_actions_immutable before update or delete on auth_private.account_sanction_actions
  for each row execute function auth_private.immutable_account_sanction_history();
create trigger account_sanction_appeals_immutable before update or delete on auth_private.account_sanction_appeals
  for each row execute function auth_private.immutable_account_sanction_history();
create trigger account_sanction_appeal_events_immutable before update or delete on auth_private.account_sanction_appeal_events
  for each row execute function auth_private.immutable_account_sanction_history();

-- Capability changes invalidate saved subject forms even after grant/revoke ABA.
-- No capability is granted/revoked here and the Boolean never changes. Existing
-- sanction provenance remains valid because this only changes authorization.
create function auth_private.sanction_capability_transition() returns trigger
language plpgsql security definer set search_path='' as $$
declare ids uuid[]; target uuid; token uuid; previous uuid;
begin
  ids:=case when tg_op='INSERT' then array[new.account_id] when tg_op='DELETE' then array[old.account_id] else array[old.account_id,new.account_id] end;
  for target in select distinct x from unnest(ids) x order by x loop
    select sanction_version into previous from auth_private.operational_restrictions where account_id=target for update;
    update auth_private.operational_restrictions set restricted=restricted where account_id=target returning sanction_version into token;
    if found then update auth_private.account_sanction_state set version=token where account_id=target and version=previous; end if;
  end loop;
  return null;
end;
$$;
create trigger account_sanction_capability_transition after insert or update or delete on auth_private.account_capabilities
  for each row execute function auth_private.sanction_capability_transition();
revoke all on function auth_private.sanction_capability_transition() from public,anon,authenticated,service_role;

create function auth_private.sanction_text(p_value text,p_max integer) returns text
language plpgsql immutable set search_path='' as $$
declare value text:=normalize(btrim(replace(p_value,E'\r\n',E'\n')),NFC);
begin
  if value is null or char_length(value) not between 1 and p_max
    or translate(value,E'\n\t','') ~ '[[:cntrl:]]' or value ~ '[\u202a-\u202e\u2066-\u2069]' then
    raise exception 'Invalid sanction input' using errcode='22023'; end if;
  return value;
end;
$$;

-- Q&A owns target resolution. This private adapter returns no allegation,
-- reporter identity, count, hidden snapshot, private note or verification data.
create function qna_private.account_sanction_referral(p_referral_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c qna_private.report_cases; context jsonb;
begin
  select * into c from qna_private.report_cases where case_id=p_referral_id and target_kind='user' for share;
  if not found or c.target_id<>c.target_account_id then raise exception 'Sanction context unavailable' using errcode='P0002'; end if;
  select x.dto into context from (
    select s.submission_id,s.submitted_at,jsonb_build_object('kind','question','id',q.question_id,'question_id',q.question_id,'nickname',q.author_nickname) dto
    from qna_private.report_submissions s join qna_private.questions q on s.context_kind='question' and q.question_id=s.context_id
    where s.case_id=c.case_id and q.author_account_id=c.target_account_id and qna_private.question_visible(q.question_id)
    union all
    select s.submission_id,s.submitted_at,jsonb_build_object('kind','answer','id',a.answer_id,'question_id',a.question_id,'nickname',a.author_nickname)
    from qna_private.report_submissions s join qna_private.answers a on s.context_kind='answer' and a.answer_id=s.context_id
    where s.case_id=c.case_id and a.author_account_id=c.target_account_id and qna_private.answer_visible(a.answer_id)
  ) x order by x.submitted_at,x.submission_id limit 1;
  return jsonb_build_object('referral_id',c.case_id,'referral_version',c.version,'status',c.status,
    'subject_account_id',c.target_account_id,'context',context);
end;
$$;

create function qna_private.account_sanction_subject(p_referral_id uuid) returns uuid
language sql stable security definer set search_path='' as $$
  select target_account_id from qna_private.report_cases where case_id=p_referral_id and target_kind='user' and target_id=target_account_id;
$$;
create function qna_private.account_sanction_referrals(p_page integer) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('referral_id',x.case_id) order by x.updated_at desc,x.case_id),'[]'::jsonb)
    from (select * from (select distinct on (target_account_id) case_id,updated_at,target_account_id from qna_private.report_cases
      where target_kind='user' and status='escalated' order by target_account_id,updated_at desc,case_id) d
      order by updated_at desc,case_id limit 20 offset (p_page-1)*20) x;
$$;
revoke all on function qna_private.account_sanction_subject(uuid),qna_private.account_sanction_referrals(integer) from public,anon,authenticated,service_role;

create function auth_private.sanction_owner_id() returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  select a.account_id into actor from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.auth_user_id=auth.uid() and a.lifecycle='active' and u.email_confirmed_at is not null for update of a;
  if actor is null then raise exception 'Active sanction owner required' using errcode='42501'; end if;
  return actor;
end;
$$;
create function auth_private.require_sanction_manager() returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.unrestricted_capability_id('account_sanction_manager');
begin
  if actor is null then raise exception 'Account sanction manager required' using errcode='42501'; end if;
  return actor;
end;
$$;

-- Mutations deliberately do not take the read-helper's SHARE lock before
-- upgrading: two identical concurrent requests must not deadlock on upgrade.
create function auth_private.lock_account_sanction(p_subject uuid,p_grant_version uuid,p_actor_restriction_version uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.active_account_id();
begin
  if actor is null or p_subject is null or actor=p_subject or p_grant_version is null or p_actor_restriction_version is null then
    raise exception 'Account sanction action denied' using errcode='42501'; end if;
  perform account_id from auth_private.accounts where account_id in (actor,p_subject) order by account_id for update;
  if auth_private.active_account_id() is distinct from actor
    or not exists(select 1 from auth_private.accounts where account_id=p_subject and lifecycle='active') then
    raise exception 'Account sanction action denied' using errcode='42501'; end if;
  perform 1 from auth_private.operational_restrictions where account_id=actor and restricted=false and sanction_version=p_actor_restriction_version for share;
  if not found then raise exception 'Account sanction action denied' using errcode='42501'; end if;
  perform 1 from auth_private.account_capabilities where account_id=actor and capability='account_sanction_manager' and grant_version=p_grant_version for share;
  if not found or exists(select 1 from auth_private.account_capabilities where account_id=p_subject) then
    raise exception 'Account sanction action denied' using errcode='42501'; end if;
  return actor;
end;
$$;

create function auth_private.sanction_appeal_receipt(p_appeal_id uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('appeal_id',r.appeal_id,'submitted_at',r.submitted_at,'status',s.status,'safe_reason',s.safe_reason)
    from auth_private.account_sanction_appeals r join auth_private.account_sanction_appeal_state s using(appeal_id) where r.appeal_id=p_appeal_id;
$$;
create function auth_private.sanction_action_dto(a auth_private.account_sanction_actions,p_manager boolean default false) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('action_id',a.action_id,'operation',a.operation,'safe_reason',a.safe_reason,'occurred_at',a.occurred_at,
    'recorded_at',a.recorded_at,'reverses_action_id',a.reverses_action_id,
    'reversed',exists(select 1 from auth_private.account_sanction_actions r where r.reverses_action_id=a.action_id),
    'appeal',(select auth_private.sanction_appeal_receipt(r.appeal_id) from auth_private.account_sanction_appeals r where r.action_id=a.action_id))
    || case when p_manager then jsonb_build_object('internal_reason',a.internal_reason) else '{}'::jsonb end;
$$;

create function public.my_account_sanctions(p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.sanction_owner_id(); r auth_private.operational_restrictions; s auth_private.account_sanction_state; rows jsonb;
begin
  if p_page is null or p_page not between 1 and 10000 then raise exception 'Invalid page' using errcode='22023'; end if;
  select * into strict r from auth_private.operational_restrictions where account_id=actor;
  select * into s from auth_private.account_sanction_state where account_id=actor;
  select coalesce(jsonb_agg(auth_private.sanction_action_dto(a) order by a.recorded_at desc,a.action_id),'[]'::jsonb) into rows
    from (select * from auth_private.account_sanction_actions where subject_account_id=actor order by recorded_at desc,action_id limit 20 offset (p_page-1)*20) a;
  return jsonb_build_object('restricted',r.restricted,'current_action',case when r.restricted and s.version=r.sanction_version then
    (select auth_private.sanction_action_dto(a) from auth_private.account_sanction_actions a where a.action_id=s.active_restriction_id and a.subject_account_id=actor) else null end,
    'actions',rows,'page',p_page,'has_more',exists(select 1 from auth_private.account_sanction_actions where subject_account_id=actor offset p_page*20));
end;
$$;

create function public.my_account_sanction_access() returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.unrestricted_capability_id('account_sanction_manager');
begin
  return jsonb_build_object('can_manage',actor is not null,'grant_version',
    (select grant_version from auth_private.account_capabilities where account_id=actor and capability='account_sanction_manager'),
    'restriction_version',(select sanction_version from auth_private.operational_restrictions where account_id=actor));
end;
$$;

-- Only the two public entry points below may derive a subject for this helper.
create function auth_private.sanction_subject_detail(p_subject uuid,p_actor uuid,p_page integer) returns jsonb
language plpgsql set search_path='' as $$
declare r auth_private.operational_restrictions; s auth_private.account_sanction_state; actions jsonb; eligible boolean;
begin
  if p_page is null or p_page not between 1 and 10000 then raise exception 'Invalid page' using errcode='22023'; end if;
  select * into strict r from auth_private.operational_restrictions where account_id=p_subject;
  select * into s from auth_private.account_sanction_state where account_id=p_subject;
  eligible:=p_subject<>p_actor and exists(select 1 from auth_private.accounts where account_id=p_subject and lifecycle='active')
    and not exists(select 1 from auth_private.account_capabilities where account_id=p_subject);
  select coalesce(jsonb_agg(auth_private.sanction_action_dto(a,true) order by a.recorded_at desc,a.action_id),'[]'::jsonb) into actions
    from (select * from auth_private.account_sanction_actions where subject_account_id=p_subject order by recorded_at desc,action_id limit 20 offset (p_page-1)*20) a;
  return jsonb_build_object('version',r.sanction_version,'restricted',r.restricted,
    'active_action_id',case when s.version=r.sanction_version then s.active_restriction_id end,
    'current_action',case when s.version=r.sanction_version then
      (select auth_private.sanction_action_dto(a,true) from auth_private.account_sanction_actions a where a.action_id=s.active_restriction_id) end,
    'eligible',eligible,'actions',actions,'page',p_page,
    'has_more',exists(select 1 from auth_private.account_sanction_actions where subject_account_id=p_subject offset p_page*20));
end;
$$;
revoke all on function auth_private.sanction_subject_detail(uuid,uuid,integer) from public,anon,authenticated,service_role;

create function public.get_account_sanction_case(p_referral_id uuid,p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.require_sanction_manager(); context jsonb; detail jsonb; subject uuid;
begin
  context:=qna_private.account_sanction_referral(p_referral_id); subject:=(context->>'subject_account_id')::uuid;
  if context->>'status'<>'escalated' and not exists(select 1 from auth_private.account_sanction_actions where referral_id=p_referral_id) then
    raise exception 'Sanction context unavailable' using errcode='P0002'; end if;
  detail:=auth_private.sanction_subject_detail(subject,actor,p_page);
  return detail || jsonb_build_object('referral_id',p_referral_id,'referral_version',context->>'referral_version','context',context->'context',
    'can_apply',(detail->>'eligible')::boolean and context->>'status'='escalated' and context->'context'<>'null'::jsonb);
end;
$$;

-- Immutable action IDs permit correction/appeal handling even after public
-- context disappears, including observed legacy restrictions. No account lookup.
create function public.get_account_sanction_action(p_action_id uuid,p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.require_sanction_manager(); a auth_private.account_sanction_actions;
begin
  select * into a from auth_private.account_sanction_actions where action_id=p_action_id;
  if not found then raise exception 'Sanction action unavailable' using errcode='P0002'; end if;
  return auth_private.sanction_subject_detail(a.subject_account_id,actor,p_page) || jsonb_build_object(
    'action',auth_private.sanction_action_dto(a,true),'referral_id',a.referral_id,'referral_version',null,'context',null,'can_apply',false);
end;
$$;

create function public.get_account_sanction_queue(p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.require_sanction_manager(); refs jsonb; appeals jsonb;
begin
  if p_page is null or p_page not between 1 and 10000 then raise exception 'Invalid page' using errcode='22023'; end if;
  -- One referral per subject, never report-count ordering or reporter disclosure.
  refs:=qna_private.account_sanction_referrals(p_page);
  select coalesce(jsonb_agg(jsonb_build_object('appeal_id',x.appeal_id,'action_id',x.action_id,'explanation',x.explanation,
    'submitted_at',x.submitted_at,'status',x.status,'version',x.version,'safe_reason',x.safe_reason,
    'same_reviewer',x.actor_account_id=actor,'referral_id',x.referral_id) order by x.submitted_at,x.appeal_id),'[]'::jsonb) into appeals
    from (select r.*,s.status,s.version,s.safe_reason,a.actor_account_id,a.referral_id from auth_private.account_sanction_appeals r
      join auth_private.account_sanction_appeal_state s using(appeal_id) join auth_private.account_sanction_actions a using(action_id)
      where s.status<>'closed' order by r.submitted_at,r.appeal_id limit 20 offset (p_page-1)*20) x;
  return jsonb_build_object('referrals',refs,'appeals',appeals,'page',p_page);
end;
$$;

create function public.manage_account_sanction(p_reference_id uuid,p_expected_version uuid,p_expected_grant_version uuid,p_expected_actor_version uuid,
  p_operation text,p_safe_reason text,p_internal_reason text,p_expected_referral_version uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; subject uuid; context jsonb; original auth_private.account_sanction_actions; prior auth_private.account_sanction_actions;
  r auth_private.operational_restrictions; s auth_private.account_sanction_state; safe text; rationale text; new_version uuid;
  result_id uuid; desired boolean; referral uuid; quota_time timestamptz;
begin
  if p_reference_id is null or p_expected_version is null or p_operation is null or p_operation not in ('warn','restrict','retract','release') then
    raise exception 'Invalid sanction input' using errcode='22023'; end if;
  safe:=auth_private.sanction_text(p_safe_reason,500); rationale:=auth_private.sanction_text(p_internal_reason,2000);
  -- First resolution does not acquire case locks before canonical account locks.
  if p_operation in ('warn','restrict') then
    subject:=qna_private.account_sanction_subject(p_reference_id);
  else
    select * into original from auth_private.account_sanction_actions where action_id=p_reference_id;
    subject:=original.subject_account_id;
  end if;
  actor:=auth_private.lock_account_sanction(subject,p_expected_grant_version,p_expected_actor_version);
  select * into strict r from auth_private.operational_restrictions where account_id=subject for update;
  insert into auth_private.account_sanction_state(account_id,version) select subject,r.sanction_version where not r.restricted on conflict do nothing;
  select * into s from auth_private.account_sanction_state where account_id=subject for update;
  if s.version is distinct from r.sanction_version then raise exception 'Unattributed restriction change' using errcode='40001'; end if;

  -- A receipt is replayable only while its resulting global version is current.
  select * into prior from auth_private.account_sanction_actions where subject_account_id=subject and previous_version=p_expected_version;
  if found then
    if prior.version=r.sanction_version and prior.actor_account_id=actor and prior.grant_version=p_expected_grant_version and prior.actor_restriction_version=p_expected_actor_version
      and prior.reference_id=p_reference_id and prior.operation=p_operation and prior.safe_reason=safe and prior.internal_reason=rationale
      and prior.referral_version is not distinct from p_expected_referral_version then
      return jsonb_build_object('action_id',prior.action_id,'operation',prior.operation,'version',prior.version); end if;
    raise exception 'Sanction conflict' using errcode='40001';
  end if;
  if r.sanction_version is distinct from p_expected_version then raise exception 'Sanction conflict' using errcode='40001'; end if;
  if p_operation in ('warn','restrict') then
    context:=qna_private.account_sanction_referral(p_reference_id);
    if (context->>'subject_account_id')::uuid is distinct from subject or context->>'status'<>'escalated' or context->'context'='null'::jsonb then
      raise exception 'Sanction context unavailable' using errcode='P0002'; end if;
    if p_expected_referral_version is null or (context->>'referral_version')::uuid is distinct from p_expected_referral_version then
      raise exception 'Sanction conflict' using errcode='40001'; end if;
    referral:=p_reference_id;
    if p_operation='restrict' and r.restricted then raise exception 'Already restricted' using errcode='40001'; end if;
  else
    if p_expected_referral_version is not null then raise exception 'Invalid sanction input' using errcode='22023'; end if;
    if (p_operation='retract' and original.operation<>'warn') or (p_operation='release' and
      (original.operation not in ('restrict','legacy_observation') or not r.restricted or s.active_restriction_id is distinct from original.action_id))
      or exists(select 1 from auth_private.account_sanction_actions where reverses_action_id=original.action_id) then
      raise exception 'Sanction conflict' using errcode='40001'; end if;
    referral:=original.referral_id;
  end if;
  quota_time:=clock_timestamp();
  if (select count(*) from auth_private.account_sanction_actions where actor_account_id=actor and recorded_at>quota_time-interval '1 minute')>=30 then
    raise exception 'Sanction action rate limited' using errcode='P0001'; end if;
  desired:=case p_operation when 'restrict' then true when 'release' then false else r.restricted end;
  update auth_private.operational_restrictions set restricted=desired where account_id=subject returning sanction_version into new_version;
  insert into auth_private.account_sanction_actions(subject_account_id,actor_account_id,grant_version,actor_restriction_version,operation,reference_id,referral_id,referral_version,
    reverses_action_id,previous_version,version,previous_restricted,restricted,safe_reason,internal_reason,occurred_at)
    values(subject,actor,p_expected_grant_version,p_expected_actor_version,p_operation,p_reference_id,referral,p_expected_referral_version,
      case when p_operation in ('retract','release') then original.action_id end,r.sanction_version,new_version,r.restricted,desired,safe,rationale,quota_time)
    returning action_id into result_id;
  update auth_private.account_sanction_state set version=new_version,active_restriction_id=case p_operation
    when 'restrict' then result_id when 'release' then null else active_restriction_id end where account_id=subject;
  return jsonb_build_object('action_id',result_id,'operation',p_operation,'version',new_version);
end;
$$;

create function public.appeal_my_account_sanction(p_action_id uuid,p_explanation text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth_private.sanction_owner_id(); r auth_private.account_sanction_appeals; explanation text;
begin
  explanation:=auth_private.sanction_text(p_explanation,2000);
  if not exists(select 1 from auth_private.account_sanction_actions where action_id=p_action_id and subject_account_id=actor
    and operation in ('restrict','legacy_observation')) then raise exception 'Own restriction unavailable' using errcode='P0002'; end if;
  select * into r from auth_private.account_sanction_appeals where action_id=p_action_id;
  if found then
    if r.subject_account_id<>actor or r.explanation<>explanation then raise exception 'Appeal conflict' using errcode='40001'; end if;
  else
    insert into auth_private.account_sanction_appeals(action_id,subject_account_id,explanation) values(p_action_id,actor,explanation) returning * into r;
    insert into auth_private.account_sanction_appeal_state(appeal_id) values(r.appeal_id);
  end if;
  return auth_private.sanction_appeal_receipt(r.appeal_id);
end;
$$;

create function public.review_account_sanction_appeal(p_appeal_id uuid,p_expected_version uuid,p_expected_grant_version uuid,p_expected_actor_version uuid,
  p_operation text,p_safe_reason text,p_internal_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; subject uuid; s auth_private.account_sanction_appeal_state; e auth_private.account_sanction_appeal_events;
  safe text; rationale text; next_status text; new_version uuid:=gen_random_uuid();
begin
  if p_expected_version is null or p_operation is null or p_operation not in ('review','close') then raise exception 'Invalid appeal review' using errcode='22023'; end if;
  safe:=auth_private.sanction_text(p_safe_reason,500); rationale:=auth_private.sanction_text(p_internal_reason,2000);
  select subject_account_id into subject from auth_private.account_sanction_appeals where appeal_id=p_appeal_id;
  actor:=auth_private.lock_account_sanction(subject,p_expected_grant_version,p_expected_actor_version);
  select * into strict s from auth_private.account_sanction_appeal_state where appeal_id=p_appeal_id for update;
  if s.version is distinct from p_expected_version then
    select * into e from auth_private.account_sanction_appeal_events where appeal_id=p_appeal_id and version=s.version;
    if e.previous_version=p_expected_version and e.actor_account_id=actor and e.grant_version=p_expected_grant_version and e.actor_restriction_version=p_expected_actor_version
      and e.operation=p_operation and e.safe_reason=safe and e.internal_reason=rationale then return auth_private.sanction_appeal_receipt(p_appeal_id); end if;
    raise exception 'Appeal conflict' using errcode='40001';
  end if;
  if (p_operation='review' and s.status<>'pending') or (p_operation='close' and s.status<>'reviewing') then
    raise exception 'Appeal conflict' using errcode='40001'; end if;
  next_status:=case p_operation when 'review' then 'reviewing' else 'closed' end;
  update auth_private.account_sanction_appeal_state set version=new_version,status=next_status,safe_reason=safe,updated_at=clock_timestamp() where appeal_id=p_appeal_id;
  insert into auth_private.account_sanction_appeal_events(appeal_id,actor_account_id,grant_version,actor_restriction_version,operation,previous_version,version,previous_status,status,safe_reason,internal_reason)
    values(p_appeal_id,actor,p_expected_grant_version,p_expected_actor_version,p_operation,s.version,new_version,s.status,next_status,safe,rationale);
  return auth_private.sanction_appeal_receipt(p_appeal_id);
end;
$$;

alter table auth_private.account_sanction_actions enable row level security;
alter table auth_private.account_sanction_state enable row level security;
alter table auth_private.account_sanction_appeals enable row level security;
alter table auth_private.account_sanction_appeal_state enable row level security;
alter table auth_private.account_sanction_appeal_events enable row level security;
revoke all on auth_private.account_sanction_actions,auth_private.account_sanction_state,auth_private.account_sanction_appeals,
  auth_private.account_sanction_appeal_state,auth_private.account_sanction_appeal_events from public,anon,authenticated,service_role;
revoke all on function auth_private.immutable_account_sanction_history(),auth_private.sanction_text(text,integer),
  qna_private.account_sanction_referral(uuid),auth_private.sanction_owner_id(),auth_private.require_sanction_manager(),auth_private.lock_account_sanction(uuid,uuid,uuid),
  auth_private.sanction_appeal_receipt(uuid),auth_private.sanction_action_dto(auth_private.account_sanction_actions,boolean)
  from public,anon,authenticated,service_role;
revoke all on function public.my_account_sanctions(integer),public.my_account_sanction_access(),public.get_account_sanction_case(uuid,integer),public.get_account_sanction_action(uuid,integer),
  public.get_account_sanction_queue(integer),public.manage_account_sanction(uuid,uuid,uuid,uuid,text,text,text,uuid),
  public.appeal_my_account_sanction(uuid,text),public.review_account_sanction_appeal(uuid,uuid,uuid,uuid,text,text,text)
  from public,anon,authenticated,service_role;
grant execute on function public.my_account_sanctions(integer),public.my_account_sanction_access(),public.get_account_sanction_case(uuid,integer),public.get_account_sanction_action(uuid,integer),
  public.get_account_sanction_queue(integer),public.manage_account_sanction(uuid,uuid,uuid,uuid,text,text,text,uuid),
  public.appeal_my_account_sanction(uuid,text),public.review_account_sanction_appeal(uuid,uuid,uuid,uuid,text,text,text) to authenticated;

commit;
