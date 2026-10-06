import assert from "node:assert/strict";
import test from "node:test";
import { requireAccount, type AccountClient } from "../../src/auth/account";
import { retryCleanup, withdraw, type CleanupPort } from "../../src/auth/withdrawal";
import { providerFixture } from "./provider-fixture";
import { databaseFixture, userA, userB } from "./database-fixture";

test("Withdrawal commits denial before revocation; provider failure preserves retry and app denial", async () => {
  const f = providerFixture(); f.state.signoutFails = true;
  const client = { ...f.client, rpc: async (name: string) => {
    if (name === "withdraw_my_account") { f.calls.push({ method: name }); f.state.withdrawn = true; return { data: f.account.account_id, error: null }; }
    return f.client.rpc(name);
  } } as unknown as AccountClient;
  assert.deepEqual(await withdraw(client), { account_id: f.account.account_id, provider_revocation: "pending" });
  assert.deepEqual(f.calls.map(c => c.method), ["getUser", "withdraw_my_account", "signOut", "signOut"]);
  await assert.rejects(requireAccount(client), /withdrawn/);
  assert.equal((await withdraw(client)).account_id, f.account.account_id);
});

test("Cleanup retry tolerates absent/deleted provider, waits for attribution and converges", async () => {
  const calls: string[] = [], state = { fail: true, ready: false };
  const port: CleanupPort = {
    pending: async () => [{ account_id: "stable", auth_user_id: "provider", public_attribution: "unknown" }],
    removeProviderIdentity: async () => { calls.push("delete-provider"); if (state.fail) throw new Error("unavailable"); },
    finishPrivateCleanup: async () => { calls.push("finish"); return state.ready; },
  };
  assert.deepEqual(await retryCleanup(port), [{ account_id: "stable", state: "retry" }]);
  assert.deepEqual(calls, ["delete-provider"]);
  state.fail = false; assert.deepEqual(await retryCleanup(port), [{ account_id: "stable", state: "waiting_attribution" }]);
  state.ready = true; assert.deepEqual(await retryCleanup(port), [{ account_id: "stable", state: "complete" }]);
});

test("Memory withdrawal immediately denies stale JWT and preserves stable/provider failure state", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    await asUser(userA, tx => tx.query("select public.set_my_nickname('ReservedName')"));
    await asUser(userA, tx => tx.query("select public.create_my_password_recovery($1)", ["a".repeat(64)]));
    const id = (await asUser(userA, tx => tx.query<{ id: string }>("select public.withdraw_my_account() as id"))).rows[0].id;
    assert.equal((await asUser(userA, tx => tx.query<{ id: string }>("select public.withdraw_my_account() as id"))).rows[0].id, id);
    assert.equal((await db.query("select * from auth_private.password_recoveries")).rows.length, 0);
    assert.equal((await db.query("select * from auth_private.cleanup_jobs where state='pending'")).rows.length, 1);
    assert.equal((await asUser(userA, tx => tx.query("select * from public.account_profiles"))).rows.length, 0);
    await assert.rejects(asUser(userA, tx => tx.query("select public.set_my_nickname('Changed')")), /Account withdrawn/);
    await assert.rejects(db.query("select public.finish_account_cleanup($1)", [id]), /Provider cleanup is incomplete/);
    assert.equal((await db.query<{ auth_user_id: string }>("select auth_user_id from auth_private.accounts where account_id=$1", [id])).rows[0].auth_user_id, userA);
    await db.query("delete from auth.users where id=$1", [userA]);
    const row = (await db.query<{ account_id: string; auth_user_id: string | null; lifecycle: string }>("select * from auth_private.accounts where account_id=$1", [id])).rows[0];
    assert.equal(row.account_id, id); assert.equal(row.auth_user_id, null); assert.equal(row.lifecycle, "withdrawn");
    assert.equal((await db.query<{ done: boolean }>("select public.finish_account_cleanup($1) as done", [id])).rows[0].done, false);
    assert.equal((await db.query("select * from auth_private.nickname_claims where state='reserved'")).rows.length, 1);
  } finally { await db.close(); }
});

test("Memory completed cleanup releases absent-attribution name, retains archive name, and retries safely", async () => {
  for (const attribution of ["none", "retained"]) {
    const { db, asUser } = await databaseFixture();
    try {
      for (const user of [userA, userB]) await asUser(user, tx => tx.query("select public.ensure_my_account()"));
      await asUser(userA, tx => tx.query("select public.set_my_nickname('KeepName')"));
      const id = (await asUser(userA, tx => tx.query<{ id: string }>("select public.withdraw_my_account() as id"))).rows[0].id;
      await assert.rejects(asUser(userB, tx => tx.query("select public.set_my_nickname('keepname')")), /duplicate key/);
      // Fixture owner supplies future archive truth; clients cannot do this.
      await db.query("update auth_private.archive_identity set public_attribution=$1 where account_id=$2", [attribution, id]);
      await db.query("delete from auth.users where id=$1", [userA]);
      for (let n = 0; n < 2; n++) assert.equal((await db.query<{ done: boolean }>("select public.finish_account_cleanup($1) as done", [id])).rows[0].done, true);
      if (attribution === "none") await asUser(userB, tx => tx.query("select public.set_my_nickname('keepname')"));
      else await assert.rejects(asUser(userB, tx => tx.query("select public.set_my_nickname('keepname')")), /duplicate key/);
      assert.equal((await db.query("select * from auth_private.accounts where account_id=$1", [id])).rows.length, 1);
      assert.equal((await db.query("select * from auth_private.cleanup_jobs where account_id=$1 and state='complete' and auth_user_id is null", [id])).rows.length, 1);
    } finally { await db.close(); }
  }
});
