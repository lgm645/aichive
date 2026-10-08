begin;
create function public.list_my_notice_feed(p_source_id text default null,p_category text default null,p_query text default '',p_page integer default 1,p_limit integer default 50) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account();
begin
  return notice_private.feed(owner_id,p_source_id,p_category,p_query,p_page,p_limit)
    ||jsonb_build_object('has_subscriptions',exists(select 1 from notice_private.subscriptions where account_id=owner_id));
end;
$$;
revoke all on function public.list_my_notice_feed(text,text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.list_my_notice_feed(text,text,text,integer,integer) to authenticated;
commit;
