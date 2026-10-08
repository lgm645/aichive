-- Forward foundation over the same legacy notice table. Never move/rekey notices.
begin;
create schema notice_private;
revoke all on schema notice_private from public,anon,authenticated;

-- Fresh Supabase stacks have Auth/Q&A but may not have legacy bootstrap yet.
-- IF NOT EXISTS preserves every existing column/value and ingestion contract.
create table if not exists public.notices (
  id text primary key, source_id text not null, source_name text not null,
  category text not null, title text not null, url text not null, author text,
  published_at timestamptz, published_date date,
  has_attachment boolean not null default false, is_fixed boolean not null default false,
  views integer, summary text, external_id text not null,
  scraped_at timestamptz not null default now(), first_seen_at timestamptz not null default now()
);
create table if not exists public.app_meta (key text primary key,value timestamptz not null default now());
insert into public.app_meta(key,value) values('last_refresh','epoch') on conflict(key) do nothing;

create table public.notice_sources (
  source_id text primary key,
  display_name text not null,
  public_url text,
  description text not null default '',
  category text not null,
  state text not null default 'active' check(state in ('active','paused','retired')),
  display_order integer not null default 100
);
insert into public.notice_sources(source_id,display_name,public_url,category,display_order) values
 ('cse','경북대 컴퓨터학부','https://cse.knu.ac.kr/bbs/board.php?bo_table=sub6_1_a&lang=kor','소식',50),
 ('startup','경북대 창업지원단','https://startup.knu.ac.kr/bbs/board.php?bo_table=noti2','혜택',60),
 ('knu-main','경북대학교 공지사항','https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/list.action?bbs_cde=1&menu_idx=67','소식',10),
 ('knu-haksa','경북대학교 학사공지','https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42','학사',20),
 ('see','경북대 전자공학부','https://see.knu.ac.kr/content/board/notice.html','소식',30),
 ('seeai','경북대 전자공학부 인공지능전공','https://home.knu.ac.kr/HOME/seeai/sub.htm?nav_code=see1667180581','소식',40),
 ('volunteer','경북대 자원봉사센터','https://home.knu.ac.kr/HOME/volunteer/sub.htm?nav_code=vol1623744108','혜택',70),
 ('knussw','경북대 장학복지제도','https://home.knu.ac.kr/HOME/knussw/sub.htm?nav_code=knu1619416593','혜택',80),
 ('aic','경북대 인공지능혁신융합대학사업단','https://home.knu.ac.kr/HOME/aic/sub.htm?nav_code=aic1635293208','소식',90),
 ('library','경북대 도서관','https://kudos.knu.ac.kr/pages/sub.htm?nav_code=kud1641347165','소식',100),
 ('kosaf','한국장학재단','https://www.kosaf.go.kr/ko/notice.do?pg=PTKONotice_List&naviParam=DN,08,01,00','혜택',110);
-- Unknown historic source namespaces remain discoverable archives; no guessed URL/config.
insert into public.notice_sources(source_id,display_name,category,state)
 select source_id,min(source_name),min(category),'retired' from public.notices group by source_id
 on conflict(source_id) do nothing;
alter table public.notices add constraint notices_registered_source_fk
 foreign key(source_id) references public.notice_sources on delete restrict;
create index if not exists notices_source_idx on public.notices(source_id);
create index notices_feed_order on public.notices((coalesce(published_at,first_seen_at)) desc,id desc);
create index notices_source_feed_order on public.notices(source_id,(coalesce(published_at,first_seen_at)) desc,id desc);

