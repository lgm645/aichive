import type { SupabaseClient } from "@supabase/supabase-js";
import { answerTypes, QnaError, pageSize, type Answer, type DetailPage, type Question, type QuestionPage, type QuestionSummary,
  type RevisionState, type QuestionHistory, type AnswerHistory, type RevisionSnapshot, type AnswerDetail, type AnswerRevision, type HelpfulnessCounts, type CurrentnessSummary, type MyPostPage, type MyPostView } from "./public";
import type { PublicIdentity } from "../auth/public";
import { answerSort, categoryValue, normalizedText, pageNumber, publicId } from "./validation";

export type QnaClient = Pick<SupabaseClient, "rpc">;
function row(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new QnaError("unavailable");
  return value as Record<string, unknown>;
}
function string(value: unknown): string { if (typeof value !== "string") throw new QnaError("unavailable"); return value; }
function boolean(value: unknown): boolean { if (typeof value !== "boolean") throw new QnaError("unavailable"); return value; }
function integer(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > max) throw new QnaError("unavailable"); return value;
}
function date(value: unknown): string { const v = string(value); if (!Number.isFinite(Date.parse(v))) throw new QnaError("unavailable"); return v; }
function identity(value: unknown): PublicIdentity {
  const a = row(value);
  if (typeof a.cohort !== "number" || !Number.isInteger(a.cohort) || a.cohort < 1) throw new QnaError("unavailable");
  return { nickname: string(a.nickname), cohort: a.cohort, withdrawn: boolean(a.withdrawn) };
}
function revisionState(value: Record<string, unknown>): RevisionState {
  const revision_number = integer(value.revision_number, 2147483647), edited_at = value.edited_at === null ? null : date(value.edited_at);
  if (!revision_number || (revision_number === 1) !== (edited_at === null)) throw new QnaError("unavailable");
  return { revision_id: publicId(value.revision_id), revision_number, edited_at };
}
export function summaryDTO(value: unknown): QuestionSummary {
  const q = row(value);
  return { question_id: publicId(q.question_id), title: string(q.title), excerpt: string(q.excerpt), category: categoryValue(q.category),
    author: identity(q.author), created_at: date(q.created_at), is_mine: boolean(q.is_mine), answer_count: integer(q.answer_count), has_replies: boolean(q.has_replies), ...revisionState(q) };
}
export function questionDTO(value: unknown): Question {
  const q = row(value), { excerpt: _excerpt, ...summary } = summaryDTO({ ...q, excerpt: "" });
  return { ...summary, body: string(q.body) };
}
export function answerDTO(value: unknown): Answer {
  const a = row(value);
  if (typeof a.answer_type !== "string" || !Object.hasOwn(answerTypes, a.answer_type)) throw new QnaError("unavailable");
  const type = a.answer_type as Answer["answer_type"], has_evidence = boolean(a.has_evidence);
  const source_description = a.source_description === null ? null : string(a.source_description);
  const experience_period = a.experience_period === null ? null : string(a.experience_period);
  if ((type === "official" && (!has_evidence || !source_description || experience_period !== null))
    || (type === "experience" && (has_evidence || !experience_period || source_description !== null))
    || (type === "opinion" && (has_evidence || source_description !== null || experience_period !== null))) throw new QnaError("unavailable");
  const my_helpfulness = a.my_helpfulness;
  if (my_helpfulness !== null && my_helpfulness !== "helpful" && my_helpfulness !== "not_helpful") throw new QnaError("unavailable");
  const helpfulness_token = a.helpfulness_token === null ? null : publicId(a.helpfulness_token), is_mine = boolean(a.is_mine);
  if ((my_helpfulness !== null && !helpfulness_token) || (is_mine && (my_helpfulness !== null || helpfulness_token !== null))) throw new QnaError("unavailable");
  return { answer_id: publicId(a.answer_id), question_id: publicId(a.question_id), body: string(a.body), answer_type: type,
    source_description, experience_period, has_evidence, author: identity(a.author), created_at: date(a.created_at), is_mine,
    ...revisionState(a), ...helpfulnessCounts(a), currentness: currentnessDTO(a.currentness), my_helpfulness, helpfulness_token };
}
export function currentnessDTO(value: unknown): CurrentnessSummary {
  const r = row(value), nullableDate = (v: unknown) => v === null ? null : date(v);
  const counts = { valid_count: integer(r.valid_count), changed_count: integer(r.changed_count), inaccurate_count: integer(r.inaccurate_count) };
  const dates = { valid_latest_at: nullableDate(r.valid_latest_at), changed_latest_at: nullableDate(r.changed_latest_at), inaccurate_latest_at: nullableDate(r.inaccurate_latest_at),
    first_changed_report_at: nullableDate(r.first_changed_report_at), last_changed_report_at: nullableDate(r.last_changed_report_at) };
  for (const status of ["valid", "changed", "inaccurate"] as const) if ((counts[`${status}_count`] === 0) !== (dates[`${status}_latest_at`] === null)) throw new QnaError("unavailable");
  if ((dates.first_changed_report_at === null) !== (dates.last_changed_report_at === null)
    || (dates.first_changed_report_at && dates.last_changed_report_at && Date.parse(dates.first_changed_report_at) > Date.parse(dates.last_changed_report_at))
    || (dates.changed_latest_at && (!dates.last_changed_report_at || Date.parse(dates.changed_latest_at) > Date.parse(dates.last_changed_report_at)))) throw new QnaError("unavailable");
  return { ...counts, ...dates };
}
function helpfulnessCounts(value: Record<string, unknown>): HelpfulnessCounts {
  return { helpful_count: integer(value.helpful_count), not_helpful_count: integer(value.not_helpful_count) };
}
export async function qnaRPC(client: QnaClient, name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new QnaError(error.code === "22023" || error.code === "22P02" ? "invalid_input" : error.code === "P0001" ? "rate_limited"
    : error.code === "P0002" ? "not_found" : error.code === "42501" ? "forbidden" : error.code === "40001" ? "conflict"
    : error.code === "P1701" ? "topic_confirmation_required" : error.code === "P1702" ? "has_answers" : error.code === "P2101" ? "question_locked" : error.code === "P2501" ? "hidden" : "unavailable");
  if (data && typeof data === "object" && !Array.isArray(data) && (data as Record<string, unknown>).hidden === true) {
    const value = data as Record<string, unknown>;
    const key = value.kind === "question" ? "question_id" : value.kind === "answer" ? "answer_id" : null;
    if (!key || Object.keys(value).some(k => !["hidden", "kind", key].includes(k))) throw new QnaError("unavailable");
    publicId(value[key]);
    throw new QnaError("hidden");
  }
  return data as unknown;
}
function pagination(value: Record<string, unknown>) {
  const page = integer(value.page, 10000), page_size = integer(value.page_size, 50);
  if (!page || !page_size) throw new QnaError("unavailable");
  return { page, page_size, has_more: boolean(value.has_more) };
}
export async function listQuestions(client: QnaClient, input: { q?: unknown; category?: unknown; page?: unknown } = {}): Promise<QuestionPage> {
  const p_query = normalizedText(input.q ?? "", 100, true, false), p_category = input.category === undefined || input.category === "" ? null : categoryValue(input.category);
  const data = row(await qnaRPC(client, "list_public_qna", { p_query, p_category, p_page: pageNumber(input.page), p_limit: pageSize }));
  if (!Array.isArray(data.questions) || data.questions.length > pageSize) throw new QnaError("unavailable");
  return { questions: data.questions.map(summaryDTO), ...pagination(data) };
}
export async function listMyPosts(client: QnaClient, view: MyPostView, page?: unknown): Promise<MyPostPage> {
  const p_page = pageNumber(page);
  const data = row(await qnaRPC(client, "list_my_qna_posts", { p_view: view, p_page }));
  const pages = pagination(data);
  if (pages.page !== p_page || pages.page_size !== pageSize || !Array.isArray(data.posts) || data.posts.length > pageSize) {
    throw new QnaError("unavailable");
  }
  const posts = data.posts.map(value => {
    const post = row(value);
    if (view === "questions" && post.answer_id !== null) throw new QnaError("unavailable");
    return {
      question_id: publicId(post.question_id),
      answer_id: view === "answers" ? publicId(post.answer_id) : null,
      title: string(post.title), excerpt: string(post.excerpt), created_at: date(post.created_at),
    };
  });
  return { posts, ...pages };
}
export async function questionDetail(client: QnaClient, id: unknown, page?: unknown, sort?: unknown): Promise<DetailPage> {
  const p_sort = answerSort(sort);
  const data = row(await qnaRPC(client, "get_public_qna", { p_question_id: publicId(id), p_answer_page: pageNumber(page), p_limit: pageSize, p_sort }));
  if (data.question === null) throw new QnaError("not_found");
  if (!Array.isArray(data.answers) || data.answers.length > pageSize) throw new QnaError("unavailable");
  const question = questionDTO(data.question), answers = data.answers.map(answerDTO);
  const acceptance_token = data.acceptance_token === null ? null : publicId(data.acceptance_token);
  const accepted = data.accepted_answer === null ? null : row(data.accepted_answer);
  const accepted_answer = accepted === null ? null : { ...answerDTO(accepted), accepted_revision_id: publicId(accepted.accepted_revision_id),
    accepted_at: date(accepted.accepted_at), changed_since_acceptance: boolean(accepted.changed_since_acceptance) };
  if (answers.some(a => a.question_id !== question.question_id || a.answer_id === accepted_answer?.answer_id)
    || new Set(answers.map(a => a.answer_id)).size !== answers.length || (accepted_answer && (accepted_answer.question_id !== question.question_id
      || !acceptance_token || accepted_answer.changed_since_acceptance !== (accepted_answer.revision_id !== accepted_answer.accepted_revision_id)))) throw new QnaError("unavailable");
  const pages = pagination(data); if (pages.page_size !== pageSize || data.sort !== p_sort) throw new QnaError("unavailable");
  return { question, answers, accepted_answer, acceptance_token, ...pages, sort: p_sort };
}

