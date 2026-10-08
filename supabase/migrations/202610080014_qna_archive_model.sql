-- Append-only public archive behind narrow RPCs. Existing 001-013 are immutable.
begin;

create schema qna_private;
revoke all on schema qna_private from public, anon, authenticated;

create function qna_private.normalized_text(value text, single_line boolean default false) returns text
language plpgsql immutable strict set search_path='' as $$
declare result text;
begin
  if value ~ U&'[\0001-\0008\000B\000C\000E-\001F\007F-\009F\202A-\202E\2066-\2069]' then
    raise exception 'Invalid content' using errcode='22023';
  end if;
  result := normalize(replace(replace(value, E'\r\n', E'\n'), E'\r', E'\n'), NFC);
  if single_line then
    result := regexp_replace(result, U&'[\0009\000A\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+', ' ', 'g');
  else
    result := replace(result, E'\t', ' ');
  end if;
  return btrim(result, U&'\0009\000A\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF');
end;
$$;

-- Protected operator-adjustable technical defaults; never client policy input.
create table qna_private.settings (
  singleton boolean primary key default true check(singleton),
  title_max integer not null default 160 check(title_max between 1 and 160),
  body_max integer not null default 12000 check(body_max between 1 and 20000),
  window_seconds integer not null default 60 check(window_seconds between 1 and 3600),
  questions_per_window integer not null default 3 check(questions_per_window between 1 and 100),
  answers_per_window integer not null default 10 check(answers_per_window between 1 and 100),
  uploads_per_window integer not null default 5 check(uploads_per_window between 1 and 100)
);
insert into qna_private.settings default values;

create table qna_private.questions (
  question_id uuid primary key default gen_random_uuid(),
  author_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  author_nickname text not null check(auth_private.valid_nickname(author_nickname)),
  author_cohort integer not null check(author_cohort > 0),
  title text not null check(char_length(title) between 1 and 160 and title=qna_private.normalized_text(title,true)),
  body text not null check(char_length(body) between 1 and 20000 and body=qna_private.normalized_text(body)),
  category text not null check(category in ('academic','courses','scholarships','campus','other')),
  created_at timestamptz not null default clock_timestamp(),
  search_document tsvector generated always as (to_tsvector('pg_catalog.simple'::regconfig,title || ' ' || body)) stored
);
create index qna_questions_latest on qna_private.questions(created_at desc,question_id desc);
create index qna_questions_category_latest on qna_private.questions(category,created_at desc,question_id desc);
create index qna_questions_author on qna_private.questions(author_account_id);
create index qna_questions_search on qna_private.questions using gin(search_document);