-- This registry attests repository collector registration, never user metadata URLs.
create table notice_private.collectors (
  source_id text primary key references public.notice_sources on delete restrict
);
insert into notice_private.collectors(source_id) select source_id from public.notice_sources where state='active';
create table notice_private.settings (
  singleton boolean primary key default true check(singleton),
  subscription_changes_per_minute integer not null default 60 check(subscription_changes_per_minute between 10 and 600),
  requests_per_minute integer not null default 3 check(requests_per_minute between 1 and 30)
);
insert into notice_private.settings default values;
create table notice_private.default_sources (
  source_id text primary key references public.notice_sources on delete restrict
);
insert into notice_private.default_sources values('knu-main'),('knu-haksa'),('see'),('seeai');
create table notice_private.subscription_initializations (
  account_id uuid primary key references auth_private.accounts on delete cascade,
  initialized_at timestamptz not null default now()
);
create table notice_private.subscriptions (
  account_id uuid not null references auth_private.accounts on delete cascade,
  source_id text not null references public.notice_sources on delete restrict,
  subscribed_at timestamptz not null default now(),
  primary key(account_id,source_id)
);
create index notice_subscriptions_source_account on notice_private.subscriptions(source_id,account_id);
create table notice_private.write_windows (
  account_id uuid not null references auth_private.accounts on delete cascade,
  operation text not null check(operation in ('subscription','request')),
  started_at timestamptz not null default clock_timestamp(),
  used integer not null check(used>=0),
  primary key(account_id,operation)
);
-- Existing accounts have no notice preference history; never retrofit automatic choices.
insert into notice_private.subscription_initializations(account_id)
 select account_id from auth_private.accounts where lifecycle='active';

create function notice_private.initialize_account() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.lifecycle<>'active' then return new; end if;
  perform 1 from notice_private.settings where singleton for share;
  perform s.source_id from public.notice_sources s join notice_private.default_sources d using(source_id)
    where s.state='active' order by s.source_id for share of s;
  insert into notice_private.subscription_initializations(account_id) values(new.account_id);
  insert into notice_private.subscriptions(account_id,source_id)
    select new.account_id,s.source_id from public.notice_sources s join notice_private.default_sources d using(source_id)
    where s.state='active';
  return new;
end;
$$;
create trigger notice_initialize_new_account after insert on auth_private.accounts
 for each row execute function notice_private.initialize_account();

create function notice_private.withdraw_preferences() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.lifecycle='withdrawn' and old.lifecycle is distinct from new.lifecycle then
    delete from notice_private.subscriptions where account_id=new.account_id;
    delete from notice_private.subscription_initializations where account_id=new.account_id;
    delete from notice_private.write_windows where account_id=new.account_id;
  end if;
  return new;
end;
$$;
create trigger notice_withdraw_preferences after update of lifecycle on auth_private.accounts
 for each row execute function notice_private.withdraw_preferences();

create function notice_private.require_account() returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  perform public.ensure_my_account();
  select a.account_id into result from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    where a.auth_user_id=auth.uid() and a.lifecycle='active' and u.email_confirmed_at is not null for update of a;
  if result is null then raise exception 'Active account required' using errcode='42501'; end if;
  return result;
end;
$$;
create function notice_private.claim_write(p_account_id uuid,p_operation text) returns void
language plpgsql security definer set search_path='' as $$
declare maximum integer; current_window notice_private.write_windows;
begin
  select case when p_operation='subscription' then subscription_changes_per_minute else requests_per_minute end
    into maximum from notice_private.settings where singleton;
  insert into notice_private.write_windows(account_id,operation,used) values(p_account_id,p_operation,0) on conflict do nothing;
  select * into current_window from notice_private.write_windows where account_id=p_account_id and operation=p_operation for update;
  if current_window.started_at<=clock_timestamp()-interval '1 minute' then
    update notice_private.write_windows set started_at=clock_timestamp(),used=1 where account_id=p_account_id and operation=p_operation;
  elsif current_window.used>=maximum then raise exception 'Try later' using errcode='P0001';
  else update notice_private.write_windows set used=used+1 where account_id=p_account_id and operation=p_operation;
  end if;
end;
$$;

alter table public.notice_sources enable row level security;
alter table public.notices enable row level security;
alter table public.app_meta enable row level security;
alter table notice_private.collectors enable row level security;
alter table notice_private.settings enable row level security;
alter table notice_private.default_sources enable row level security;
alter table notice_private.subscription_initializations enable row level security;
alter table notice_private.subscriptions enable row level security;
alter table notice_private.write_windows enable row level security;
-- Reads use explicit DTO RPCs; direct grants cannot expose raw scrape/account data.
revoke all on public.notice_sources,public.notices,public.app_meta from public,anon,authenticated;
revoke all on all tables in schema notice_private from public,anon,authenticated;
revoke all on all functions in schema notice_private from public,anon,authenticated;
commit;
