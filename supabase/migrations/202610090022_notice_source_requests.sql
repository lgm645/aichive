begin;
create table notice_private.source_requests (
  request_id uuid primary key default gen_random_uuid(),
  requester_id uuid references auth_private.accounts on delete set null,
  name text not null, candidate_url text not null, url_key text not null,
  reason text not null, notes text not null default '',
  state text not null default 'reviewing' check(state in ('reviewing','planned','supported','rejected','cancelled')),
  created_at timestamptz not null default now(), public_reason text,
  source_id text references public.notice_sources on delete restrict,
  requester_cancelled_at timestamptz,
  check(state<>'rejected' or (public_reason is not null and length(btrim(public_reason))>0)),
  check((state='supported')=(source_id is not null))
);
create unique index notice_request_url_pending on notice_private.source_requests(url_key) where state in ('reviewing','planned','supported');
create index notice_requests_order on notice_private.source_requests(created_at desc,request_id desc);
create table notice_private.source_audit (
  audit_id bigint generated always as identity primary key,
  actor_id uuid references auth_private.accounts on delete set null,
  action text not null, subject text not null, reason text not null,
  happened_at timestamptz not null default now(), before_value jsonb, after_value jsonb
);
alter table notice_private.source_requests enable row level security;
alter table notice_private.source_audit enable row level security;
revoke all on all tables in schema notice_private from public,anon,authenticated;
revoke all on all sequences in schema notice_private from public,anon,authenticated;

create function notice_private.valid_text(p_value text,p_max integer,p_required boolean default true,p_multiline boolean default false) returns text
language plpgsql immutable set search_path='' as $$
declare value text := normalize(btrim(replace(p_value,E'\r\n',E'\n')),NFC); checked text;
begin
  checked := case when p_multiline then translate(value,E'\n\t','') else value end;
  if value is null or length(value)>p_max or (p_required and value='') or checked ~ '[[:cntrl:]]' or checked ~ '[\u202a-\u202e\u2066-\u2069]' then
    raise exception 'Invalid input' using errcode='22023';
  end if;
  return value;
end;
$$;
create function notice_private.candidate_key(p_url text) returns text
language sql immutable strict set search_path='' as $$
  select rtrim(lower(substring(p_url from '^https?://[^/?#]+'))||regexp_replace(regexp_replace(p_url,'^https?://[^/?#]+',''),'#.*$',''),'/');
$$;
create function notice_private.is_manager(p_owner uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth_private.account_capabilities where account_id=p_owner and capability='notice_source_manager');
$$;
create function notice_private.require_manager() returns uuid
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account();
begin
  if not notice_private.is_manager(owner_id) then raise exception 'Capability required' using errcode='42501'; end if;
  return owner_id;
end;
$$;
create function public.my_notice_access() returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); verified boolean; restricted boolean; manager boolean;
begin
  select v.state='verified',r.restricted into verified,restricted from auth_private.member_verifications v
    join auth_private.operational_restrictions r using(account_id) where v.account_id=owner_id;
  manager := notice_private.is_manager(owner_id);
  return jsonb_build_object('can_request',verified and not restricted,'can_view_requests',verified or manager,'can_manage',manager);
end;
$$;
create function notice_private.request_dto(r notice_private.source_requests,p_owner uuid,p_manager boolean default false) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('request_id',r.request_id,'name',r.name,'state',r.state,'created_at',r.created_at,
    'public_reason',r.public_reason,'source_id',r.source_id,'own',coalesce(r.requester_id=p_owner,false),
    'requester_cancelled',r.requester_cancelled_at is not null)
    || case when p_manager or r.requester_id=p_owner then jsonb_build_object('url',notice_private.safe_http_url(r.candidate_url),'reason',r.reason,'notes',r.notes) else '{}'::jsonb end;
