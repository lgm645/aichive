import assert from "node:assert/strict";
import test from "node:test";
import { confirmEmail, recoveryHash, updateRecoveredPassword } from "../../src/auth/flows";
import { AuthError } from "../../src/auth/public";
import { providerFixture } from "./provider-fixture";
import { databaseFixture, userA, userB } from "./database-fixture";

test("Recovery uses a hash-only single-use grant before provider password update/global signout", async () => {
  const f = providerFixture();
  const result = await confirmEmail(f.client, "valid-code-123", "recovery", "//evil.example");
  assert.equal(result.path, "/account/reset-password"); assert.ok(result.recovery);
  assert.equal(f.state.grant, recoveryHash(result.recovery)); assert.notEqual(f.state.grant, result.recovery);
  await updateRecoveredPassword(f.client, result.recovery, "new-safe-password");
  assert.ok(f.state.passwordUpdated); assert.equal(f.state.grant, "");
  assert.deepEqual(f.calls.slice(-3).map(c => c.method), ["consume_my_password_recovery", "updateUser", "signOut"]);
  assert.deepEqual(f.calls.at(-1)?.input, { scope: "global" });
  await assert.rejects(updateRecoveredPassword(f.client, result.recovery, "another-password"), AuthError);
  assert.equal(f.calls.filter(c => c.method === "updateUser").length, 1);
});

test("Withdrawn identity, missing nonce and interrupted update cannot replay recovery", async () => {
  const f = providerFixture();
  await assert.rejects(updateRecoveredPassword(f.client, null, "new-safe-password"), AuthError);
  const grant = await confirmEmail(f.client, "valid-code-123", "recovery", "/");
  f.state.withdrawn = true;
  await assert.rejects(updateRecoveredPassword(f.client, grant.recovery, "new-safe-password"), (e: unknown) => e instanceof AuthError && e.code === "withdrawn");
  assert.ok(!f.calls.some(c => c.method === "updateUser"));
  f.state.withdrawn = false; f.state.updateFails = true;
  await assert.rejects(updateRecoveredPassword(f.client, grant.recovery, "new-safe-password"), AuthError);
  assert.equal(f.state.grant, "");
  await assert.rejects(updateRecoveredPassword(f.client, grant.recovery, "another-password"), AuthError);
  assert.equal(f.calls.filter(c => c.method === "updateUser").length, 1);
});

test("Memory non-owner recovery denies another subject, expiry, withdrawn JWT and replay", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const user of [userA, userB]) await asUser(user, tx => tx.query("select public.ensure_my_account()"));
    const hash = recoveryHash("a".repeat(43));
    await asUser(userA, tx => tx.query("select public.create_my_password_recovery($1)", [hash]));
    const consume = (user: string) => asUser(user, async tx => (await tx.query<{ value: boolean }>("select public.consume_my_password_recovery($1) as value", [hash])).rows[0].value);
    assert.equal(await consume(userB), false); assert.equal(await consume(userA), true); assert.equal(await consume(userA), false);
    await asUser(userA, tx => tx.query("select public.create_my_password_recovery($1)", [hash]));
    await db.exec("update auth_private.password_recoveries set expires_at=now()-interval '1 second'");
    assert.equal(await consume(userA), false);
    await asUser(userA, tx => tx.query("select public.create_my_password_recovery($1)", [hash]));
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    assert.equal(await consume(userA), false);
    await assert.rejects(asUser(userA, tx => tx.query("select public.create_my_password_recovery($1)", [hash])), /Authentication required/);
    await assert.rejects(asUser(null, tx => tx.query("select public.consume_my_password_recovery($1)", [hash])), /permission denied/);
    await assert.rejects(asUser(userB, tx => tx.query("select * from auth_private.password_recoveries")), /permission denied/);
  } finally { await db.close(); }
});
