import type { SupabaseClient } from "@supabase/supabase-js";
import { answerTypes, QnaError, pageSize, type Answer, type DetailPage, type Question, type QuestionPage, type QuestionSummary,
  type RevisionState, type QuestionHistory, type AnswerHistory, type RevisionSnapshot, type AnswerDetail } from "./public";
import type { PublicIdentity } from "../auth/public";
import { categoryValue, normalizedText, pageNumber, publicId } from "./validation";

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
  return { answer_id: publicId(a.answer_id), question_id: publicId(a.question_id), body: string(a.body), answer_type: type,
    source_description, experience_period, has_evidence, author: identity(a.author), created_at: date(a.created_at), is_mine: boolean(a.is_mine), ...revisionState(a) };
}
export async function qnaRPC(client: QnaClient, name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new QnaError(error.code === "22023" || error.code === "22P02" ? "invalid_input" : error.code === "P0001" ? "rate_limited"
    : error.code === "P0002" ? "not_found" : error.code === "42501" ? "forbidden" : error.code === "40001" ? "conflict"
    : error.code === "P1701" ? "topic_confirmation_required" : error.code === "P1702" ? "has_answers" : "unavailable");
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
export async function questionDetail(client: QnaClient, id: unknown, page?: unknown): Promise<DetailPage> {
  const data = row(await qnaRPC(client, "get_public_qna", { p_question_id: publicId(id), p_answer_page: pageNumber(page), p_limit: pageSize }));
  if (data.question === null) throw new QnaError("not_found");
  if (!Array.isArray(data.answers) || data.answers.length > pageSize) throw new QnaError("unavailable");
  const question = questionDTO(data.question), answers = data.answers.map(answerDTO);
  if (answers.some(a => a.question_id !== question.question_id)) throw new QnaError("unavailable");
  return { question, answers, ...pagination(data) };
}

export async function answerDetail(client: QnaClient, id: unknown, questionId?: unknown): Promise<AnswerDetail> {
  const data = await qnaRPC(client, "get_public_qna_answer", { p_answer_id: publicId(id) });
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
    const parsed = answerDTO({ ...r, created_at: base.created_at, is_mine: false, edited_at: state.revision_number === 1 ? null : state.revision_at });
    return { ...state, answer_id: parsed.answer_id, question_id: parsed.question_id, body: parsed.body, answer_type: parsed.answer_type,
      source_description: parsed.source_description, experience_period: parsed.experience_period, has_evidence: parsed.has_evidence };
  });
  if (revisions.some(r => r.answer_id !== p_answer_id || r.question_id !== base.question_id)) throw new QnaError("unavailable");
  orderedHistory(revisions); return { ...base, answer_id: p_answer_id, revisions };
}
