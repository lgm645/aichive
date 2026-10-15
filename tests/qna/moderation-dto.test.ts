import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { myReportReceipts, myModerationActions, submitReport, reportingAccess, moderationCase } from "../../src/qna/moderation";
import { qnaRPC } from "../../src/qna/read";
import { QnaError } from "../../src/qna/public";

const id = "11111111-1111-4111-8111-111111111111", date = "2026-10-11T00:00:00Z";
function client(data: unknown) { return { rpc: async () => ({ data, error: null }) } as unknown as Pick<SupabaseClient, "rpc">; }
test("Moderator answer history composes its trusted question context and rejects contradictory parent/answer IDs", async () => {
  const other = "22222222-2222-4222-8222-222222222222";
  const history = { answer_id: id, revision_id: id, body: "보존된 과거 답변", answer_type: "opinion", evidence_upload_id: null };
  const answer = { ...history, question_id: other, author_account_id: id, revision_number: 1, created_at: date, visibility: "visible", history: [history] };
  const detail = { management:{grant_version:id,restriction_version:id}, case_id:id, target_kind:"answer", target_id:id, reporter_account_id:id, target_account_id:id, status:"reviewing", version:id, submitted_at:date,
    pending_hide_id:null, target_visibility_version:id, target_visibility:"visible", restore_action_id:null, reporter_lifecycle:"active", target_lifecycle:"active", submissions:[], context:{available:true,questions:[],answers:[answer]}, audit:[],actions:[] };
  assert.equal((await moderationCase(client(detail),id)).context.answers[0].history[0].question_id,other);
  for(const bad of [{...history,question_id:id},{...history,answer_id:other}]) await assert.rejects(moderationCase(client({...detail,context:{...detail.context,answers:[{...answer,history:[bad]}]}}),id),/unavailable/);
});
test("Reporter and owner DTOs discard identities, allegations and internal reasons; malformed status/time/IDs fail closed", async () => {
  const receipt = { receipt_id: id, submitted_at: date, status: "received" };
  const privateFields = { reporter_account_id: id, target_account_id: id, internal_reason: "private", context_snapshot: { body: "secret" }, email: "private@example.invalid" };
  assert.deepEqual(await myReportReceipts(client([{ ...receipt, ...privateFields }])), [receipt]);
  for (const changes of [{ receipt_id: "forged" }, { submitted_at: "bad date" }, { status: "action_taken" }]) await assert.rejects(myReportReceipts(client([{ ...receipt, ...changes }])));
  const action = { action_id: id, target_kind: "answer", target_id: id, operation: "hide", occurred_at: date, safe_reason: "안전한 사유", reconsideration: null };
  assert.deepEqual(await myModerationActions(client([{ ...action, ...privateFields }])), [action]);
  await assert.rejects(myModerationActions(client([{ ...action, target_kind: "user" }])));
  const recourse = { receipt_id: id, submitted_at: date, status: "closed", safe_reason: "안전한 결론" };
  assert.deepEqual(await myModerationActions(client([{ ...action, reconsideration: { ...recourse, ...privateFields } }])), [{ ...action, reconsideration: recourse }]);
});
test("Report arguments derive user context without forwarding identity or URLs; invalid cross-kind context and malformed capability DTO deny", async () => {
  let recorded: unknown;
  const c = { rpc: async (_: string, args: unknown) => { recorded = args; return { data: { receipt_id: id, submitted_at: date, status: "received" }, error: null }; } } as unknown as Pick<SupabaseClient, "rpc">;
  await submitReport(c, { target_kind: "user", context_kind: "answer", context_id: id, reason_code: "privacy", explanation: "  검토할 사유  " });
  assert.deepEqual(recorded, { p_target_kind: "user", p_context_kind: "answer", p_context_id: id, p_reason_code: "privacy", p_explanation: "검토할 사유" });
  for (const value of [{ target_kind: "question", context_kind: "answer" }, { reason_code: "forged" }, { explanation: "x".repeat(2001) }, { context_id: "../../private" }]) {
    await assert.rejects(submitReport(c, { target_kind: "user", context_kind: "answer", context_id: id, reason_code: "privacy", explanation: "사유", ...value }), /invalid_input/);
  }
  assert.deepEqual(await reportingAccess(client({ can_report: true, is_moderator: false, email: "private" })), { can_report: true, is_moderator: false });
  await assert.rejects(reportingAccess(client({ can_report: true, is_moderator: "true" })), /unavailable/);
});
test("Public tombstones contain only a validated public kind/ID; hidden-body or personal fields cannot reach page DTOs", async () => {
  await assert.rejects(qnaRPC(client({ hidden: true, kind: "answer", answer_id: id }), "get_public_qna_answer"), (e: unknown) => e instanceof QnaError && e.code === "hidden");
  for (const value of [{ hidden: true, kind: "question", question_id: id, body: "private" }, { hidden: true, kind: "answer", answer_id: id, reporter_account_id: id }, { hidden: true, kind: "user", answer_id: id }]) {
    await assert.rejects(qnaRPC(client(value), "get_public_qna_answer"), /unavailable/);
  }
});
