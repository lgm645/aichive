import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture } from "../auth/database-fixture";
import { collectionHealth, healthLabel, staleAfterMs, type CollectionHealth } from "../../src/notices/collection-health";

test("health SQL enforces permissions, attempt ordering, failure preservation and bounded public DTOs", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    const snapshot = async () => (await db.query("select * from notice_private.collection_health where source_id='cse'")).rows[0] as any;
    for (const id of [null, "11111111-1111-4111-8111-111111111111"]) {
      await asUser(id, async tx => {
        const r = (await tx.query("select public.get_notice_collection_health(array['cse']) as data")).rows[0] as any;
        assert.equal(r.data[0].status, "unknown"); assert.equal(r.data[0].last_success_at, null);
      });
      await assert.rejects(asUser(id, tx => tx.query("select * from notice_private.collection_health")), { code: "42501" });
      await assert.rejects(asUser(id, tx => tx.query("select notice_private.begin_collection_attempt('cse')")), { code: "42501" });
    }
    await db.exec("set role aichive_notice_collect_haksa");
    const begin = async () => ((await db.query("select notice_private.begin_collection_attempt('cse') as token")).rows[0] as any).token as string;
    const finish = (token: string, error: string | null) => db.query("select notice_private.finish_collection_attempt('cse',$1::uuid,$2)", [token,error]);
    const first = await begin(); assert.equal((await snapshot()).status, "running");
    await finish(first, null); const success = await snapshot();
    assert.equal(success.status, "success"); assert.ok(success.last_success_at);
    await assert.rejects(finish(first, null), { code: "40001" });
    assert.equal(await begin(), null);
    await db.exec("reset role; update notice_private.collection_health set last_attempt_at=clock_timestamp()-interval '6 seconds' where source_id='cse'; set role aichive_notice_collect_haksa");
    const second = await begin(); assert.deepEqual((await snapshot()).last_success_at, success.last_success_at);
    await assert.rejects(finish(first, "SOURCE_EMPTY"), { code: "40001" });
    await assert.rejects(finish(second, "foreign credential message"), { code: "22023" });
    await finish(second, "SOURCE_EMPTY"); const failed = await snapshot();
    assert.equal(failed.status, "failed"); assert.deepEqual(failed.last_success_at, success.last_success_at);
    await assert.rejects(db.query("delete from notice_private.collection_health"), { code: "42501" });
    await assert.rejects(db.query("select id from auth.users"), { code: "42501" });
    await assert.rejects(db.query("select account_id from notice_private.subscriptions"), { code: "42501" });
    await assert.rejects(db.query("select notice_private.begin_collection_attempt('unregistered')"), { code: "42501" });
    await db.exec("reset role");
    await db.query("update public.notice_sources set state='paused' where source_id='cse'");
    await db.exec("set role aichive_notice_collect_haksa");
    await assert.rejects(begin(), { code: "42501" });
    await db.exec("reset role");
    await asUser(null, async tx => {
      const r = (await tx.query("select public.get_notice_collection_health(array['cse','cse','missing']) as data")).rows[0] as any;
      assert.equal(r.data.length, 1); assert.equal(r.data[0].status, "failed");
      assert.deepEqual(Object.keys(r.data[0]).sort(), ["last_attempt_at","last_finished_at","last_success_at","source_id","status"]);
      assert.equal(JSON.stringify(r.data).includes(first), false);
    });
    await assert.rejects(asUser(null, tx => tx.query("select public.get_notice_collection_health(array_fill('cse'::text,array[51]))")), { code: "22023" });
  } finally { await db.close(); }
});

const now = Date.parse("2026-10-28T06:00:00Z");
const record: CollectionHealth = { source_id:"cse",status:"success",last_attempt_at:new Date(now-1000).toISOString(),last_finished_at:new Date(now).toISOString(),last_success_at:new Date(now).toISOString() };
test("freshness has an exact three-hour boundary and failures never erase prior success", () => {
  assert.equal(healthLabel(record, now + staleAfterMs - 1), "정상 갱신");
  assert.match(healthLabel(record, now + staleAfterMs), /3시간 이상/);
  assert.match(healthLabel({ ...record, status:"failed" }, now+1000), /최근 수집 실패/);
  assert.match(healthLabel({ ...record, status:"failed" }, now+staleAfterMs), /갱신 지연/);
  assert.match(healthLabel({ ...record,status:"running",last_success_at:null },now), /성공 기록 없음/);
  assert.match(healthLabel({ ...record,status:"running",last_success_at:null },now+staleAfterMs), /갱신 지연/);
  assert.equal(healthLabel(undefined), "수집 성공 기록 없음");
});
test("health RPC faults and foreign rows degrade independently of feed data", async () => {
  const client = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data,error }) }) as any;
  assert.equal(await collectionHealth(client(null,{code:"PGRST202"}), ["cse"]), null);
  assert.equal(await collectionHealth(client([{...record,source_id:"foreign"}]), ["cse"]), null);
  assert.equal(await collectionHealth(client([{...record,last_success_at:"invalid"}]), ["cse"]), null);
  assert.equal(await collectionHealth(client([record,record]), ["cse"]), null);
  const health = await collectionHealth(client([record]), ["cse"]);
  assert.equal(health?.get("cse")?.status, "success");
});

test("health preserves opaque Unicode source keys with the existing code-point limit", async () => {
  const ids = ["😀".repeat(78), "가", "가", "a,b%", " cse "];
  let received: unknown;
  const client = { rpc: async (_: string, args: unknown) => {
    received = args;
    return { data: ids.map(source_id => ({ ...record, source_id })), error: null };
  } } as any;
  const health = await collectionHealth(client, ids);
  assert.deepEqual(received, { p_source_ids: ids });
  assert.deepEqual([...health!.keys()], ids);
  assert.equal(await collectionHealth(client, ["😀".repeat(129)]), null);
});