export async function answerRevision(client: QnaClient, id: unknown, questionId: unknown, revisionId: unknown): Promise<AnswerRevision> {
  const p_answer_id = publicId(id), p_revision_id = publicId(revisionId);
  const value = await qnaRPC(client, "get_qna_answer_revision", { p_answer_id, p_revision_id });
  if (value === null) throw new QnaError("not_found");
  const r = row(value), revision_at = date(r.revision_at), is_current = boolean(r.is_current);
  const a = answerDTO({ ...r, created_at: revision_at, is_mine: false, edited_at: r.revision_number === 1 ? null : revision_at, my_helpfulness: null, helpfulness_token: null });
  if (a.answer_id !== p_answer_id || a.question_id !== publicId(questionId) || a.revision_id !== p_revision_id) throw new QnaError("not_found");
  return { answer_id: a.answer_id, question_id: a.question_id, revision_id: a.revision_id, revision_number: a.revision_number, revision_at, is_current,
    body: a.body, answer_type: a.answer_type, source_description: a.source_description, experience_period: a.experience_period, has_evidence: a.has_evidence, author: a.author, ...helpfulnessCounts(r), currentness: a.currentness };
}

export async function answerDetail(client: QnaClient, id: unknown, questionId?: unknown, sort?: unknown): Promise<AnswerDetail> {
  const data = await qnaRPC(client, "get_public_qna_answer", { p_answer_id: publicId(id), p_sort: answerSort(sort) });
  if (data === null) throw new QnaError("not_found");
  const answer = answerDTO(data);
  if (questionId !== undefined && answer.question_id !== publicId(questionId)) throw new QnaError("not_found");
  const answer_page = integer(row(data).answer_page);
  if (!answer_page) throw new QnaError("unavailable");
  return { ...answer, answer_page };
}
function snapshot(value: Record<string, unknown>, current: string): RevisionSnapshot {
  const revision_id = publicId(value.revision_id), revision_number = integer(value.revision_number, 2147483647), is_current = boolean(value.is_current);
  if (!revision_number || is_current !== (revision_id === current)) throw new QnaError("unavailable");
  return { revision_id, revision_number, revision_at: date(value.revision_at), is_current, author: identity(value.author) };
}
function historyBase(value: unknown) {
  if (value === null) throw new QnaError("not_found");
  const data = row(value), pages = pagination(data);
  if (pages.page_size !== pageSize || !Array.isArray(data.revisions) || data.revisions.length > pageSize) throw new QnaError("unavailable");
  return { question_id: publicId(data.question_id), created_at: date(data.created_at), current_revision_id: publicId(data.current_revision_id),
    raw: data.revisions.map(row), data, ...pages };
}
function orderedHistory(revisions: RevisionSnapshot[]) {
  if (new Set(revisions.map(r => r.revision_id)).size !== revisions.length
    || revisions.some((r, i) => i > 0 && r.revision_number >= revisions[i - 1].revision_number)) throw new QnaError("unavailable");
}
export async function questionHistory(client: QnaClient, id: unknown, page?: unknown): Promise<QuestionHistory> {
  const p_question_id = publicId(id), { raw, data: _data, ...base } = historyBase(await qnaRPC(client, "get_qna_question_history", { p_question_id, p_page: pageNumber(page), p_limit: pageSize }));
  if (base.question_id !== p_question_id) throw new QnaError("unavailable");
  const revisions = raw.map(r => ({ ...snapshot(r, base.current_revision_id), question_id: publicId(r.question_id), title: string(r.title), body: string(r.body), category: categoryValue(r.category) }));
  if (revisions.some(r => r.question_id !== p_question_id)) throw new QnaError("unavailable");
  orderedHistory(revisions); return { ...base, revisions };
}
export async function answerHistory(client: QnaClient, id: unknown, questionId: unknown, page?: unknown): Promise<AnswerHistory> {
  const p_answer_id = publicId(id), { raw, data, ...base } = historyBase(await qnaRPC(client, "get_qna_answer_history", { p_answer_id, p_page: pageNumber(page), p_limit: pageSize }));
  if (base.question_id !== publicId(questionId) || publicId(data.answer_id) !== p_answer_id) throw new QnaError("not_found");
  const revisions = raw.map(r => {
    const state = snapshot(r, base.current_revision_id);
    const parsed = answerDTO({ ...r, created_at: base.created_at, is_mine: false, edited_at: state.revision_number === 1 ? null : state.revision_at, my_helpfulness: null, helpfulness_token: null });
    return { ...state, answer_id: parsed.answer_id, question_id: parsed.question_id, body: parsed.body, answer_type: parsed.answer_type,
      source_description: parsed.source_description, experience_period: parsed.experience_period, has_evidence: parsed.has_evidence, ...helpfulnessCounts(r), currentness: parsed.currentness };
  });
  if (revisions.some(r => r.answer_id !== p_answer_id || r.question_id !== base.question_id)) throw new QnaError("unavailable");
  orderedHistory(revisions); return { ...base, answer_id: p_answer_id, revisions };
}
