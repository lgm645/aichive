import assert from "node:assert/strict";
import test from "node:test";
import { moderationForm } from "../../src/app/qna/reports/request";
import { QnaError } from "../../src/qna/public";

const form = (body: string, type = "application/x-www-form-urlencoded") => new Request("https://local.invalid/qna/reports/actions", { method: "POST", headers: { "content-type": type }, body });
const report = "operation=report&target_kind=answer&context_kind=answer&context_id=a&reason_code=privacy&explanation=hello";
test("Content moderation requires target version and restore identity; pre040 and duplicate-token forms fail closed", async () => {
  const old = "operation=restore&case_id=a&expected_version=b&safe_reason=reason";
  for (const body of [old, old + "&expected_visibility_version=c", old + "&hide_action_id=d"]) await assert.rejects(moderationForm(form(body), "moderator"), QnaError);
  const current = old + "&expected_visibility_version=c&hide_action_id=d&expected_grant_version=11111111-1111-4111-8111-111111111111&expected_restriction_version=22222222-2222-4222-8222-222222222222";
  assert.equal((await moderationForm(form(current), "moderator")).get("hide_action_id"), "d");
  for (const field of ["expected_visibility_version", "hide_action_id"]) await assert.rejects(moderationForm(form(current + `&${field}=forged`), "moderator"), QnaError);
});
test("Moderation entry forms reject actor spoofing, duplicate fields and operation crossover before RPC", async () => {
  for (const body of [report + "&actor_account_id=b", report + "&return_url=https%3A%2F%2Fevil.invalid", report + "&context_id=b", report.replace("operation=report", "operation=hide"), report.replace("&explanation=hello", "")]) {
    await assert.rejects(moderationForm(form(body), "report"), (e: unknown) => e instanceof QnaError && e.code === "invalid_input");
  }
  await assert.rejects(moderationForm(form("operation=reconsider&action_id=a&explanation=b"), "moderator"), QnaError);
});
test("Moderation forms fail closed on invalid UTF-8/percent encoding, payload size and non-native MIME", async () => {
  for (const body of [report + "%FF", report + "%", report + "x".repeat(33000)]) await assert.rejects(moderationForm(form(body), "report"), QnaError);
  await assert.rejects(moderationForm(form(report, "application/json"), "report"), QnaError);
  const request = new Request("https://local.invalid", { method: "POST", body: new Uint8Array([0xff]), headers: { "content-type": "application/x-www-form-urlencoded" } });
  await assert.rejects(moderationForm(request, "report"), QnaError);
});
