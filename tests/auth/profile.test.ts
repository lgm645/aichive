import assert from "node:assert/strict";
import test from "node:test";
import { accountValue, ownProfile, publicIdentity, setNickname, type AccountClient } from "../../src/auth/account";
import { AuthError } from "../../src/auth/public";
import { providerFixture } from "./provider-fixture";

test("Own profile services derive account ID and reject forged/mass-assigned nickname inputs", async () => {
  const f = providerFixture();
  const queries: unknown[] = [];
  const client = { ...f.client,
    from: (table: string) => ({ select: (columns: string) => ({ eq: (column: string, value: string) => ({ maybeSingle: async () => { queries.push({ table, columns, column, value }); return { data: { account_id: f.account.account_id, nickname: "Owner", email: "private", real_name: "private" }, error: null }; } }) }) }),
    rpc: async (name: string, input?: unknown) => name === "set_my_nickname" ? (queries.push(input), { data: "AB12", error: null }) : f.client.rpc(name),
  } as unknown as AccountClient;
  assert.deepEqual(await ownProfile(client), { account_id: f.account.account_id, nickname: "Owner" });
  assert.deepEqual(queries[0], { table: "account_profiles", columns: "account_id,nickname", column: "account_id", value: f.account.account_id });
  assert.deepEqual(await setNickname(client, "  ＡＢ１２  "), { account_id: f.account.account_id, nickname: "AB12" });
  assert.deepEqual(queries[1], { p_nickname: "AB12" });
  await assert.rejects(setNickname(client, { nickname: "Other", account_id: "forged", member_verification: "verified" }), AuthError);
  await assert.rejects(setNickname(client, ""), AuthError);
});

test("Public identity strips private fields and shows only trusted verification cohort", () => {
  const f = providerFixture();
  const account = accountValue({ ...f.account, email: "private", real_name: "private", student_number: "private", verified_cohort: 26 });
  assert.deepEqual(Object.keys(account).sort(), ["account_id", "lifecycle", "member_verification", "verified_cohort"]);
  const profile = { account_id: account.account_id, nickname: "Owner", email: "private" };
  assert.deepEqual(publicIdentity(account, profile), { nickname: "Owner", cohort: null, withdrawn: false });
  assert.deepEqual(publicIdentity({ ...account, member_verification: "verified" }, profile), { nickname: "Owner", cohort: 26, withdrawn: false });
  assert.deepEqual(publicIdentity({ ...account, lifecycle: "withdrawn", member_verification: "verified" }, profile), { nickname: "Owner", cohort: 26, withdrawn: true });
  assert.throws(() => publicIdentity(account, { ...profile, account_id: "forged" }), AuthError);
  assert.throws(() => accountValue({ ...f.account, account_id: "forged" }), AuthError);
});

test("Nickname DB collision becomes a safe error and another profile result fails closed", async () => {
  const f = providerFixture();
  const client = { ...f.client,
    rpc: async (name: string) => name === "set_my_nickname" ? { data: null, error: { code: "23505", message: "private-key-detail" } } : f.client.rpc(name),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { account_id: "another", nickname: "Other" }, error: null }) }) }) }),
  } as unknown as AccountClient;
  await assert.rejects(setNickname(client, "Owner"), (e: unknown) => e instanceof AuthError && e.message === "nickname_taken");
  await assert.rejects(ownProfile(client), AuthError);
  f.state.withdrawn = true;
  await assert.rejects(ownProfile(client), (e: unknown) => e instanceof AuthError && e.code === "withdrawn");
});
