import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { setSubscription } from "../../src/notices/subscriptions";
import { noticeForm } from "../../src/notices/request";
import type { AccountClient } from "../../src/auth/account";

test("Subscription RPC is account-derived, idempotent, private, active-source-only and permits unverified/revoked/community-restricted accounts", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    const rpc = async (who: string | null, source: string, subscribed: boolean) => asUser(who, tx => tx.query("select set_my_notice_subscription($1,$2)", [source, subscribed]));
    for (const who of [userA, userB]) await asUser(who, tx => tx.query("select ensure_my_account()"));
    const own = async (who: string) => (await asUser(who, tx => tx.query<{ value: any }>("select list_my_notice_sources() value"))).rows[0].value;
    await rpc(userA, "cse", true); await rpc(userA, "cse", true); await rpc(userA, "cse", true);
    assert.equal((await own(userA)).sources.some((s: any) => s.source_id === "cse"), true);
    assert.equal((await own(userB)).sources.some((s: any) => s.source_id === "cse"), false);
    assert.equal(JSON.stringify(await own(userA)).includes("account_id"), false);
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    assert.equal((await db.query<{ used: number }>("select used from notice_private.write_windows where account_id=$1", [account])).rows[0].used, 1);
    await db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    await db.query("update auth_private.member_verifications set state='revoked' where account_id=$1", [account]);
    await rpc(userA, "startup", true);
    await db.exec("update notice_sources set state='retired' where source_id='cse'");
    await rpc(userA, "cse", true); // retained subscription, safe no-op
    await assert.rejects(rpc(userB, "cse", true), /Source inactive/);
    await rpc(userA, "cse", false); await rpc(userA, "cse", false);
    await db.exec("update notice_sources set state='paused' where source_id='startup'");
    await assert.rejects(rpc(userB, "startup", true), /Source inactive/);
    await assert.rejects(rpc(userA, "missing", true), /Source missing/);
    for (const who of [null, unconfirmed]) await assert.rejects(rpc(who, "see", true), /permission denied|Authentication required/);
    await assert.rejects(asUser(userA, tx => tx.query("select * from notice_private.subscriptions where account_id=$1", [account])), /permission denied/);
    await asUser(userA, tx => tx.query("select withdraw_my_account()"));
    await assert.rejects(rpc(userA, "see", true), /Account withdrawn|Active account/);
    await assert.rejects(asUser(userA, tx => tx.query("select list_my_notice_sources()")), /Account withdrawn|Active account/);
    assert.equal((await db.query("select * from notice_private.subscriptions where account_id=$1", [account])).rows.length, 0);
    assert.equal((await own(userB)).sources.length, 4);
  } finally { await db.close(); }
});

test("Subscription changes use a modest atomic rate budget; no-op repeats never exhaust it", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    await asUser(userA, tx => tx.query("select ensure_my_account()"));
    await db.exec("update notice_private.settings set subscription_changes_per_minute=10");
    const set = (flag: boolean) => asUser(userA, tx => tx.query("select set_my_notice_subscription('cse',$1)", [flag]));
    for (let i = 0; i < 10; i++) await set(i % 2 === 0);
    for (let i = 0; i < 12; i++) await set(false);
    await assert.rejects(set(true), /Try later/);
    await db.exec("update notice_private.write_windows set started_at=clock_timestamp()-interval '2 minutes'");
    await set(true);
    assert.equal((await db.query("select * from notice_private.subscriptions where source_id='cse'")).rows.length, 1);
  } finally { await db.close(); }
});

test("Service and bounded form gates reject forged owner/role/URL fields, duplicate keys and invalid bodies", async () => {
  const calls: unknown[] = [];
  const account = { account_id: "11111111-1111-4111-8111-111111111111", lifecycle: "active", member_verification: "unverified", verified_cohort: null };
  const client = { auth: { getUser: async () => ({ data: { user: { id: userA, email_confirmed_at: "2026-01-01Z" } }, error: null }) }, rpc: async (name: string, args: unknown) => {
    if (name === "ensure_my_account") return { data: account, error: null }; calls.push(args); return { data: true, error: null };
  } } as unknown as AccountClient;
  await setSubscription(client, { source_id: "cse", subscribed: true });
  assert.deepEqual(calls, [{ p_source_id: "cse", p_subscribed: true }]);
  for (const extra of ["account_id", "user_id", "auth_user_id", "email", "role", "url"]) await assert.rejects(setSubscription(client, { source_id: "cse", subscribed: true, [extra]: userB }), /invalid_input/);
  const form = (body: string, type = "application/x-www-form-urlencoded") => noticeForm(new Request("http://localhost/notices/actions", { method: "POST", headers: { "content-type": type }, body }));
  assert.equal((await form("operation=subscribe&source_id=cse")).get("source_id"), "cse");
  for (const body of ["operation=subscribe&source_id=cse&account_id=x", "operation=subscribe&source_id=cse&source_id=see", "operation=subscribe&url=http://127.0.0.1/", "operation=subscribe&url=http://169.254.169.254/", "operation=fetch&url=file:///etc/passwd", "operation=subscribe&url=ftp://x/", "operation=subscribe&source_id=" + "x".repeat(32769)]) await assert.rejects(form(body), /invalid_input/);
  await assert.rejects(form("{}", "application/json"), /invalid_input/);
  await assert.rejects(form("operation=subscribe&source_id=%C0%AF"), /invalid_input/);
  await assert.rejects(form("operation=subscribe&source_id=%ZZ"), /invalid_input/);
  assert.equal(calls.length, 1);
});
