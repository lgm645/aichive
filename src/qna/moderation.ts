import type { SupabaseClient } from "@supabase/supabase-js";
import { QnaError } from "./public";
import { qnaRPC } from "./read";
import { normalizedText, pageNumber, publicId } from "./validation";
import { adminContext, adminMutationArgs, type AdminContext, type AdminFormInput } from "../auth/admin-freshness";

type Client = Pick<SupabaseClient, "rpc">;
export const reportReasons = { spam: "스팸", harassment: "괴롭힘", privacy: "개인정보", misleading: "오해를 유발하는 내용", other: "기타" } as const;
export type ReportTarget = "question" | "answer" | "user";
export type ContextKind = "question" | "answer";
export type CaseStatus = "pending" | "reviewing" | "escalated" | "dismissed" | "action_taken";
export type ReceiptStatus = "received" | "reviewing" | "completed";
export type ReconsiderationStatus = "pending" | "reviewing" | "closed";
export interface ReportReceipt { receipt_id: string; submitted_at: string; status: ReceiptStatus; }
export interface ReconsiderationReceipt { receipt_id: string; submitted_at: string; status: ReconsiderationStatus; safe_reason?: string | null; }
export interface ModerationResult { case_id: string; status: CaseStatus; version: string; action_id: string | null; completion: "complete" | "waiting"; }
export interface CaseSummary {
  case_id: string; target_kind: ReportTarget; target_id: string; reporter_account_id: string; target_account_id: string;
  status: CaseStatus; version: string; submitted_at: string; pending_hide_id: string | null; submission_count: number;
}
export interface ReconsiderationItem {
  request_id: string; action_id: string; owner_account_id: string; explanation: string; submitted_at: string;
  status: ReconsiderationStatus; version: string; safe_reason: string | null;
}
export interface OwnerAction {
  action_id: string; target_kind: ContextKind; target_id: string; operation: "hide" | "restore"; occurred_at: string;
  safe_reason: string; reconsideration: ReconsiderationReceipt | null;
}
export interface ModerationSnapshot {
  question_id: string; answer_id?: string; revision_id: string; title?: string; body: string;
  author_nickname?: string; answer_type?: string; source_description?: string | null; experience_period?: string | null;
  has_evidence?: boolean;
}
export interface ModeratorContent extends ModerationSnapshot {
  author_account_id: string; revision_number: number; created_at: string; visibility: "visible" | "closing" | "hidden";
  history: ModerationSnapshot[]; has_evidence: boolean;
}
export interface ReportSubmission {
  submission_id: string; reason_code: keyof typeof reportReasons; explanation: string; context_kind: ContextKind;
  context_id: string; context_snapshot: ModerationSnapshot; submitted_at: string;
}
export interface AuditItem {
  event_id: string; actor_account_id: string; operation: string; occurred_at: string; safe_reason: string | null;
  internal_reason: string | null; action_id: string | null; previous_status: string; status: string;
}
export interface ModeratorAction extends Omit<OwnerAction, "reconsideration"> { actor_account_id: string; internal_reason: string | null; }
export interface ModerationCase extends Omit<CaseSummary, "submission_count"> {
  management: AdminContext;
  target_visibility_version: string | null; target_visibility: "visible" | "closing" | "hidden" | null; restore_action_id: string | null;
  reporter_lifecycle: "active" | "withdrawn"; target_lifecycle: "active" | "withdrawn"; submissions: ReportSubmission[];
  context: { available: boolean; questions: ModeratorContent[]; answers: ModeratorContent[] }; audit: AuditItem[]; actions: ModeratorAction[];
}
function row(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new QnaError("unavailable");
  return value as Record<string, unknown>;
}
function values<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) throw new QnaError("unavailable"); return value as T;
}
function input<T extends string>(value: unknown, allowed: readonly T[]): T {
  try { return values(value, allowed); } catch { throw new QnaError("invalid_input"); }
}
function text(value: unknown, max = 2000): string {
  if (typeof value !== "string" || Array.from(value).length > max) throw new QnaError("unavailable"); return value;
}
function optionalText(value: unknown, max = 2000): string | null { return value === null ? null : text(value, max); }
function nullableId(value: unknown): string | null { return value === null ? null : publicId(value); }
function date(value: unknown): string { const s = text(value, 100); if (!Number.isFinite(Date.parse(s))) throw new QnaError("unavailable"); return s; }
function boolean(value: unknown): boolean { if (typeof value !== "boolean") throw new QnaError("unavailable"); return value; }
function integer(value: unknown, max = 10000): number { if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > max) throw new QnaError("unavailable"); return value as number; }
function array<T>(value: unknown, parse: (value: unknown) => T, max = 20000): T[] {
  if (!Array.isArray(value) || value.length > max) throw new QnaError("unavailable"); return value.map(parse);
}
const targets = ["question", "answer", "user"] as const, contexts = ["question", "answer"] as const;
const caseStatuses = ["pending", "reviewing", "escalated", "dismissed", "action_taken"] as const;
const reconsiderationStatuses = ["pending", "reviewing", "closed"] as const;
function reportReceipt(value: unknown): ReportReceipt {
  const r = row(value); return { receipt_id: publicId(r.receipt_id), submitted_at: date(r.submitted_at), status: values(r.status, ["received", "reviewing", "completed"]) };
}
function recourseReceipt(value: unknown): ReconsiderationReceipt {
  const r = row(value); return { receipt_id: publicId(r.receipt_id), submitted_at: date(r.submitted_at), status: values(r.status, reconsiderationStatuses),
    ...(r.safe_reason === undefined ? {} : { safe_reason: optionalText(r.safe_reason, 500) }) };
}
function caseBase(value: unknown): Omit<CaseSummary, "submission_count"> {
  const r = row(value); return { case_id: publicId(r.case_id), target_kind: values(r.target_kind, targets), target_id: publicId(r.target_id),
    reporter_account_id: publicId(r.reporter_account_id), target_account_id: publicId(r.target_account_id), status: values(r.status, caseStatuses),
    version: publicId(r.version), submitted_at: date(r.submitted_at), pending_hide_id: nullableId(r.pending_hide_id) };
}
function ownerAction(value: unknown): OwnerAction {
  const r = row(value); return { action_id: publicId(r.action_id), target_kind: values(r.target_kind, contexts), target_id: publicId(r.target_id),
    operation: values(r.operation, ["hide", "restore"]), occurred_at: date(r.occurred_at), safe_reason: text(r.safe_reason, 500),
    reconsideration: r.reconsideration === null ? null : recourseReceipt(r.reconsideration) };
}
function result(value: unknown): ModerationResult {
  const r = row(value); return { case_id: publicId(r.case_id), status: values(r.status, caseStatuses), version: publicId(r.version),
    action_id: nullableId(r.action_id), completion: values(r.completion, ["complete", "waiting"]) };
}
function snapshot(value: unknown): ModerationSnapshot {
  const r = row(value); return { question_id: publicId(r.question_id), revision_id: publicId(r.revision_id), body: text(r.body, 50000),
    ...(r.answer_id === undefined ? {} : { answer_id: publicId(r.answer_id) }), ...(r.title === undefined ? {} : { title: text(r.title, 1000) }),
    ...(r.author_nickname === undefined ? {} : { author_nickname: text(r.author_nickname, 100) }),
    ...(r.answer_type === undefined ? {} : { answer_type: values(r.answer_type, ["official", "experience", "opinion"]) }),
    ...(r.source_description === undefined ? {} : { source_description: optionalText(r.source_description, 300) }),
    ...(r.experience_period === undefined ? {} : { experience_period: optionalText(r.experience_period, 80) }),
    ...(r.evidence_upload_id === undefined ? {} : { has_evidence: r.evidence_upload_id !== null }) };
}
function content(value: unknown): ModeratorContent {
  const r = row(value); return { ...snapshot(r), author_account_id: publicId(r.author_account_id), revision_number: integer(r.revision_number, 2147483647),
    created_at: date(r.created_at), visibility: values(r.visibility, ["visible", "closing", "hidden"]), history: array(r.history, value => {
      // Answer revision rows carry answer_id, but no question_id. Compose the
      // trusted parent context without accepting a contradictory relationship.
      const h = row(value);
      if ((h.question_id !== undefined && h.question_id !== r.question_id) || h.answer_id !== r.answer_id) throw new QnaError("unavailable");
      return snapshot({ ...h, question_id: r.question_id });
    }),
    has_evidence: r.evidence_upload_id !== undefined && r.evidence_upload_id !== null };
}
export async function reportingAccess(client: Client) {
  const r = row(await qnaRPC(client, "get_my_qna_reporting_access"));
  return { can_report: boolean(r.can_report), is_moderator: boolean(r.is_moderator) };
}
export async function submitReport(client: Client, value: { target_kind: unknown; context_kind: unknown; context_id: unknown; reason_code: unknown; explanation: unknown }): Promise<ReportReceipt> {
  const p_target_kind = input(value.target_kind, targets), p_context_kind = input(value.context_kind, contexts);
  if (p_target_kind !== "user" && p_target_kind !== p_context_kind) throw new QnaError("invalid_input");
  return reportReceipt(await qnaRPC(client, "submit_qna_report", { p_target_kind, p_context_kind, p_context_id: publicId(value.context_id),
    p_reason_code: input(value.reason_code, Object.keys(reportReasons) as (keyof typeof reportReasons)[]), p_explanation: normalizedText(value.explanation, 2000) }));
}
export async function myReportReceipts(client: Client): Promise<ReportReceipt[]> { return array(await qnaRPC(client, "list_my_qna_report_receipts"), reportReceipt); }
export async function moderationQueue(client: Client, page?: unknown) {
  const r = row(await qnaRPC(client, "get_qna_moderation_queue", { p_page: pageNumber(page), p_limit: 20 }));
  return { cases: array(r.cases, value => ({ ...caseBase(value), submission_count: integer(row(value).submission_count, 1000000) }), 20),
    reconsiderations: array(r.reconsiderations, value => { const x = row(value); return { request_id: publicId(x.request_id), action_id: publicId(x.action_id),
      owner_account_id: publicId(x.owner_account_id), explanation: text(x.explanation), submitted_at: date(x.submitted_at),
      status: values(x.status, reconsiderationStatuses), version: publicId(x.version), safe_reason: optionalText(x.safe_reason, 500) } satisfies ReconsiderationItem; }, 20),
    page: integer(r.page), limit: integer(r.limit, 20), management: adminContext(r.management, () => new QnaError("unavailable")) };
}
export async function moderationCase(client: Client, id: unknown): Promise<ModerationCase> {
  const r = row(await qnaRPC(client, "get_qna_moderation_case", { p_case_id: publicId(id) })), ctx = row(r.context);
  return { ...caseBase(r), management: adminContext(r.management, () => new QnaError("unavailable")), reporter_lifecycle: values(r.reporter_lifecycle, ["active", "withdrawn"]), target_lifecycle: values(r.target_lifecycle, ["active", "withdrawn"]),
    target_visibility_version: nullableId(r.target_visibility_version), restore_action_id: nullableId(r.restore_action_id),
    target_visibility: r.target_visibility === null ? null : values(r.target_visibility, ["visible", "closing", "hidden"] as const),
    submissions: array(r.submissions, value => { const x = row(value); return { submission_id: publicId(x.submission_id),
      reason_code: values(x.reason_code, Object.keys(reportReasons) as (keyof typeof reportReasons)[]), explanation: text(x.explanation), context_kind: values(x.context_kind, contexts),
      context_id: publicId(x.context_id), context_snapshot: snapshot(x.context_snapshot), submitted_at: date(x.submitted_at) }; }),
    context: { available: boolean(ctx.available), questions: array(ctx.questions, content), answers: array(ctx.answers, content) },
    audit: array(r.audit, value => { const x = row(value); return { event_id: publicId(x.event_id), actor_account_id: publicId(x.actor_account_id),
      operation: values(x.operation, ["review", "escalate", "dismiss", "hide", "restore", "finalize_hide"]), occurred_at: date(x.occurred_at),
      safe_reason: optionalText(x.safe_reason, 500), internal_reason: optionalText(x.internal_reason), action_id: nullableId(x.action_id),
      previous_status: values(x.previous_status, caseStatuses), status: values(x.status, caseStatuses) }; }),
    actions: array(r.actions, value => { const x = row(value), a = ownerAction({ ...x, reconsideration: null }); const { reconsideration: _r, ...base } = a;
      return { ...base, actor_account_id: publicId(x.actor_account_id), internal_reason: optionalText(x.internal_reason) }; }) };
}
export async function moderateReport(client: Client, value: AdminFormInput & { case_id: unknown; expected_version: unknown; operation: unknown; expected_visibility_version?: unknown; hide_action_id?: unknown; safe_reason?: unknown; internal_reason?: unknown }): Promise<ModerationResult> {
  const operation = input(value.operation, ["review", "escalate", "dismiss", "hide", "restore"]);
  return result(await qnaRPC(client, "moderate_qna_report", { ...adminMutationArgs(value, () => new QnaError("conflict")), p_case_id: publicId(value.case_id), p_expected_version: publicId(value.expected_version), p_operation: operation,
    p_expected_visibility_version: ["hide", "restore"].includes(operation) ? publicId(value.expected_visibility_version) : null,
    p_hide_action_id: operation === "restore" ? publicId(value.hide_action_id) : null,
    p_safe_reason: reason(value.safe_reason, 500, ["dismiss", "hide", "restore"].includes(operation)), p_internal_reason: reason(value.internal_reason, 2000) }));
}
function reason(value: unknown, max: number, required = false): string | null {
  if (value === undefined || value === null || value === "") { if (required) throw new QnaError("invalid_input"); return null; }
  return normalizedText(value, max);
}
export async function finalizeHide(client: Client, value: AdminFormInput & { action_id: unknown; expected_version: unknown }): Promise<ModerationResult> {
  return result(await qnaRPC(client, "finalize_qna_hide", { ...adminMutationArgs(value, () => new QnaError("conflict")), p_action_id: publicId(value.action_id), p_expected_version: publicId(value.expected_version) }));
}
export async function myModerationActions(client: Client): Promise<OwnerAction[]> { return array(await qnaRPC(client, "get_my_qna_moderation_actions"), ownerAction); }
export async function requestReconsideration(client: Client, value: { action_id: unknown; explanation: unknown }): Promise<ReconsiderationReceipt> {
  return recourseReceipt(await qnaRPC(client, "request_qna_reconsideration", { p_action_id: publicId(value.action_id), p_explanation: normalizedText(value.explanation, 2000) }));
}
export async function reviewReconsideration(client: Client, value: AdminFormInput & { request_id: unknown; expected_version: unknown; operation: unknown; safe_reason?: unknown; internal_reason?: unknown }) {
  const operation = input(value.operation, ["review", "close"]);
  const r = row(await qnaRPC(client, "review_qna_reconsideration", { ...adminMutationArgs(value, () => new QnaError("conflict")), p_request_id: publicId(value.request_id), p_expected_version: publicId(value.expected_version), p_operation: operation,
    p_safe_reason: reason(value.safe_reason, 500, operation === "close"), p_internal_reason: reason(value.internal_reason, 2000) }));
  return { request_id: publicId(r.request_id), status: values(r.status, reconsiderationStatuses), version: publicId(r.version) };
}