-- Unpublished upload slots are private artifacts, not archive content.
create table qna_private.evidence_uploads (
  upload_id uuid primary key default gen_random_uuid(),
  question_id uuid not null references qna_private.questions(question_id) on delete restrict,
  author_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  mime_type text not null check(mime_type in ('image/png','image/jpeg')),
  byte_size integer not null check(byte_size between 1 and 5242880),
  state text not null default 'pending' check(state in ('pending','attached','abandoned')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp()+interval '10 minutes'
);
create index qna_evidence_author on qna_private.evidence_uploads(author_account_id);
create index qna_evidence_question on qna_private.evidence_uploads(question_id);

create table qna_private.answers (
  answer_id uuid primary key default gen_random_uuid(),
  question_id uuid not null references qna_private.questions(question_id) on delete restrict,
  author_account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  author_nickname text not null check(auth_private.valid_nickname(author_nickname)),
  author_cohort integer not null check(author_cohort > 0),
  body text not null check(char_length(body) between 1 and 20000 and body=qna_private.normalized_text(body)),
  answer_type text not null check(answer_type in ('official','experience','opinion')),
  source_description text check(char_length(source_description) between 1 and 300 and source_description=qna_private.normalized_text(source_description,true)),
  experience_period text check(char_length(experience_period) between 1 and 80 and experience_period=qna_private.normalized_text(experience_period,true)),
  evidence_upload_id uuid unique references qna_private.evidence_uploads(upload_id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  check((answer_type='official' and source_description is not null and evidence_upload_id is not null and experience_period is null)
    or (answer_type='experience' and experience_period is not null and source_description is null and evidence_upload_id is null)
    or (answer_type='opinion' and source_description is null and experience_period is null and evidence_upload_id is null))
);
create index qna_answers_question_order on qna_private.answers(question_id,created_at desc,answer_id desc);
create index qna_answers_author on qna_private.answers(author_account_id);

create table qna_private.write_windows (
  account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  operation text not null check(operation in ('question','answer','upload')),
  started_at timestamptz not null,
  writes integer not null check(writes>0),
  primary key(account_id,operation)
);

-- More than one historical nickname may have been published by one account.
create table auth_private.archive_nickname_reservations (
  nickname_key text collate "C" primary key,
  account_id uuid not null references auth_private.accounts(account_id) on delete restrict,
  nickname text not null check(auth_private.valid_nickname(nickname)),
  check(nickname_key=auth_private.nickname_comparison_key(nickname))
);
create index archive_nickname_reservations_account on auth_private.archive_nickname_reservations(account_id);

create function auth_private.guard_archive_nickname() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from auth_private.archive_nickname_reservations
    where nickname_key=new.nickname_key and account_id<>new.account_id) then
    raise exception 'Nickname reserved' using errcode='23505';
  end if;
  return new;
end;
$$;
create trigger nickname_archive_guard before insert or update on auth_private.nickname_claims
  for each row execute function auth_private.guard_archive_nickname();

-- Caller never supplies identity/cohort/nickname. Account lock serializes with
-- existing withdrawal, nickname changes and reviewer decisions/revocation.
create function auth_private.qna_writer_identity() returns table(account_id uuid,nickname text,cohort integer)
language plpgsql security definer set search_path='' as $$
declare a auth_private.accounts; v auth_private.member_verifications; r auth_private.operational_restrictions; n text;
begin
  select x.* into a from auth_private.accounts x join auth.users u on u.id=x.auth_user_id
    where x.auth_user_id=auth.uid() and u.email_confirmed_at is not null for update of x;
  if not found then raise exception 'Authentication required' using errcode='42501'; end if;
  if a.lifecycle<>'active' then raise exception 'Account withdrawn' using errcode='42501'; end if;
  select x.* into v from auth_private.member_verifications x where x.account_id=a.account_id for share;
  if v.state is distinct from 'verified' or v.verified_cohort is null then
    raise exception 'Member verification required' using errcode='42501'; end if;
  select x.* into r from auth_private.operational_restrictions x where x.account_id=a.account_id for share;
  if r.restricted is distinct from false then raise exception 'Writing restricted' using errcode='42501'; end if;
  select p.nickname into n from public.account_profiles p where p.account_id=a.account_id;
  if n is null then raise exception 'Nickname required' using errcode='42501'; end if;
  return query select a.account_id,n,v.verified_cohort;
end;
$$;

create function auth_private.retain_qna_attribution(p_account_id uuid,p_nickname text) returns void
language plpgsql security definer set search_path='' as $$
begin
  insert into auth_private.archive_nickname_reservations(nickname_key,account_id,nickname)
    values(auth_private.nickname_comparison_key(p_nickname),p_account_id,p_nickname) on conflict(nickname_key) do nothing;
  if not exists(select 1 from auth_private.archive_nickname_reservations
    where nickname_key=auth_private.nickname_comparison_key(p_nickname) and account_id=p_account_id) then
    raise exception 'Nickname reserved' using errcode='23505'; end if;
  update auth_private.archive_identity set public_attribution='retained' where account_id=p_account_id;
end;
$$;

alter table qna_private.settings enable row level security;
alter table qna_private.questions enable row level security;
alter table qna_private.answers enable row level security;
alter table qna_private.evidence_uploads enable row level security;
alter table qna_private.write_windows enable row level security;
alter table auth_private.archive_nickname_reservations enable row level security;
revoke all on all tables in schema qna_private from public,anon,authenticated;
revoke all on all functions in schema qna_private from public,anon,authenticated;
revoke all on auth_private.archive_nickname_reservations from public,anon,authenticated;
revoke all on function auth_private.guard_archive_nickname(),auth_private.qna_writer_identity(),auth_private.retain_qna_attribution(uuid,text) from public,anon,authenticated;

commit;
