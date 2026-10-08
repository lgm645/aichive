begin;

create function public.my_qna_access() returns text
language sql stable security definer set search_path='' as $$
  select coalesce((select case when a.lifecycle<>'active' then 'withdrawn'
    when r.restricted is distinct from false then 'restricted'
    when v.state='revoked' then 'revoked'
    when v.state is distinct from 'verified' or v.verified_cohort is null then 'unverified'
    when p.nickname is null then 'profile_required' else 'eligible' end
    from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
    left join auth_private.member_verifications v using(account_id)
    left join auth_private.operational_restrictions r using(account_id)
    left join public.account_profiles p using(account_id)
    where a.auth_user_id=auth.uid() and u.email_confirmed_at is not null),'guest');
$$;

create function public.qna_limits() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('title_max',title_max,'body_max',body_max) from qna_private.settings where singleton;
$$;

create function qna_private.consume_write(p_account_id uuid,p_operation text) returns void
language plpgsql set search_path='' as $$
declare s qna_private.settings; w qna_private.write_windows; maximum integer; moment timestamptz:=clock_timestamp();
begin
  select * into strict s from qna_private.settings where singleton;
  maximum:=case p_operation when 'question' then s.questions_per_window when 'answer' then s.answers_per_window when 'upload' then s.uploads_per_window end;
  if maximum is null then raise exception 'Invalid operation' using errcode='22023'; end if;
  -- qna_writer_identity already locks this account, including direct RPC calls.
  select * into w from qna_private.write_windows where account_id=p_account_id and operation=p_operation for update;
  if not found then
    insert into qna_private.write_windows values(p_account_id,p_operation,moment,1);
  elsif w.started_at+make_interval(secs=>s.window_seconds)<=moment then
    update qna_private.write_windows set started_at=moment,writes=1 where account_id=p_account_id and operation=p_operation;
  elsif w.writes>=maximum then
    raise exception 'Write rate limited' using errcode='P0001';
  else
    update qna_private.write_windows set writes=writes+1 where account_id=p_account_id and operation=p_operation;
  end if;
end;
$$;

create function public.create_qna_question(p_title text,p_body text,p_category text) returns uuid
language plpgsql security definer set search_path='' as $$
declare writer record; s qna_private.settings; title text; body text; id uuid;
begin
  select * into writer from auth_private.qna_writer_identity();
  select * into strict s from qna_private.settings where singleton;
  if p_title is null or char_length(p_title)>s.title_max*4+32 or p_body is null or char_length(p_body)>s.body_max*4+32
    or p_category is null or p_category not in ('academic','courses','scholarships','campus','other') then
    raise exception 'Invalid question' using errcode='22023'; end if;
  title:=qna_private.normalized_text(p_title,true); body:=qna_private.normalized_text(p_body);
  if char_length(title) not between 1 and s.title_max or char_length(body) not between 1 and s.body_max then
    raise exception 'Invalid question' using errcode='22023'; end if;
  perform qna_private.consume_write(writer.account_id,'question');
  insert into qna_private.questions(author_account_id,author_nickname,author_cohort,title,body,category)
    values(writer.account_id,writer.nickname,writer.cohort,title,body,p_category) returning question_id into id;
  perform auth_private.retain_qna_attribution(writer.account_id,writer.nickname);
  return id;
end;
$$;

revoke all on function qna_private.consume_write(uuid,text) from public,anon,authenticated;
revoke all on function public.my_qna_access(),public.create_qna_question(text,text,text) from public,anon,authenticated;
grant execute on function public.my_qna_access(),public.create_qna_question(text,text,text) to authenticated;
revoke all on function public.qna_limits() from public,anon,authenticated;
grant execute on function public.qna_limits() to anon,authenticated;

commit;
