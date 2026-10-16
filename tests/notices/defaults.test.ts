import assert from "node:assert/strict";
import test from "node:test";
import type { AccountClient } from "../../src/auth/account";
import { getDefaults, setDefaults } from "../../src/notices/management";
import { noticeForm } from "../../src/notices/request";
import { userA } from "../auth/database-fixture";

function manager() {
  let stored: unknown = [], writes = 0;
  const client = { auth: { getUser: async () => ({ data: { user: { id: userA, email_confirmed_at: "2026-01-01Z" } }, error: null }) }, rpc: async (name: string, args: Record<string, unknown> = {}) => {
    if (name === "ensure_my_account") return { data: { account_id: userA, lifecycle: "active", member_verification: "unverified", verified_cohort: null }, error: null };
    if (name === "my_notice_access") return { data: { can_request: false, can_view_requests: true, can_manage: true }, error: null };
    if (name === "set_notice_default_sources") { stored = args.p_source_ids; writes++; }
    return { data: stored, error: null };
  } } as unknown as AccountClient;
  return { client, replace: (value: unknown) => { stored = value; }, writes: () => writes };
}
const parse = (body: string | URLSearchParams) => noticeForm(new Request("http://localhost/notices/actions", {
  method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body,
}));

test("Defaults forms preserve repeated opaque source_ids and represent no selection without a delimiter", async () => {
  const ids = ["A", "A,B", "가", "가", "😀", "literal%2F", " Source "];
  const body = new URLSearchParams([["operation", "defaults"], ...ids.map(id => ["source_ids", id]), ["reason", "사유"]]);
  assert.deepEqual((await parse(body)).getAll("source_ids"), ids);
  assert.deepEqual((await parse("operation=defaults&reason=empty")).getAll("source_ids"), []);
});

test("Only defaults source_ids may repeat; forged fields, excess values and malformed encoding remain denied", async () => {
  const invalid = ["operation=defaults&operation=defaults", "operation=defaults&reason=a&reason=b", "operation=subscribe&source_id=A&source_id=B",
    "operation=defaults&source_ids[]=A", "operation=defaults&source_ids=%C0%AF", "operation=defaults&source_ids=%ZZ"];
  for (const key of ["account_id", "role", "capability"]) invalid.push(`operation=defaults&source_ids=A&${key}=forged`);
  invalid.push(new URLSearchParams([["operation", "defaults"], ...Array.from({ length: 51 }, (_, i) => ["source_ids", String(i)])]).toString());
  invalid.push("operation=defaults&source_ids=" + "x".repeat(32769));
  for (const body of invalid) await assert.rejects(parse(body), /invalid_input/);
});

test("Defaults read/write DTOs accept canonical code points and retain ASCII, comma, NFC/NFD, percent and astral IDs exactly", async () => {
  const { client } = manager(), astral = "a".repeat(13) + "😀".repeat(65);
  assert.equal(Array.from(astral).length, 78); assert.equal(astral.length, 143);
  for (const ids of [["A"], ["A,B"], ["A", "A,B"], ["가", "가"], [astral], ["literal%2F"], []]) {
    assert.deepEqual(await setDefaults(client, {...saved, source_ids: ids, reason: "설정" }), ids);
    assert.deepEqual(await getDefaults(client), ids);
    assert.deepEqual(await setDefaults(client, {...saved, source_ids: await getDefaults(client), reason: "사유만 변경" }), ids);
  }
});

test("Invalid defaults read DTOs fail as unavailable using the canonical identifier contract", async () => {
  const f = manager();
  for (const value of [null, {}, [""], [123], ["😀".repeat(129)], ["bad\nID"], ["\u202eID"], ["\ud800"], Array(51).fill("A")]) {
    f.replace(value); await assert.rejects(getDefaults(f.client), /unavailable/);
  }
});

test("Defaults write validation rejects malformed arrays, duplicate selections, invalid IDs/counts/reasons and forged capability before mutation", async () => {
  const f = manager();
  for (const source_ids of [null, "A,B", {}, ["A", "A"], [""], [3], ["😀".repeat(129)], ["bad\nID"], ["\ud800"], Array.from({ length: 51 }, (_, i) => String(i))]) {
    await assert.rejects(setDefaults(f.client, {...saved, source_ids, reason: "변경" }), /invalid_input/);
  }
  for (const reason of ["", " ", "x".repeat(501)]) await assert.rejects(setDefaults(f.client, {...saved, source_ids: ["A"], reason }), /invalid_input/);
  for (const key of ["account_id", "role", "capability"]) await assert.rejects(setDefaults(f.client, {...saved, source_ids: ["A"], reason: "변경", [key]: "forged" }), /invalid_input/);
  assert.equal(f.writes(), 0);
});

const saved={expected_grant_version:userA,expected_restriction_version:userA,expected_resource_version:userA};
