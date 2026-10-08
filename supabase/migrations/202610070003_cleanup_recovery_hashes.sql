begin;

-- Recovery state is no longer needed once withdrawn. This additive cleanup
-- guard preserves the initial provider/attribution checks and stable identity.
create function auth_private.remove_withdrawn_recoveries() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.lifecycle = 'withdrawn' then
    delete from auth_private.password_recoveries where account_id = new.account_id;
  end if;
  return new;
end;
$$;
revoke all on function auth_private.remove_withdrawn_recoveries() from public, anon, authenticated;
create trigger account_remove_recoveries after update of lifecycle on auth_private.accounts
  for each row execute function auth_private.remove_withdrawn_recoveries();

commit;
