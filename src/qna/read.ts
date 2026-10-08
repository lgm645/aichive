import type { SupabaseClient } from "@supabase/supabase-js";
import { answerTypes, QnaError, pageSize, type Answer, type DetailPage, type Question, type QuestionPage, type QuestionSummary } from "./public";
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
export function summaryDTO(value: unknown): QuestionSummary {
  const q = row(value);
  return { question_id: publicId(q.question_id), title: string(q.title), excerpt: string(q.excerpt), category: categoryValue(q.category),
    author: identity(q.author), created_at: date(q.created_at), is_mine: boolean(q.is_mine), answer_count: integer(q.answer_count) };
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
    source_description, experience_period, has_evidence, author: identity(a.author), created_at: date(a.created_at), is_mine: boolean(a.is_mine) };
}
export async function qnaRPC(client: QnaClient, name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new QnaError(error.code === "22023" || error.code === "22P02" ? "invalid_input" : error.code === "P0001" ? "rate_limited" : error.code === "P0002" ? "not_found" : error.code === "42501" ? "forbidden" : "unavailable");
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
