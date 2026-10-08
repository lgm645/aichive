begin;

create table auth_private.verification_applications (
  application_id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth_private.accounts on delete restrict,
  eligibility text not null check (eligibility in ('current_student','incoming_student')),
  state text not null default 'pending' check (state in ('pending','approved','rejected','expired','applicant-cancelled')),
  submitted_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  decided_at timestamptz,
  reviewer_account_id uuid references auth_private.accounts on delete restrict,
  reviewer_unlinked_at timestamptz,
  reason text check (reason in ('eligible','insufficient_evidence','ineligible','fraud','wrong_approval')),
  notice_at timestamptz,
  check (expires_at >= submitted_at and expires_at <= submitted_at + interval '30 days'),
  check ((state in ('approved','rejected')) = (decided_at is not null)),
  check ((state in ('approved','rejected')) = (reason is not null)),
  check (state not in ('approved','rejected') or reviewer_account_id is not null or reviewer_unlinked_at is not null),
  check ((state = 'rejected') = (notice_at is not null)),
  check (decided_at is null or decided_at >= submitted_at),
  check (notice_at is null or notice_at >= decided_at)
);
create unique index verification_one_pending on auth_private.verification_applications(account_id) where state='pending';
create index verification_expiry on auth_private.verification_applications(expires_at) where state='pending';

create table auth_private.verification_proofs (
  proof_id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references auth_private.verification_applications on delete restrict,
  object_name text not null unique default gen_random_uuid()::text,
  mime_type text not null check (mime_type in ('image/jpeg','image/png','application/pdf')),
  byte_size integer not null check (byte_size > 0 and byte_size <= 10485760),
  upload_expires_at timestamptz not null default clock_timestamp() + interval '10 minutes',
  uploaded_at timestamptz,
  delete_by timestamptz not null,
  cleanup_state text not null default 'pending' check (cleanup_state in ('pending','claimed','retry','completed')),
  claim_token uuid,
  lease_expires_at timestamptz,
  last_attempted_at timestamptz,
  next_attempt_at timestamptz not null default clock_timestamp(),
  attempts integer not null default 0 check (attempts >= 0),
  deleted_at timestamptz,
  check (object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  check ((cleanup_state='claimed') = (claim_token is not null and lease_expires_at is not null)),
  check ((cleanup_state='completed') = (deleted_at is not null))
);
create index verification_cleanup_due on auth_private.verification_proofs(last_attempted_at nulls first,delete_by) where cleanup_state <> 'completed';

create table auth_private.verification_events (
  event_id uuid primary key default gen_random_uuid(),
  application_id uuid references auth_private.verification_applications on delete set null,
  subject_account_id uuid references auth_private.accounts on delete restrict,
  actor_account_id uuid references auth_private.accounts on delete restrict,
  transition text not null check (transition in ('submitted','approved','rejected','expired','applicant-cancelled','revoked','proof-access')),
  occurred_at timestamptz not null default clock_timestamp(),
  reason text check (reason in ('eligible','insufficient_evidence','ineligible','fraud','wrong_approval','withdrawal'))
);
create index verification_events_subject on auth_private.verification_events(subject_account_id);
create index verification_events_actor on auth_private.verification_events(actor_account_id);

alter table auth_private.verification_applications enable row level security;
alter table auth_private.verification_proofs enable row level security;
alter table auth_private.verification_events enable row level security;
revoke all on auth_private.verification_applications,auth_private.verification_proofs,auth_private.verification_events from public,anon,authenticated;

create function auth_private.verification_reviewer_id() returns uuid
language sql stable security definer set search_path='' as $$
  select a.account_id from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
  join auth_private.account_capabilities c on c.account_id=a.account_id
  where a.auth_user_id=auth.uid() and a.lifecycle='active' and u.email_confirmed_at is not null
    and c.capability='verification_reviewer';
$$;
revoke all on function auth_private.verification_reviewer_id() from public,anon,authenticated;

create function public.has_verification_reviewer() returns boolean
language sql stable security definer set search_path='' as $$
  select auth_private.verification_reviewer_id() is not null;
$$;
revoke all on function public.has_verification_reviewer() from public,anon;
grant execute on function public.has_verification_reviewer() to authenticated;

create function auth_private.verification_immutable_transition() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.application_id <> old.application_id or new.account_id <> old.account_id or new.eligibility <> old.eligibility
    or new.submitted_at <> old.submitted_at or new.expires_at <> old.expires_at then
    raise exception 'Immutable application identity' using errcode='22023';
  end if;
  if new.state <> old.state and (old.state <> 'pending' or new.state='pending') then
    raise exception 'Illegal application transition' using errcode='22023';
  end if;
  if old.state <> 'pending' and (new.decided_at is distinct from old.decided_at or new.reason is distinct from old.reason
    or new.notice_at is distinct from old.notice_at) then
    raise exception 'Immutable decision' using errcode='22023';
  end if;
  return new;
end;
$$;
create trigger verification_application_transition before update on auth_private.verification_applications
  for each row execute function auth_private.verification_immutable_transition();
revoke all on function auth_private.verification_immutable_transition() from public,anon,authenticated;

commit;

