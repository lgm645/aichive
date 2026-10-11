import assert from "node:assert/strict";
import test from "node:test";
import { moderationForm } from "../../src/app/qna/reports/request";
import { QnaError } from "../../src/qna/public";

const form = (body: string, type = "application/x-www-form-urlencoded") => new Request("https://local.invalid/qna/reports/actions", { method: "POST", headers: { "content-type": type }, body });
const report = "operation=report&target_kind=answer&context_kind=answer&context_id=a&reason_code=privacy&explanation=hello";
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
