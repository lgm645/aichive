begin;

-- Existing publication dates, IDs and author snapshots are untouched.
alter table qna_private.questions
  add column revision_id uuid not null default gen_random_uuid(),
  add column revision_number integer not null default 1 check(revision_number>0),
  add column edited_at timestamptz,
  add column first_answer_at timestamptz;
alter table qna_private.answers
  add column revision_id uuid not null default gen_random_uuid(),
  add column revision_number integer not null default 1 check(revision_number>0),
  add column edited_at timestamptz;
update qna_private.questions q set first_answer_at=(select min(a.created_at) from qna_private.answers a where a.question_id=q.question_id);

create table qna_private.question_revisions (
  revision_id uuid primary key,
  question_id uuid not null references qna_private.questions(question_id) on delete cascade,
  revision_number integer not null check(revision_number>0),
  revision_at timestamptz not null,
  author_nickname text not null check(auth_private.valid_nickname(author_nickname)),
  author_cohort integer not null check(author_cohort>0),
  title text not null check(char_length(title) between 1 and 160 and title=qna_private.normalized_text(title,true)),
  body text not null check(char_length(body) between 1 and 20000 and body=qna_private.normalized_text(body)),
  category text not null check(category in ('academic','courses','scholarships','campus','other')),
  unique(question_id,revision_number), unique(question_id,revision_id)
);
create table qna_private.answer_revisions (
  revision_id uuid primary key,
  answer_id uuid not null references qna_private.answers(answer_id) on delete cascade,
  revision_number integer not null check(revision_number>0),
  revision_at timestamptz not null,
  author_nickname text not null check(auth_private.valid_nickname(author_nickname)),
  author_cohort integer not null check(author_cohort>0),
  body text not null check(char_length(body) between 1 and 20000 and body=qna_private.normalized_text(body)),
  answer_type text not null check(answer_type in ('official','experience','opinion')),
  source_description text check(char_length(source_description) between 1 and 300 and source_description=qna_private.normalized_text(source_description,true)),
  experience_period text check(char_length(experience_period) between 1 and 80 and experience_period=qna_private.normalized_text(experience_period,true)),
  evidence_upload_id uuid references qna_private.evidence_uploads(upload_id) on delete restrict,
  unique(answer_id,revision_number), unique(answer_id,revision_id),
  check((answer_type='official' and source_description is not null and evidence_upload_id is not null and experience_period is null)
    or (answer_type='experience' and experience_period is not null and source_description is null and evidence_upload_id is null)
    or (answer_type='opinion' and source_description is null and experience_period is null and evidence_upload_id is null))
);
create index qna_revision_evidence on qna_private.answer_revisions(evidence_upload_id) where evidence_upload_id is not null;

insert into qna_private.question_revisions
  select revision_id,question_id,1,created_at,author_nickname,author_cohort,title,body,category from qna_private.questions;
insert into qna_private.answer_revisions
  select revision_id,answer_id,1,created_at,author_nickname,author_cohort,body,answer_type,source_description,experience_period,evidence_upload_id from qna_private.answers;

-- Deferred cyclic references allow the snapshot trigger to complete atomically.
alter table qna_private.questions add constraint qna_question_current_revision
  foreign key(question_id,revision_id) references qna_private.question_revisions(question_id,revision_id) deferrable initially deferred;
alter table qna_private.answers add constraint qna_answer_current_revision
  foreign key(answer_id,revision_id) references qna_private.answer_revisions(answer_id,revision_id) deferrable initially deferred;

-- An unanswered question can have unpublished upload slots. Preserve these as
-- private detached artifacts so in-flight failure compensation can abandon them.
alter table qna_private.evidence_uploads alter column question_id drop not null;
alter table qna_private.evidence_uploads drop constraint evidence_uploads_question_id_fkey;
alter table qna_private.evidence_uploads add constraint evidence_uploads_question_id_fkey
  foreign key(question_id) references qna_private.questions(question_id) on delete set null;

create function qna_private.prepare_question_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.revision_id:=gen_random_uuid(); new.revision_number:=1; new.edited_at:=null;
  else
    if old.first_answer_at is not null and new.first_answer_at is distinct from old.first_answer_at then
      raise exception 'Immutable first answer event' using errcode='42501'; end if;
    if row(new.question_id,new.author_account_id,new.author_nickname,new.author_cohort,new.created_at)
      is distinct from row(old.question_id,old.author_account_id,old.author_nickname,old.author_cohort,old.created_at) then
      raise exception 'Immutable archive identity' using errcode='42501'; end if;
    if row(new.title,new.body,new.category) is distinct from row(old.title,old.body,old.category) then
      new.revision_id:=gen_random_uuid(); new.revision_number:=old.revision_number+1; new.edited_at:=clock_timestamp();
    else
      new.revision_id:=old.revision_id; new.revision_number:=old.revision_number; new.edited_at:=old.edited_at;
    end if;
  end if;
  return new;
