begin;

create schema activity_private;
revoke all on schema activity_private from public, anon, authenticated, service_role;

create table activity_private.reads (
  account_id uuid not null references auth_private.accounts on delete cascade,
  kind text not null check (kind in ('notice', 'question')),
  target_id text not null,
  expires_at timestamptz not null,
  primary key (account_id, kind, target_id)
);
create index activity_reads_expiry on activity_private.reads(expires_at);

create table activity_private.comments (
  comment_id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references qna_private.answers on delete cascade,
  author_account_id uuid not null references auth_private.accounts,
  nickname text not null,
  cohort integer not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default clock_timestamp(),
  request_id uuid not null,
  unique (author_account_id, request_id)
);
create index activity_comments_answer on activity_private.comments(answer_id, created_at desc, comment_id desc);

create table activity_private.inbox (
  notification_id uuid primary key default gen_random_uuid(),
  recipient uuid not null references auth_private.accounts on delete cascade,
  kind text not null check (kind in ('answer', 'comment')),
  answer_id uuid not null references qna_private.answers on delete cascade,
  comment_id uuid references activity_private.comments on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  check ((kind = 'comment') = (comment_id is not null))
);
create unique index activity_answer_event on activity_private.inbox(answer_id) where kind = 'answer';
create unique index activity_comment_event on activity_private.inbox(comment_id) where kind = 'comment';
create index activity_inbox_recipient on activity_private.inbox(recipient, created_at desc, notification_id desc);

create table activity_private.settings (
  account_id uuid primary key references auth_private.accounts on delete cascade,
  answer_push boolean not null default true,
  comment_push boolean not null default true
);

create table activity_private.devices (
  device_id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth_private.accounts on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  updated_at timestamptz not null default clock_timestamp()
);
create index activity_devices_owner on activity_private.devices(account_id, updated_at desc);

create table activity_private.push_jobs (
  job_id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references activity_private.inbox on delete cascade,
  device_id uuid not null references activity_private.devices on delete cascade,
  available_at timestamptz not null default clock_timestamp(),
  attempt integer not null default 0,
  claim uuid,
  unique (notification_id, device_id)
);
create index activity_push_available on activity_private.push_jobs(available_at, job_id);
create table activity_private.worker (singleton boolean primary key default true check (singleton), secret_hash bytea not null);

alter table activity_private.reads enable row level security;
alter table activity_private.comments enable row level security;
alter table activity_private.inbox enable row level security;
alter table activity_private.settings enable row level security;
alter table activity_private.devices enable row level security;
alter table activity_private.push_jobs enable row level security;
alter table activity_private.worker enable row level security;

create function activity_private.require_account() returns uuid
language plpgsql stable set search_path = '' as $$
declare owner_id uuid := auth_private.active_account_id();
begin
  if owner_id is null then raise exception 'Active account required' using errcode = '42501'; end if;
  return owner_id;
end;
$$;

create function public.get_my_activity_reads(p_notices text[], p_questions text[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account();
begin
  if coalesce(cardinality(p_notices), 0) + coalesce(cardinality(p_questions), 0) > 100 then
    raise exception 'Too many IDs' using errcode = '22023';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('kind', r.kind, 'id', r.target_id))
    from activity_private.reads r where r.account_id = owner_id and r.expires_at > now()
    and ((r.kind = 'notice' and r.target_id = any(p_notices)) or (r.kind = 'question' and r.target_id = any(p_questions)))), '[]'::jsonb);
end;
$$;