$$;
create function public.create_notice_source_request(p_name text,p_url text,p_reason text,p_notes text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); r notice_private.source_requests; key text;
begin
  if not exists(select 1 from auth_private.member_verifications v join auth_private.operational_restrictions o using(account_id)
    where v.account_id=owner_id and v.state='verified' and not o.restricted) then raise exception 'Verified unrestricted member required' using errcode='42501'; end if;
  p_name := notice_private.valid_text(p_name,120); p_reason := notice_private.valid_text(p_reason,1000,true,true);
  p_notes := notice_private.valid_text(p_notes,1000,false,true);
  if notice_private.safe_http_url(p_url) is null then raise exception 'Invalid URL' using errcode='22023'; end if;
  key := notice_private.candidate_key(p_url);
  if exists(select 1 from public.notice_sources where notice_private.candidate_key(public_url)=key) then raise exception 'Already registered' using errcode='23505'; end if;
  perform notice_private.claim_write(owner_id,'request');
  insert into notice_private.source_requests(requester_id,name,candidate_url,url_key,reason,notes) values(owner_id,p_name,p_url,key,p_reason,p_notes) returning * into r;
  return notice_private.request_dto(r,owner_id);
end;
$$;
create function public.list_notice_source_requests(p_page integer default 1,p_limit integer default 50,p_manage boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); result jsonb; total integer; manager boolean := notice_private.is_manager(owner_id);
begin
  perform notice_private.validate_page(p_page,p_limit);
  if p_manage and not manager or not manager and not exists(select 1 from auth_private.member_verifications where account_id=owner_id and state='verified') then raise exception 'Access required' using errcode='42501'; end if;
  with limited as (
    select r as request_row,r.created_at,r.request_id from notice_private.source_requests r
    where r.state<>'cancelled' or r.requester_id=owner_id or p_manage
    order by r.created_at desc,r.request_id desc limit p_limit+1 offset (p_page-1)*p_limit
  ), numbered as (select *,row_number() over(order by created_at desc,request_id desc) position from limited)
  select coalesce(jsonb_agg(notice_private.request_dto(request_row,owner_id,p_manage) order by position) filter(where position<=p_limit),'[]'::jsonb),count(*) into result,total from numbered;
  return jsonb_build_object('requests',result,'page',p_page,'page_size',p_limit,'has_more',total>p_limit);