end;
$$;
create function qna_private.prepare_answer_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.revision_id:=gen_random_uuid(); new.revision_number:=1; new.edited_at:=null;
  else
    if row(new.answer_id,new.question_id,new.author_account_id,new.author_nickname,new.author_cohort,new.created_at)
      is distinct from row(old.answer_id,old.question_id,old.author_account_id,old.author_nickname,old.author_cohort,old.created_at) then
      raise exception 'Immutable archive identity' using errcode='42501'; end if;
    if row(new.body,new.answer_type,new.source_description,new.experience_period,new.evidence_upload_id)
      is distinct from row(old.body,old.answer_type,old.source_description,old.experience_period,old.evidence_upload_id) then
      new.revision_id:=gen_random_uuid(); new.revision_number:=old.revision_number+1; new.edited_at:=clock_timestamp();
    else
      new.revision_id:=old.revision_id; new.revision_number:=old.revision_number; new.edited_at:=old.edited_at;
    end if;
  end if;
  return new;
end;
$$;
create function qna_private.capture_question_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' or new.revision_id<>old.revision_id then
    insert into qna_private.question_revisions values(new.revision_id,new.question_id,new.revision_number,
      coalesce(new.edited_at,new.created_at),new.author_nickname,new.author_cohort,new.title,new.body,new.category);
  end if;
  return null;
end;
$$;
create function qna_private.capture_answer_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' or new.revision_id<>old.revision_id then
    insert into qna_private.answer_revisions values(new.revision_id,new.answer_id,new.revision_number,
      coalesce(new.edited_at,new.created_at),new.author_nickname,new.author_cohort,new.body,new.answer_type,
      new.source_description,new.experience_period,new.evidence_upload_id);
  end if;
  if tg_op='INSERT' then
    update qna_private.questions set first_answer_at=coalesce(first_answer_at,new.created_at) where question_id=new.question_id;
  end if;
  return null;
end;
$$;
create function qna_private.guard_revision_snapshot() returns trigger
language plpgsql set search_path='' as $$
begin
  -- Only parent deletion cascades may remove history. Ordinary users have no
  -- direct grants; no user moderation/privacy removal endpoint is introduced.
  if tg_op='DELETE' then
    if tg_table_name='question_revisions' then
      if not exists(select 1 from qna_private.questions where question_id=old.question_id) then return old; end if;
    else
      if not exists(select 1 from qna_private.answers where answer_id=old.answer_id) then return old; end if;
    end if;
  end if;
  raise exception 'Immutable revision' using errcode='42501';
end;
$$;
create trigger qna_question_prepare before insert or update on qna_private.questions for each row execute function qna_private.prepare_question_revision();
create trigger qna_answer_prepare before insert or update on qna_private.answers for each row execute function qna_private.prepare_answer_revision();
create trigger qna_question_capture after insert or update on qna_private.questions for each row execute function qna_private.capture_question_revision();
create trigger qna_answer_capture after insert or update on qna_private.answers for each row execute function qna_private.capture_answer_revision();
create trigger qna_question_snapshot_guard before update or delete on qna_private.question_revisions for each row execute function qna_private.guard_revision_snapshot();
create trigger qna_answer_snapshot_guard before update or delete on qna_private.answer_revisions for each row execute function qna_private.guard_revision_snapshot();

create or replace function qna_private.question_json(q qna_private.questions,withdrawn boolean,mine boolean,full_body boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('question_id',q.question_id,'title',q.title,'category',q.category,
    'author',qna_private.author_json(q.author_nickname,q.author_cohort,withdrawn),'created_at',q.created_at,'is_mine',mine,
    'revision_id',q.revision_id,'revision_number',q.revision_number,'edited_at',q.edited_at,'has_replies',q.first_answer_at is not null)
    || case when full_body then jsonb_build_object('body',q.body) else jsonb_build_object('excerpt',left(q.body,240)) end;
$$;
create or replace function qna_private.answer_json(a qna_private.answers,withdrawn boolean,mine boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('answer_id',a.answer_id,'question_id',a.question_id,'body',a.body,'answer_type',a.answer_type,
    'source_description',a.source_description,'experience_period',a.experience_period,'has_evidence',a.evidence_upload_id is not null,
    'author',qna_private.author_json(a.author_nickname,a.author_cohort,withdrawn),'created_at',a.created_at,'is_mine',mine,
    'revision_id',a.revision_id,'revision_number',a.revision_number,'edited_at',a.edited_at);
$$;

create or replace function public.qna_evidence_is_public(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from qna_private.evidence_uploads e
    join qna_private.answer_revisions r on r.evidence_upload_id=e.upload_id
    join qna_private.answers a using(answer_id) join qna_private.questions q on q.question_id=a.question_id
    where e.upload_id=case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p_name::uuid end
      and e.state='attached' and r.answer_type='official');
$$;

alter table qna_private.question_revisions enable row level security;
alter table qna_private.answer_revisions enable row level security;
revoke all on qna_private.question_revisions,qna_private.answer_revisions from public,anon,authenticated;
revoke all on function qna_private.prepare_question_revision(),qna_private.prepare_answer_revision(),
  qna_private.capture_question_revision(),qna_private.capture_answer_revision(),qna_private.guard_revision_snapshot() from public,anon,authenticated;

commit;
