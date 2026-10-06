begin;

-- Only hashes are retained; a browser HTTP-only nonce is short-lived and single-use.
create table auth_private.password_recoveries (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  account_id uuid not null unique references auth_private.accounts(account_id) on delete restrict,
  expires_at timestamptz not null default (now() + interval '15 minutes')
);
alter table auth_private.password_recoveries enable row level security;
revoke all on auth_private.password_recoveries from public, anon, authenticated;

create function public.create_my_password_recovery(p_token_hash text) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid;
begin
  select account_id into owner_id from auth_private.accounts
    where auth_user_id = auth.uid() and lifecycle = 'active' for update;
  if owner_id is null or not exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null) then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid recovery' using errcode = '22023';
  end if;
  delete from auth_private.password_recoveries where account_id = owner_id;
  insert into auth_private.password_recoveries(token_hash, account_id) values (p_token_hash, owner_id);
end;
$$;

create function public.consume_my_password_recovery(p_token_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; consumed text;
begin
  select account_id into owner_id from auth_private.accounts
    where auth_user_id = auth.uid() and lifecycle = 'active' for update;
  if owner_id is null then return false; end if;
  delete from auth_private.password_recoveries
    where account_id = owner_id and token_hash = p_token_hash and expires_at > now()
    returning token_hash into consumed;
  return consumed is not null;
end;
$$;

revoke all on function public.create_my_password_recovery(text), public.consume_my_password_recovery(text) from public, anon;
grant execute on function public.create_my_password_recovery(text), public.consume_my_password_recovery(text) to authenticated;

commit;
