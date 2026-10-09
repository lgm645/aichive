begin;
create function public.set_my_notice_subscription(p_source_id text,p_subscribed boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); s public.notice_sources; current_value boolean;
begin
  if p_source_id is null or char_length(p_source_id)>128 or p_subscribed is null then
    raise exception 'Invalid subscription' using errcode='22023'; end if;
  select * into s from public.notice_sources where source_id=p_source_id for share;
  if not found then raise exception 'Source missing' using errcode='22023'; end if;
  select exists(select 1 from notice_private.subscriptions where account_id=owner_id and source_id=p_source_id) into current_value;
  -- No-op repeats (including a retained retired subscription) consume no write budget.
  if current_value=p_subscribed then return current_value; end if;
  if p_subscribed and s.state<>'active' then raise exception 'Source inactive' using errcode='22023'; end if;
  perform notice_private.claim_write(owner_id,'subscription');
  if p_subscribed then insert into notice_private.subscriptions(account_id,source_id) values(owner_id,p_source_id) on conflict do nothing;
  else delete from notice_private.subscriptions where account_id=owner_id and source_id=p_source_id;
  end if;
  return p_subscribed;
end;
$$;
create function public.list_my_notice_sources(p_page integer default 1,p_limit integer default 50,p_subscribed_only boolean default true) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); result jsonb; more boolean;
begin
  perform notice_private.validate_page(p_page,p_limit);
  if p_subscribed_only is null then raise exception 'Invalid filter' using errcode='22023'; end if;
  with bounded as (
    select s as source_row,s.display_order,s.source_id,sub.account_id is not null subscribed
      from public.notice_sources s left join notice_private.subscriptions sub on sub.source_id=s.source_id and sub.account_id=owner_id
      where not p_subscribed_only or sub.account_id is not null
      order by s.display_order,s.source_id limit p_limit+1 offset (p_page-1)*p_limit
  ), numbered as(select b.*,row_number() over(order by b.display_order,b.source_id) pos from bounded b)
  select coalesce(jsonb_agg(notice_private.source_dto(b.source_row)||jsonb_build_object('subscribed',b.subscribed) order by b.pos)
    filter(where b.pos<=p_limit),'[]'::jsonb),count(*)>p_limit into result,more from numbered b;
  return jsonb_build_object('sources',result,'page',p_page,'page_size',p_limit,'has_more',more);
end;
$$;
create function public.get_my_notice_source(p_source_id text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); result jsonb;
begin
  select notice_private.source_dto(s)||jsonb_build_object('subscribed',exists(select 1 from notice_private.subscriptions sub
    where sub.account_id=owner_id and sub.source_id=s.source_id)) into result
    from public.notice_sources s where s.source_id=p_source_id;
  return result;
end;
$$;
revoke all on function public.set_my_notice_subscription(text,boolean),public.list_my_notice_sources(integer,integer,boolean),public.get_my_notice_source(text) from public,anon,authenticated;
grant execute on function public.set_my_notice_subscription(text,boolean),public.list_my_notice_sources(integer,integer,boolean),public.get_my_notice_source(text) to authenticated;
commit;
