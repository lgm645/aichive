import assert from "node:assert/strict";
import test from "node:test";
import { sanctionForm } from "../../src/auth/sanction-request";
import { mySanctions, sanctionText, type SanctionClient } from "../../src/auth/sanctions";

test("Sanction forms reject authority/mass assignment, replay field duplication, oversized streams and malformed encoding", async () => {
  const body = new URLSearchParams({ operation: "appeal", action_id: "11111111-1111-4111-8111-111111111111", explanation: "내 이의제기" });
  const req = (b: BodyInit, contentType = "application/x-www-form-urlencoded") => new Request("http://localhost/account/sanctions/actions", { method: "POST", headers: { "Content-Type": contentType }, body: b });
  assert.equal((await sanctionForm(req(body), "owner")).get("explanation"), "내 이의제기");
  await assert.rejects(sanctionForm(req(body), "manager"), /invalid_input/);
  for (const field of ["account_id", "actor_id", "capability", "restricted", "return_to", "action_id"]) {
    const forged = new URLSearchParams(body); forged.append(field, "forged"); await assert.rejects(sanctionForm(req(forged), "owner"), /invalid_input/);
  }
  for (const b of ["operation=appeal&action_id=%FF", "operation=appeal&explanation=" + "x".repeat(33000), "%", "operation=__proto__"]) await assert.rejects(sanctionForm(req(b), "owner"), /invalid_input/);
  await assert.rejects(sanctionForm(req(body, "multipart/form-data"), "owner"), /invalid_input/);
  assert.equal(sanctionText(" e\u0301\r\n설명 ", 20), "é\n설명");
  for (const s of ["", "\u202ehidden", "a\u0000b", "x".repeat(501)]) assert.throws(() => sanctionText(s, 500), /invalid_input/);
});

test("Owner sanction service strips unexpected private data and rejects unbounded or malformed provider DTOs", async () => {
  const action = { action_id: "11111111-1111-4111-8111-111111111111", operation: "restrict", occurred_at: "2026-10-13T00:00:00Z", recorded_at: "2026-10-13T00:00:00Z", safe_reason: "안내", reverses_action_id: null, reversed: false, appeal: null, internal_reason: "비밀", actor_account_id: "비밀" };
  const payload = { restricted: true, current_action: action, actions: [action], page: 1, has_more: false };
  const client = { rpc: async () => ({ data: payload, error: null }) } as unknown as SanctionClient;
  assert.ok(!JSON.stringify(await mySanctions(client)).includes("비밀"));
  payload.actions = Array.from({ length: 21 }, () => action); await assert.rejects(mySanctions(client), /unavailable/);
  payload.actions = [action]; action.operation = "unapproved"; await assert.rejects(mySanctions(client), /unavailable/);
});