end;
$$;
create function public.cancel_my_notice_source_request(p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_account(); r notice_private.source_requests;
begin
  select * into r from notice_private.source_requests where request_id=p_request_id and requester_id=owner_id for update;
  if r.request_id is null then raise exception 'Request missing' using errcode='P0002'; end if;
  if r.state not in ('reviewing','planned','cancelled') then raise exception 'Decision final' using errcode='22023'; end if;
  if r.requester_cancelled_at is null then
    update notice_private.source_requests set requester_cancelled_at=now(),state=case when state='reviewing' then 'cancelled' else state end
      where request_id=r.request_id returning * into r;
  end if;
  return notice_private.request_dto(r,owner_id);
end;
$$;
create function public.review_notice_source_request(p_request_id uuid,p_state text,p_public_reason text,p_source_id text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_manager(); r notice_private.source_requests; old_value jsonb;
begin
  p_public_reason := notice_private.valid_text(p_public_reason,500,true,true);
  select * into r from notice_private.source_requests where request_id=p_request_id for update;
  if r.request_id is null then raise exception 'Request missing' using errcode='P0002'; end if;
  if not ((r.state='reviewing' and p_state in ('planned','rejected')) or (r.state='planned' and p_state in ('supported','rejected'))) then raise exception 'Invalid transition' using errcode='22023'; end if;
  if p_state='supported' then
    perform s.source_id from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=p_source_id and s.state='active' for share of s;
    if not found then raise exception 'Registered active source required' using errcode='22023'; end if;
  elsif p_source_id is not null then raise exception 'Unexpected source' using errcode='22023'; end if;
  old_value := notice_private.request_dto(r,owner_id);
  update notice_private.source_requests set state=p_state,public_reason=p_public_reason,source_id=p_source_id where request_id=r.request_id returning * into r;
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value)
    values(owner_id,'review_request',r.request_id::text,p_public_reason,old_value,notice_private.request_dto(r,owner_id));
  return notice_private.request_dto(r,owner_id,true);
end;
$$;
create function public.manage_notice_source(p_source_id text,p_display_name text,p_public_url text,p_description text,p_category text,p_state text,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_manager(); s public.notice_sources; old_value jsonb;
begin
  p_display_name := notice_private.valid_text(p_display_name,120); p_description := notice_private.valid_text(p_description,300,false,true);
  p_category := notice_private.valid_text(p_category,80); p_reason := notice_private.valid_text(p_reason,500,true,true);
  if p_state is null or p_state not in ('active','paused','retired') or (p_public_url is not null and notice_private.safe_http_url(p_public_url) is null) then raise exception 'Invalid metadata' using errcode='22023'; end if;
  select * into s from public.notice_sources where source_id=p_source_id for update;
  if s.source_id is null then raise exception 'Source missing' using errcode='P0002'; end if;
  if p_state='active' and not exists(select 1 from notice_private.collectors where source_id=p_source_id) then raise exception 'Collector registration required' using errcode='22023'; end if;
  old_value := notice_private.source_dto(s);
  update public.notice_sources set display_name=p_display_name,public_url=p_public_url,description=p_description,category=p_category,state=p_state where source_id=p_source_id returning * into s;
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value) values(owner_id,'source_metadata',p_source_id,p_reason,old_value,notice_private.source_dto(s));
  return notice_private.source_dto(s);
end;
$$;
create function public.get_notice_default_sources() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform notice_private.require_manager();
  return coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
end;
$$;
create function public.set_notice_default_sources(p_source_ids text[],p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid := notice_private.require_manager(); old_value jsonb; result jsonb;
begin
  p_reason := notice_private.valid_text(p_reason,500,true,true);
  if p_source_ids is null or cardinality(p_source_ids)>50 or exists(select 1 from unnest(p_source_ids) id where id is null)
    or cardinality(p_source_ids)<>(select count(distinct id) from unnest(p_source_ids) id) then raise exception 'Invalid defaults' using errcode='22023'; end if;
  perform singleton from notice_private.settings where singleton for update;
  perform s.source_id from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=any(p_source_ids) and s.state='active' order by s.source_id for share of s;
  if (select count(*) from public.notice_sources s join notice_private.collectors c using(source_id) where s.source_id=any(p_source_ids) and s.state='active')<>cardinality(p_source_ids) then raise exception 'Active registered defaults required' using errcode='22023'; end if;
  old_value := coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
  delete from notice_private.default_sources;
  insert into notice_private.default_sources select id from unnest(p_source_ids) id;
  result := coalesce((select jsonb_agg(source_id order by source_id) from notice_private.default_sources),'[]'::jsonb);
  insert into notice_private.source_audit(actor_id,action,subject,reason,before_value,after_value) values(owner_id,'defaults','new_accounts',p_reason,old_value,result);
  return result;
end;
$$;
-- Public requests/history survive withdrawal with personal linkage removed now.
create or replace function notice_private.withdraw_preferences() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.lifecycle='withdrawn' and old.lifecycle is distinct from new.lifecycle then
    delete from notice_private.subscriptions where account_id=new.account_id;
    delete from notice_private.subscription_initializations where account_id=new.account_id;
    delete from notice_private.write_windows where account_id=new.account_id;
    update notice_private.source_requests set requester_id=null where requester_id=new.account_id;
    update notice_private.source_audit set actor_id=null where actor_id=new.account_id;
  end if;
  return new;
end;
$$;
revoke all on all functions in schema notice_private from public,anon,authenticated;
revoke all on function public.my_notice_access(),public.create_notice_source_request(text,text,text,text),public.list_notice_source_requests(integer,integer,boolean),public.cancel_my_notice_source_request(uuid),public.review_notice_source_request(uuid,text,text,text),public.manage_notice_source(text,text,text,text,text,text,text),public.get_notice_default_sources(),public.set_notice_default_sources(text[],text) from public,anon,authenticated;
grant execute on function public.my_notice_access(),public.create_notice_source_request(text,text,text,text),public.list_notice_source_requests(integer,integer,boolean),public.cancel_my_notice_source_request(uuid),public.review_notice_source_request(uuid,text,text,text),public.manage_notice_source(text,text,text,text,text,text,text),public.get_notice_default_sources(),public.set_notice_default_sources(text[],text) to authenticated;
commit;
