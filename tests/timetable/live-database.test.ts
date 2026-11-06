import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { defaultAppearance } from "../../src/timetable/appearance";
import type { PreparedTimetableAttachment } from "../../src/timetable/attachments-public";
import type { CatalogCache } from "../../src/timetable/catalog-refresh";
import type { Course, NamedTimetable } from "../../src/timetable/public";

const secret = "synthetic-publisher-0000000000000000";
const course: Course = {
  code: "TEST0001-001", name: "공식 시간표 과목", credits: 3, category: "전공", department: "학과",
  instructor: "담당 교수", location: "101", rawTime: "토 09:00 ~ 10:00", meetings: [{ day: 5, start: 540, end: 600 }],
};
const changed = { ...course, location: "202" };

test("catalog fences refreshes, preserves good data and validates snapshots against atomic publication", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    const rpc = async <T>(sql: string, args: unknown[] = [], user: string | null = null) =>
      (await asUser(user, tx => tx.query<{ value: T }>(`select ${sql} value`, args))).rows[0].value;
    const get = (scope = "") => rpc<CatalogCache & { version: number }>("public.get_course_catalog_cache(2026,'2',$1)", [scope]);
    const claim = (scope = "", key = secret) =>
      rpc<{ claimed: boolean; token: string; status?: string; queries: Record<string, string>[] }>(
        "public.claim_course_catalog_refresh($1,2026,'2',$2)", [key, scope]);
    const publish = (token: string, courses: Course[], key = secret) =>
      rpc("public.publish_course_catalog($1,$2,$3::jsonb)", [key, token, JSON.stringify(courses)]);
    const admit = (token: string) => rpc<{ admitted: boolean; wait_ms: number }>("public.admit_course_catalog_request($1,$2)", [secret, token]);
    const age = () => db.exec("update timetable_private.catalog_queries set succeeded_at=now()-interval '2 minutes',retry_at=null");

    assert.equal((await get()).courses, null);
    await assert.rejects(claim(), /publisher required/i);
    await assert.rejects(rpc("public.get_course_catalog_cache(2026,'2','fabricated')"), /unknown/i);
    await assert.rejects(asUser(userA, tx => tx.query("select * from timetable_private.catalog_worker")), /permission denied/);
    await db.query("update timetable_private.catalog_worker set secret_digest=encode(sha256(convert_to($1,'UTF8')),'hex')", [secret]);
    await assert.rejects(claim("", "x".repeat(40)), /publisher required/i);
    const initial = await claim();
    assert.deepEqual(initial.queries, [{ estblYear: "2026", estblSmstrSctcd: "CMBS001400002", isApi: "Y" }]);
    assert.equal((await get()).status, "refreshing");
    assert.equal((await claim()).claimed, false);
    const peer = await claim("scope:05");
    assert.equal(peer.claimed, true);
    assert.equal((await claim("scope:06")).status, "refreshing");
    assert.equal((await admit(initial.token)).admitted, true);
    assert.equal((await admit(peer.token)).admitted, false);
    await assert.rejects(publish(initial.token, [course], "x".repeat(40)), /publisher required/i);
    await assert.rejects(publish(initial.token, []), /Invalid catalog bounds/);
    await assert.rejects(publish(initial.token, [course]), /Unexpected catalog count/);
    await db.exec("update timetable_private.catalog_sources set baseline_count=1 where year=2026 and term='2'");
    await publish(initial.token, [course]);
    await publish(peer.token, []);
    assert.deepEqual((await get("scope:05")).courses, []);
    assert.equal((await get()).status, "fresh");
    assert.equal((await claim()).status, "fresh");
    assert.equal((await get()).courses?.[0].location, "101");

    for (const user of [userA, userB]) await rpc("public.ensure_my_account()", [], user);
    const saved = await rpc<NamedTimetable>("public.save_my_named_timetable(null,2026,'2','합성 시간표',array['TEST0001-001'],0)", [], userA);
    const attach = (user: string | null) => rpc<PreparedTimetableAttachment>(
      "public.prepare_my_live_timetable_attachment($1,$2,$3::jsonb)", [saved.id, saved.version, JSON.stringify(defaultAppearance())], user);
    const frozen = await attach(userA);
    await assert.rejects(attach(userB), /not found/i);
    await assert.rejects(attach(null), /permission denied/);
    await age();
    const older = await claim("scope:05");
    const later = await claim();
    await publish(later.token, [changed]);
    await publish(older.token, [course, { ...course, code: "TEST0002-001" }]);
    assert.equal((await get("scope:05")).courses?.length, 1, "older scope cannot reintroduce a section absent from newer full data");
    assert.equal((await get("scope:05")).courses?.[0].location, "202");
    assert.equal((await attach(userA)).snapshot.courses[0].location, "202");
    const previous = await rpc<PreparedTimetableAttachment>("public.get_my_prepared_timetable_attachment($1)", [frozen.id], userA);
    assert.equal(previous.snapshot.courses[0].location, "101");

    await age();
    const failed = await claim();
    const before = await get();
    await assert.rejects(publish(failed.token, [{ ...changed, credits: -1 }]), /Invalid catalog credits/);
    await rpc("public.fail_course_catalog_refresh($1,$2,'invalid')", [secret, failed.token]);
    const stale = await get();
    assert.equal(stale.checked_at, before.checked_at);
    assert.equal(stale.version, before.version);
    assert.deepEqual(stale.courses, before.courses);
    assert.equal(stale.status, "stale");
    assert.equal((await claim()).claimed, false);
    await age();
    const expired = await claim();
    await db.query("update timetable_private.catalog_queries set lease_until=now()-interval '1 second' where lease_id=$1", [expired.token]);
    const takeover = await claim();
    assert.notEqual(takeover.token, expired.token);
    await assert.rejects(publish(expired.token, [course]), /Expired catalog lease/);
    await publish(takeover.token, [{ ...course, code: "TEST0002-001" }]);
    assert.equal((await get()).courses?.[0].code, "TEST0002-001");
    await assert.rejects(attach(userA), /Catalog selection unavailable/);
    await assert.rejects(rpc("public.prepare_my_timetable_attachment($1,$2,$3::jsonb,$4::jsonb)",
      [saved.id, saved.version, JSON.stringify([changed]), JSON.stringify(defaultAppearance())], userA), /published catalog/);
  } finally { await db.close(); }
});
