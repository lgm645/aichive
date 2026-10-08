begin;

-- A worker claim is scheduling metadata, not a privacy/attribution deadline.
-- Selection records attempts even when provider deletion fails or attribution is
-- unknown. Never-attempted and least-recently attempted jobs get priority.
alter table auth_private.cleanup_jobs
  add column last_attempted_at timestamptz,
  add column lease_expires_at timestamptz;

create index cleanup_jobs_pending_attempt_idx on auth_private.cleanup_jobs
  (last_attempted_at nulls first, created_at, account_id) where state = 'pending';

create or replace function public.pending_account_cleanups()
returns table(account_id uuid, auth_user_id uuid, public_attribution text)
language sql volatile security definer set search_path = '' as $$
  with selected as materialized (
    select j.account_id
    from auth_private.cleanup_jobs j
    join auth_private.archive_identity a on a.account_id = j.account_id
    where j.state = 'pending'
      and (j.lease_expires_at is null or j.lease_expires_at <= clock_timestamp())
    order by j.last_attempted_at nulls first, j.created_at, j.account_id
    limit 100
    for update of j skip locked
  ), claimed as (
    update auth_private.cleanup_jobs j
    set last_attempted_at = clock_timestamp(),
        lease_expires_at = clock_timestamp() + interval '5 minutes'
    from selected s where j.account_id = s.account_id
    returning j.account_id, j.auth_user_id, j.created_at
  )
  select j.account_id, j.auth_user_id, a.public_attribution
  from claimed j join auth_private.archive_identity a on a.account_id = j.account_id
  order by j.created_at, j.account_id;
$$;

-- Same signature/grant boundary as the previous query. No new client privilege.
revoke all on function public.pending_account_cleanups() from public, anon, authenticated;
grant execute on function public.pending_account_cleanups() to service_role;

-- Expiry permits crash recovery. Delivery is at-least-once: a worker exceeding
-- its lease can overlap a retry. Provider deletion tolerates an absent user and
-- finish_account_cleanup locks the stable account and is idempotent. Claims do
-- not unlink identities, delete profiles, or change nickname/attribution state.
commit;
