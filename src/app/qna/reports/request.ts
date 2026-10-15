import { QnaError } from "../../../qna/public";
import { boundedBody } from "../../../qna/request";
import { adminFields } from "../../../auth/admin-freshness";

const operations = {
  report: ["target_kind", "context_kind", "context_id", "reason_code", "explanation"],
  reconsider: ["action_id", "explanation"],
  review: ["case_id", "expected_version", "safe_reason", "internal_reason"],
  escalate: ["case_id", "expected_version", "safe_reason", "internal_reason"],
  dismiss: ["case_id", "expected_version", "safe_reason", "internal_reason"],
  hide: ["case_id", "expected_version", "expected_visibility_version", "safe_reason", "internal_reason"],
  restore: ["case_id", "expected_version", "expected_visibility_version", "hide_action_id", "safe_reason", "internal_reason"],
  finalize_hide: ["case_id", "action_id", "expected_version"],
  review_reconsideration: ["request_id", "expected_version", "safe_reason", "internal_reason"],
  close_reconsideration: ["request_id", "expected_version", "safe_reason", "internal_reason"],
} as const;
type Operation = keyof typeof operations;
const scopes: Record<"report" | "owner" | "moderator", readonly Operation[]> = {
  report: ["report"], owner: ["reconsider"],
  moderator: ["review", "escalate", "dismiss", "hide", "restore", "finalize_hide", "review_reconsideration", "close_reconsideration"],
};

/** Native forms only: bounded UTF-8, exact fields, and no actor or return URL. */
export async function moderationForm(request: Request, scope: keyof typeof scopes): Promise<URLSearchParams> {
  let form: URLSearchParams;
  try {
    if ((request.headers.get("content-type") ?? "").split(";", 1)[0].trim() !== "application/x-www-form-urlencoded") throw new Error();
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(await boundedBody(request, 32 * 1024));
    decodeURIComponent(raw.replace(/\+/g, " ")); form = new URLSearchParams(raw);
  } catch { throw new QnaError("invalid_input"); }
  const operation = form.get("operation") as Operation;
  if (!scopes[scope].includes(operation)) throw new QnaError("invalid_input");
  const fields: readonly string[] = ["operation", ...operations[operation], ...(scope === "moderator" ? adminFields : [])];
  for (const field of form.keys()) if (!fields.includes(field) || form.getAll(field).length !== 1) throw new QnaError("invalid_input");
  for (const field of fields) if (!["safe_reason", "internal_reason"].includes(field) && !form.has(field)) throw new QnaError(field.startsWith("expected_") && adminFields.includes(field as typeof adminFields[number]) ? "conflict" : "invalid_input");
  return form;
}
