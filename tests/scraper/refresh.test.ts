import "next/dist/server/node-environment";
import assert from "node:assert/strict";
import test from "node:test";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { GET, POST } from "../../src/app/api/refresh/route";
import { claimRefresh, endDb, getLastRefreshMs, initSchema } from "../../src/lib/db";
import { fixtureFetch, memoryDatabase } from "./fixtures";

async function post() {
  // Next's actual revalidateTag runs inside a minimal request work store; this
  // exercises the Route Handler, not a second copy of its status logic.
  return workAsyncStorage.run({ incrementalCache: {}, page: "/api/refresh/route" } as any, POST);
}

test("T7 atomic manual claim admits one concurrent request; successful and failed attempts retain cooldown", async () => {
  await memoryDatabase(["cse", "see"]);
  const failed = new Set<string>(), fetcher = fixtureFetch(failed);
  try {
    const response = await Promise.all([post(), post()]);
    assert.deepEqual(response.map(r => r.status).sort(), [200, 429]);
    const successful = await response.find(r => r.status === 200)!.json();
    assert.equal(successful.ok, true); assert.equal(successful.status, "success"); assert.equal(successful.trigger, "manual");
    assert.equal(successful.sources, "2/2"); assert.equal(fetcher.calls.length, 2);
    const before = await getLastRefreshMs(); assert.ok(before! > 0);
    assert.equal((await claimRefresh(10)).ok, false);
    const status = await (await GET()).json(); assert.equal(status.canRefresh, false); assert.ok(status.remainingSec > 0);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    failed.add("cse");
    const partial = await post(), body = await partial.json();
    assert.equal(partial.status, 207); assert.equal(body.ok, false); assert.equal(body.status, "partial_failure"); assert.equal(body.sources, "1/2");
    assert.equal((await post()).status, 429);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    failed.add("see");
    const total = await post(), totalBody = await total.json();
    assert.equal(total.status, 503); assert.equal(totalBody.status, "failed"); assert.equal(totalBody.ok, false);
    assert.equal((await claimRefresh(10)).ok, false);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'; update notice_sources set state='paused';");
    const count = fetcher.calls.length, zero = await post();
    assert.equal(zero.status, 503); assert.equal((await zero.json()).status, "no_targets");
    assert.equal(fetcher.calls.length, count);
    assert.equal((await post()).status, 429, "manual pre-claim remains even if no targets exist");
  } finally { fetcher.restore(); await endDb(); }
});

test("T2/T7 claim/status errors are safe; a cache failure cannot erase source results; PGlite metadata init survives close/reopen", async () => {
  await memoryDatabase(["cse"]);
  const fetcher = fixtureFetch();
  try {
    const cacheFailure = await POST(); // No Next work store intentionally.
    const body = await cacheFailure.json();
    assert.equal(cacheFailure.status, 207); assert.equal(body.sources, "1/1");
    assert.equal(body.ok, false); assert.ok(body.failures.includes("CACHE_REFRESH_FAILED"));
    assert.equal((await claimRefresh(10)).ok, false);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    await initSchema(`create function reject_claim() returns trigger language plpgsql as $$
      begin raise exception 'synthetic-password postgres://synthetic-token@db.invalid/test'; end $$;
      create trigger reject_claim before update on app_meta for each row execute function reject_claim();`);
    const failedClaim = await POST(), safe = await failedClaim.text();
    assert.equal(failedClaim.status, 500); assert.match(safe, /REFRESH_CLAIM_FAILED/);
    assert.equal(safe.includes("synthetic-"), false);
    await initSchema("alter table app_meta rename column value to incompatible");
    const failedStatus = await GET();
    assert.equal(failedStatus.status, 503); assert.equal((await failedStatus.json()).canRefresh, false);
  } finally { fetcher.restore(); await endDb(); }
  try {
    process.env.DB_DRIVER = "pglite"; process.env.PGLITE_DATA = "memory://"; process.env.DATABASE_URL = "";
    assert.equal(await getLastRefreshMs(), 0);
    assert.equal((await claimRefresh(10)).ok, true);
    await endDb();
    assert.equal(await getLastRefreshMs(), 0, "new PGlite client must not inherit old metadata cache");
  } finally { await endDb(); }
});