create function public.mark_activity_read(p_kind text, p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account(); published timestamptz;
begin
  if p_id is null or char_length(p_id) not between 1 and 512 then raise exception 'Invalid ID' using errcode = '22023'; end if;
  if p_kind = 'notice' then
    select coalesce(published_at, first_seen_at) into published from public.notices where id = p_id;
  elsif p_kind = 'question' and p_id ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    select created_at into published from qna_private.questions
    where question_id = p_id::uuid and author_account_id <> owner_id and qna_private.question_visible(question_id);
  else
    raise exception 'Invalid content' using errcode = '22023';
  end if;
  if published between now() - interval '48 hours' and now() then
    insert into activity_private.reads values (owner_id, p_kind, p_id, published + interval '48 hours')
    on conflict (account_id, kind, target_id) do update set expires_at = excluded.expires_at;
  end if;
end;
$$;

create function activity_private.enqueue(p_recipient uuid, p_actor uuid, p_kind text, p_answer uuid, p_comment uuid) returns void
language plpgsql set search_path = '' as $$
declare event_id uuid;
begin
  if p_recipient = p_actor or not exists (
    select 1 from auth_private.accounts where account_id = p_recipient and lifecycle = 'active'
  ) then return; end if;
  insert into activity_private.inbox(recipient, kind, answer_id, comment_id)
  values (p_recipient, p_kind, p_answer, p_comment) on conflict do nothing returning notification_id into event_id;
  if event_id is null then return; end if;
  insert into activity_private.push_jobs(notification_id, device_id)
    select event_id, d.device_id from activity_private.devices d
    left join activity_private.settings s using (account_id)
    where d.account_id = p_recipient and case when p_kind = 'answer' then coalesce(s.answer_push, true)
      else coalesce(s.comment_push, true) end;
end;
$$;

create function activity_private.answer_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform activity_private.enqueue(q.author_account_id, new.author_account_id, 'answer', new.answer_id, null)
    from qna_private.questions q where q.question_id = new.question_id;
  return new;
end;
$$;
create trigger activity_answer_added after insert on qna_private.answers
for each row execute function activity_private.answer_added();

create function public.create_qna_comment(p_question uuid, p_answer uuid, p_body text, p_request uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor record; target qna_private.answers; clean text; result uuid;
begin
  select * into actor from auth_private.qna_writer_identity();
  if p_request is null or p_body is null or char_length(p_body) > 8032 then raise exception 'Invalid comment' using errcode = '22023'; end if;
  clean := qna_private.normalized_text(p_body);
  if clean is null or char_length(clean) not between 1 and 2000 then raise exception 'Invalid comment' using errcode = '22023'; end if;
  select * into target from qna_private.answers where answer_id = p_answer and question_id = p_question;
  if not found then raise exception 'Answer unavailable' using errcode = 'P0002'; end if;
  perform 1 from qna_private.content_visibility where kind = 'question' and target_id = target.question_id and state = 'visible' for share;
  if not found then raise exception 'Content hidden' using errcode = 'P2501'; end if;
  perform 1 from qna_private.content_visibility where kind = 'answer' and target_id = p_answer and state = 'visible' for share;
  if not found then raise exception 'Content hidden' using errcode = 'P2501'; end if;
  select comment_id into result from activity_private.comments where author_account_id = actor.account_id and request_id = p_request
    and answer_id = p_answer and body = clean;
  if result is not null then return result; end if;
  perform qna_private.consume_write(actor.account_id, 'answer');
  insert into activity_private.comments(answer_id, author_account_id, nickname, cohort, body, request_id)
  values (p_answer, actor.account_id, actor.nickname, actor.cohort, clean, p_request)
  on conflict (author_account_id, request_id) do nothing returning comment_id into result;
  if result is null then
    select comment_id into result from activity_private.comments where author_account_id = actor.account_id and request_id = p_request
      and answer_id = p_answer and body = clean;
    if result is null then raise exception 'Request already used' using errcode = '22023'; end if;
  else
    perform auth_private.retain_qna_attribution(actor.account_id, actor.nickname);
    perform activity_private.enqueue(target.author_account_id, actor.account_id, 'comment', p_answer, result);
  end if;
  return result;
end;
$$;

create function public.delete_my_qna_comment(p_comment uuid, p_answer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account();
begin
  delete from activity_private.comments where comment_id = p_comment and answer_id = p_answer and author_account_id = owner_id;
  if not found then raise exception 'Comment unavailable' using errcode = 'P0002'; end if;
end;
$$;

create function activity_private.comment_dto(c activity_private.comments, p_viewer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.comment_id, 'body', c.body, 'created_at', c.created_at, 'mine', coalesce(c.author_account_id = p_viewer, false),
    'author', qna_private.author_json(c.nickname, c.cohort, a.lifecycle = 'withdrawn'))
  from auth_private.accounts a where a.account_id = c.author_account_id;
$$;

create function public.list_qna_comments(p_answer uuid, p_page integer, p_focus uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := auth_private.active_account_id();
begin
  if p_page is null or p_page not between 1 and 10000 then raise exception 'Invalid page' using errcode = '22023'; end if;
  if not qna_private.answer_visible(p_answer) then raise exception 'Answer unavailable' using errcode = 'P0002'; end if;
  return (with selected as materialized (
    select c as row_value from activity_private.comments c where c.answer_id = p_answer
    order by c.created_at desc, c.comment_id desc limit 21 offset (p_page - 1) * 20
  ), shown as (select row_value from selected order by (row_value).created_at desc, (row_value).comment_id desc limit 20)
  select jsonb_build_object('comments', coalesce(jsonb_agg(activity_private.comment_dto(shown.row_value, viewer) order by (shown.row_value).created_at desc, (shown.row_value).comment_id desc), '[]'::jsonb),
    'has_more', (select count(*) > 20 from selected),
    'focus', (select activity_private.comment_dto(focus_row, viewer) from activity_private.comments focus_row where focus_row.answer_id = p_answer and focus_row.comment_id = p_focus))
    from shown);
end;
$$;

create function public.preview_qna_comments(p_answers uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := auth_private.active_account_id();
begin
  if cardinality(p_answers) > 21 then raise exception 'Too many answers' using errcode = '22023'; end if;
  return coalesce((select jsonb_object_agg(a.id, preview.value)
    from (select distinct unnest(p_answers) as id) a
    cross join lateral (select jsonb_agg(activity_private.comment_dto(c, viewer)
        order by (c).created_at desc, (c).comment_id desc) as value
      from (select row_value as c from activity_private.comments row_value
        where row_value.answer_id = a.id order by row_value.created_at desc, row_value.comment_id desc limit 4) recent
    ) preview
    where qna_private.answer_visible(a.id) and preview.value is not null), '{}'::jsonb);
end;
$$;

create function public.list_my_activity(p_page integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account();
begin
  if p_page is null or p_page not between 1 and 10000 then raise exception 'Invalid page' using errcode = '22023'; end if;
  return (with selected as materialized (
    select n.*, a.question_id from activity_private.inbox n join qna_private.answers a using (answer_id)
    where n.recipient = owner_id and qna_private.answer_visible(n.answer_id)
    order by n.created_at desc, n.notification_id desc limit 21 offset (p_page - 1) * 20
  ), shown as (select * from selected order by created_at desc, notification_id desc limit 20)
  select jsonb_build_object('items', coalesce(jsonb_agg(jsonb_build_object('id', notification_id, 'kind', kind, 'question_id', question_id,
    'answer_id', answer_id, 'comment_id', comment_id, 'created_at', created_at, 'read', read_at is not null)
    order by created_at desc, notification_id desc), '[]'::jsonb), 'has_more', (select count(*) > 20 from selected)) from shown);
end;
$$;

create function public.read_my_activity(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account(); destination jsonb;
begin
  update activity_private.inbox n set read_at = coalesce(n.read_at, clock_timestamp())
  from qna_private.answers a where n.answer_id = a.answer_id and n.recipient = owner_id and n.notification_id = p_id
    and qna_private.answer_visible(n.answer_id)
  returning jsonb_build_object('question_id', a.question_id, 'answer_id', a.answer_id, 'comment_id', n.comment_id) into destination;
  if destination is null then raise exception 'Notification unavailable' using errcode = 'P0002'; end if;
  return destination;
end;
$$;

create function public.get_my_push_settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('answer', coalesce(s.answer_push, true), 'comment', coalesce(s.comment_push, true))
  from activity_private.require_account() as owner(id) left join activity_private.settings s on s.account_id = owner.id;
$$;

create function public.set_my_push_settings(p_answer boolean, p_comment boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account();
begin
  if p_answer is null and p_comment is null then raise exception 'No push preference supplied' using errcode = '22023'; end if;
  insert into activity_private.settings as current values (owner_id, coalesce(p_answer, true), coalesce(p_comment, true))
    on conflict (account_id) do update set answer_push = coalesce(p_answer, current.answer_push), comment_push = coalesce(p_comment, current.comment_push);
  delete from activity_private.push_jobs j using activity_private.inbox n
    where n.notification_id = j.notification_id and n.recipient = owner_id
      and ((n.kind = 'answer' and not p_answer) or (n.kind = 'comment' and not p_comment));
end;
$$;

create function public.save_my_push_device(p_endpoint text, p_p256dh text, p_auth text, p_enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := activity_private.require_account();
begin
  if p_endpoint is null or length(p_endpoint) > 2048 or p_endpoint !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[^[:space:]]+$'
    or p_enabled is null then raise exception 'Invalid push device' using errcode = '22023'; end if;
  if not p_enabled then
    delete from activity_private.devices where endpoint = p_endpoint and account_id = owner_id;
    return;
  end if;
  if p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{87}$' or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'Invalid push keys' using errcode = '22023';
  end if;
  perform 1 from auth_private.accounts where account_id = owner_id for update;
  delete from activity_private.devices where endpoint = p_endpoint
    and (account_id <> owner_id or p256dh <> p_p256dh or auth <> p_auth);
  insert into activity_private.devices(account_id, endpoint, p256dh, auth) values (owner_id, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set updated_at = clock_timestamp()
    where activity_private.devices.account_id = excluded.account_id
      and activity_private.devices.p256dh = excluded.p256dh and activity_private.devices.auth = excluded.auth;
  if not found then raise exception 'Device was changed' using errcode = '40001'; end if;
  delete from activity_private.devices d where d.account_id = owner_id and d.device_id in (
    select device_id from activity_private.devices where account_id = owner_id order by updated_at desc, device_id desc offset 8
  );
end;
$$;

create function public.clear_my_push_device(p_endpoint_hash text) returns void
language sql security definer set search_path = '' as $$
  delete from activity_private.devices where account_id = auth_private.active_account_id()
    and encode(sha256(convert_to(endpoint, 'UTF8')), 'hex') = p_endpoint_hash;
$$;

create function public.has_my_push_device(p_endpoint text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from activity_private.devices where account_id = auth_private.active_account_id() and endpoint = p_endpoint);
$$;

create function activity_private.require_worker(p_secret text) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_secret is null or length(p_secret) <> 64 or not exists (
    select 1 from activity_private.worker where secret_hash = sha256(convert_to(p_secret, 'UTF8'))
  ) then raise exception 'Worker access denied' using errcode = '42501'; end if;
end;
$$;

create function public.claim_activity_push(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  perform activity_private.require_worker(p_secret);
  delete from activity_private.reads where expires_at <= now();
  delete from activity_private.push_jobs j using activity_private.inbox n
    where n.notification_id = j.notification_id and (n.created_at < now() - interval '36 hours' or (j.attempt >= 8 and j.available_at <= now()));
  with ready as (
    select j.job_id from activity_private.push_jobs j join activity_private.inbox n using (notification_id)
    join activity_private.devices d on d.device_id = j.device_id and d.account_id = n.recipient
    join auth_private.accounts a on a.account_id = n.recipient and a.lifecycle = 'active'
    left join activity_private.settings s on s.account_id = n.recipient
    where j.available_at <= now() and j.attempt < 8 and n.read_at is null and qna_private.answer_visible(n.answer_id)
      and case when n.kind = 'answer' then coalesce(s.answer_push, true) else coalesce(s.comment_push, true) end
    order by j.available_at, j.job_id limit 16 for update of j skip locked
  ), claimed as (
    update activity_private.push_jobs j set claim = gen_random_uuid(), attempt = attempt + 1,
      available_at = clock_timestamp() + interval '2 minutes'
    from ready where j.job_id = ready.job_id returning j.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', j.job_id, 'claim', j.claim, 'event', n.notification_id,
    'kind', n.kind, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]'::jsonb) into result
  from claimed j join activity_private.inbox n using (notification_id)
  join activity_private.devices d on d.device_id = j.device_id and d.account_id = n.recipient;
  return result;
end;
$$;

create function public.finish_activity_push(p_secret text, p_id uuid, p_claim uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
declare job activity_private.push_jobs;
begin
  perform activity_private.require_worker(p_secret);
  select * into job from activity_private.push_jobs where job_id = p_id and claim = p_claim for update;
  if not found then return; end if;
  if p_outcome = 'expired' then
    delete from activity_private.devices where device_id = job.device_id;
  elsif p_outcome = 'sent' then
    delete from activity_private.push_jobs where job_id = p_id;
  elsif p_outcome = 'retry' then
    update activity_private.push_jobs set claim = null, available_at = clock_timestamp() + make_interval(secs => (30 * power(2, least(job.attempt, 6)))::integer)
      where job_id = p_id;
  else raise exception 'Invalid outcome' using errcode = '22023';
  end if;
end;
$$;

revoke all on all functions in schema activity_private from public, anon, authenticated, service_role;
revoke all on function public.get_my_activity_reads(text[],text[]), public.mark_activity_read(text,text),
  public.create_qna_comment(uuid,uuid,text,uuid), public.delete_my_qna_comment(uuid,uuid), public.list_qna_comments(uuid,integer,uuid),
  public.list_my_activity(integer), public.read_my_activity(uuid), public.get_my_push_settings(), public.set_my_push_settings(boolean,boolean),
  public.save_my_push_device(text,text,text,boolean), public.clear_my_push_device(text), public.has_my_push_device(text),
  public.preview_qna_comments(uuid[]), public.claim_activity_push(text), public.finish_activity_push(text,uuid,uuid,text)
  from public, anon, authenticated, service_role;
grant execute on function public.get_my_activity_reads(text[],text[]), public.mark_activity_read(text,text),
  public.create_qna_comment(uuid,uuid,text,uuid), public.delete_my_qna_comment(uuid,uuid), public.list_my_activity(integer),
  public.read_my_activity(uuid), public.get_my_push_settings(), public.set_my_push_settings(boolean,boolean), public.save_my_push_device(text,text,text,boolean),
  public.clear_my_push_device(text), public.has_my_push_device(text)
  to authenticated;
grant execute on function public.list_qna_comments(uuid,integer,uuid), public.preview_qna_comments(uuid[]) to anon, authenticated;
grant execute on function public.claim_activity_push(text), public.finish_activity_push(text,uuid,uuid,text) to anon;
commit;
