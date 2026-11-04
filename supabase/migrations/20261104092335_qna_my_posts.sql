begin;

-- The underlying archive is private. This RPC exposes only the caller's visible
-- list summaries, using the same visibility rules as the public archive.
create function public.list_my_qna_posts(p_view text, p_page integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  owner_id uuid := auth_private.active_account_id();
  page_size constant integer := 20;
begin
  if owner_id is null then
    raise exception 'Active account required' using errcode = '42501';
  end if;
  if p_view is null or p_view not in ('questions', 'answers')
    or p_page is null or p_page not between 1 and 10000 then
    raise exception 'Invalid post list' using errcode = '22023';
  end if;

  return (
    with selected as materialized (
      select post_id, question_id, answer_id, title, excerpt, created_at
      from (
        select q.question_id as post_id, q.question_id, null::uuid as answer_id,
          q.title, left(q.body, 240) as excerpt, q.created_at
        from qna_private.questions q
        where p_view = 'questions' and q.author_account_id = owner_id
          and qna_private.question_visible(q.question_id)
        union all
        select a.answer_id, a.question_id, a.answer_id, q.title, left(a.body, 240), a.created_at
        from qna_private.answers a join qna_private.questions q using (question_id)
        where p_view = 'answers' and a.author_account_id = owner_id
          and qna_private.answer_visible(a.answer_id)
      ) as authored
      order by created_at desc, post_id desc
      limit page_size + 1 offset (p_page - 1) * page_size
    ), page as (
      select * from selected order by created_at desc, post_id desc limit page_size
    )
    select jsonb_build_object(
      'posts', coalesce(jsonb_agg(jsonb_build_object(
        'question_id', question_id, 'answer_id', answer_id, 'title', title,
        'excerpt', excerpt, 'created_at', created_at
      ) order by created_at desc, post_id desc), '[]'::jsonb),
      'page', p_page, 'page_size', page_size,
      'has_more', (select count(*) > page_size from selected)
    )
    from page
  );
end;
$$;

revoke all on function public.list_my_qna_posts(text, integer) from public, anon, authenticated, service_role;
grant execute on function public.list_my_qna_posts(text, integer) to authenticated;

commit;
