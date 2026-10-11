begin;

-- A second check after the private download, before handing a body to Next.
-- This is NOT proof that transport started. The original durable permit still
-- fences hide until the server response closes (or proven worker shutdown).
create function public.revalidate_qna_evidence_delivery(p_permit_id uuid,p_worker_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare p qna_private.evidence_serving_permits;
begin
  select * into p from qna_private.evidence_serving_permits
    where permit_id=p_permit_id and worker_id=p_worker_id and finished_at is null for share;
  if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  if p.requester_account_id is not null then
    perform 1 from auth_private.accounts a join auth.users u on u.id=a.auth_user_id
      where a.account_id=p.requester_account_id and a.lifecycle='active' and u.email_confirmed_at is not null for share of a;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  if p.mode='moderator' then
    perform 1 from auth_private.account_capabilities where account_id=p.requester_account_id and capability='qna_moderator' for share;
    if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
  end if;
  perform 1 from qna_private.questions where question_id=p.question_id for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.answers where answer_id=p.answer_id and question_id=p.question_id for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.content_visibility where kind='question' and target_id=p.question_id for share;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.content_visibility where kind='answer' and target_id=p.answer_id for share;
  if not found or (p.mode='public' and not qna_private.answer_visible(p.answer_id)) then
    raise exception 'Evidence unavailable' using errcode='P0002'; end if;
  perform 1 from qna_private.answer_revisions r
    join qna_private.answers a on a.answer_id=r.answer_id
    join qna_private.evidence_uploads e on e.upload_id=r.evidence_upload_id
    join qna_private.evidence_object_map m on m.evidence_id=e.upload_id
    where r.answer_id=p.answer_id and r.revision_id=p.revision_id and r.answer_type='official'
      and e.upload_id=p.evidence_id and e.author_account_id=a.author_account_id and e.question_id=p.question_id
      and e.state='attached' and m.state='ready' and m.sha256 is not null and m.verified_at is not null;
  if not found then raise exception 'Evidence unavailable' using errcode='P0002'; end if;
end;
$$;
revoke all on function public.revalidate_qna_evidence_delivery(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.revalidate_qna_evidence_delivery(uuid,uuid) to service_role;

commit;
