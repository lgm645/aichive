begin;

create or replace function auth_private.active_account_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select a.account_id from auth_private.accounts a join auth.users u on u.id = a.auth_user_id
  where a.auth_user_id = auth.uid() and a.lifecycle = 'active' and u.email_confirmed_at is not null;
$$;

create or replace function public.set_my_nickname(p_nickname text) returns text
language plpgsql security definer set search_path = '' as $$
declare current_account auth_private.accounts; display_name text;
begin
  if p_nickname is null or char_length(p_nickname) > 256 then raise exception 'Invalid nickname' using errcode = '22023'; end if;
  -- Exactly the ECMAScript trim whitespace set (not embedded whitespace).
  display_name := normalize(btrim(p_nickname, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'), NFKC);
  if not auth_private.valid_nickname(display_name) then raise exception 'Invalid nickname' using errcode = '22023'; end if;
  select a.* into current_account from auth_private.accounts a join auth.users u on u.id = a.auth_user_id
    where a.auth_user_id = auth.uid() and u.email_confirmed_at is not null for update of a;
  if not found then raise exception 'Authentication required' using errcode = '42501'; end if;
  if current_account.lifecycle <> 'active' then raise exception 'Account withdrawn' using errcode = 'P0002'; end if;
  delete from auth_private.nickname_claims where account_id = current_account.account_id;
  insert into auth_private.nickname_claims(nickname_key, account_id, nickname, state)
    values (lower(normalize(display_name, NFKC)), current_account.account_id, display_name, 'active');
  insert into public.account_profiles(account_id, nickname) values (current_account.account_id, display_name)
    on conflict (account_id) do update set nickname = excluded.nickname;
  return display_name;
end;
$$;

create or replace function public.consume_my_password_recovery(p_token_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; consumed text;
begin
  select a.account_id into owner_id from auth_private.accounts a join auth.users u on u.id = a.auth_user_id
    where a.auth_user_id = auth.uid() and a.lifecycle = 'active' and u.email_confirmed_at is not null for update of a;
  if owner_id is null then return false; end if;
  delete from auth_private.password_recoveries
    where account_id = owner_id and token_hash = p_token_hash and expires_at > now() returning token_hash into consumed;
  return consumed is not null;
end;
$$;

create or replace function public.withdraw_my_account() returns uuid
language plpgsql security definer set search_path = '' as $$
declare current_account auth_private.accounts;
begin
  select a.* into current_account from auth_private.accounts a join auth.users u on u.id = a.auth_user_id
    where a.auth_user_id = auth.uid() and u.email_confirmed_at is not null for update of a;
  if not found then raise exception 'Authentication required' using errcode = '42501'; end if;
  update auth_private.accounts set lifecycle = 'withdrawn', withdrawn_at = coalesce(withdrawn_at, now()) where account_id = current_account.account_id;
  update auth_private.nickname_claims set state = 'reserved' where account_id = current_account.account_id;
  insert into auth_private.cleanup_jobs(account_id, auth_user_id) values (current_account.account_id, current_account.auth_user_id) on conflict do nothing;
  return current_account.account_id;
end;
$$;

-- CREATE OR REPLACE retains the initial narrow grants; do not grant new callers.
commit;
