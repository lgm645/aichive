import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture } from "./database-fixture";
import { retryCleanup, type CleanupJob, type CleanupPort } from "../../src/auth/withdrawal";

async function queueFixture(count: number) {
  const f = await databaseFixture();
  await f.db.query("insert into auth.users select md5('provider-'||n)::uuid, now() from generate_series(1,$1) n", [count]);
  await f.db.query(`insert into auth_private.accounts(account_id,auth_user_id,lifecycle,withdrawn_at)
    select md5('account-'||n)::uuid,md5('provider-'||n)::uuid,'withdrawn',now() from generate_series(1,$1) n`, [count]);
  await f.db.query(`insert into auth_private.archive_identity(account_id,public_attribution)
    select md5('account-'||n)::uuid,case when n<=100 then 'unknown' else 'none' end from generate_series(1,$1) n`, [count]);
  await f.db.query(`insert into auth_private.nickname_claims(nickname_key,account_id,nickname,state)
    select 'claim_'||n,md5('account-'||n)::uuid,'claim_'||n,'reserved' from generate_series(1,$1) n`, [count]);
  await f.db.query(`insert into auth_private.cleanup_jobs(account_id,auth_user_id,created_at)
    select md5('account-'||n)::uuid,md5('provider-'||n)::uuid,'2026-01-01Z'::timestamptz+n*interval '1 second'
    from generate_series(1,$1) n`, [count]);
  async function service<T>(query: string, params: unknown[] = []) {
    return f.db.transaction(async tx => { await tx.exec("set local role service_role"); return tx.query<T>(query, params); });
  }
  const claim = async () => (await service<CleanupJob>("select * from public.pending_account_cleanups()")).rows;
  return { ...f, service, claim };
}

test("Memory fair cleanup claims process job 101 in two retries despite 100 unknown jobs and provider failure", async () => {
  const f = await queueFixture(101);
  try {
    const first = (await f.db.query<{ account_id: string; auth_user_id: string }>("select * from auth_private.cleanup_jobs order by created_at limit 1")).rows[0];
    let fail = true;
    const attempted = new Set<string>();
    const port: CleanupPort = {
      pending: f.claim,
      removeProviderIdentity: async id => {
        attempted.add(id);
        if (id === first.auth_user_id && fail) throw new Error("synthetic provider failure");
        await f.db.query("delete from auth.users where id=$1", [id]);
      },
      finishPrivateCleanup: async id => (await f.service<{ done: boolean }>("select public.finish_account_cleanup($1) as done", [id])).rows[0].done,
    };
    const round1 = await retryCleanup(port);
    assert.equal(round1.length, 100);
    assert.equal(round1.filter(r => r.state === "retry").length, 1);
    assert.equal(round1.filter(r => r.state === "waiting_attribution").length, 99);
    assert.equal((await f.db.query("select * from auth.users where id in (select auth_user_id from auth_private.cleanup_jobs)")).rows.length, 2);
    const round2 = await retryCleanup(port);
    assert.equal(round2.length, 1); assert.equal(round2[0].state, "complete");
    assert.equal(attempted.size, 101);
    assert.equal((await f.db.query("select * from auth_private.accounts")).rows.length, 101);
    assert.equal((await f.db.query("select * from auth_private.nickname_claims where state='reserved'")).rows.length, 100);
    assert.equal((await f.db.query("select * from auth_private.archive_identity where public_attribution='unknown'")).rows.length, 100);
    assert.deepEqual(await retryCleanup(port), []); // Unexpired claims cannot be stolen.

    // Simulate lease expiry without waiting five real minutes or changing policy.
    await f.db.exec("update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second' where state='pending'");
    fail = false;
    assert.equal((await retryCleanup(port)).filter(r => r.state === "waiting_attribution").length, 100);
    await f.db.exec("update auth_private.archive_identity set public_attribution='none'; update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second' where state='pending'");
    assert.equal((await retryCleanup(port)).filter(r => r.state === "complete").length, 100);
    const completed = (await f.db.query("select account_id,completed_at from auth_private.cleanup_jobs order by account_id")).rows;
    for (let n = 0; n < 2; n++) assert.equal((await f.service<{ done: boolean }>("select public.finish_account_cleanup($1) as done", [first.account_id])).rows[0].done, true);
    assert.deepEqual((await f.db.query("select account_id,completed_at from auth_private.cleanup_jobs order by account_id")).rows, completed);
    assert.deepEqual(await retryCleanup(port), []);
    assert.equal((await f.db.query("select * from auth_private.accounts")).rows.length, 101);
  } finally { await f.db.close(); }
});

test("Memory durable claims keep overlapping worker batches disjoint, recover crashes and rotate expired attempts", async () => {
  const f = await queueFixture(205);
  try {
    // Separate calls represent overlapping workers before either finishes.
    // Real multi-connection SKIP LOCKED contention is a separate live check.
    const batches = [await f.claim(), await f.claim(), await f.claim()];
    assert.deepEqual(batches.map(b => b.length), [100, 100, 5]);
    const ids = batches.flat().map(j => j.account_id);
    assert.equal(new Set(ids).size, 205); assert.deepEqual(await f.claim(), []);
    await f.db.exec("update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second'");
    const retried = await f.claim();
    assert.deepEqual(retried.map(j => j.account_id), batches[0].map(j => j.account_id));
    // An early worker expiring again cannot outrank jobs with older attempts.
    await f.db.exec("update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second'");
    assert.deepEqual((await f.claim()).map(j => j.account_id), batches[1].map(j => j.account_id));
    assert.equal((await f.db.query("select * from auth_private.accounts")).rows.length, 205);
    assert.equal((await f.db.query("select * from auth_private.nickname_claims")).rows.length, 205);
  } finally { await f.db.close(); }
});

test("Forward cleanup migration failure rolls back scheduling metadata and safely retries over pending jobs", async () => {
  const { db, migrations, asUser } = await databaseFixture({ applyMigrations: false });
  try {
    const forward = migrations.find(m => m.name === "202610070006_fair_cleanup_claims.sql")!;
    for (const m of migrations.filter(m => m !== forward)) await db.exec(m.sql);
    const user = "11111111-1111-4111-8111-111111111111";
    await asUser(user, tx => tx.query("select public.ensure_my_account()"));
    await asUser(user, tx => tx.query("select public.set_my_nickname('Preserved')"));
    await asUser(user, tx => tx.query("select public.withdraw_my_account()"));
    const before = (await db.query("select * from auth_private.cleanup_jobs")).rows;
    await assert.rejects(db.exec(forward.sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
    await db.exec("rollback");
    assert.deepEqual((await db.query("select * from auth_private.cleanup_jobs")).rows, before);
    await db.exec(forward.sql);
    assert.equal((await db.query("select * from public.pending_account_cleanups()")).rows.length, 1);
    assert.equal((await db.query("select * from auth_private.nickname_claims where state='reserved'")).rows.length, 1);
  } finally { await db.close(); }
});
