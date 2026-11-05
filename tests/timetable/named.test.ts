import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import type { NamedTimetable } from "../../src/timetable/public";

test("named schedules preserve legacy data and isolate owners, versions, names, limits and withdrawal", async () => {
  const { db, asUser, migrations } = await databaseFixture({ applyMigrations: false });
  try {
    const named = migrations.findIndex(item => item.name.endsWith("_named_timetables.sql"));
    for (const migration of migrations.slice(0, named)) await db.exec(migration.sql);
    for (const user of [userA, userB]) await asUser(user, tx => tx.query("select public.ensure_my_account()"));
    await asUser(userA, tx => tx.query("select public.save_my_timetable(2026,'2',array['COME0331-003'],0)"));
    await db.exec(migrations[named].sql);
    const list = async (user: string | null, term = "2") => (await asUser(user, tx => tx.query<{ value: NamedTimetable[] }>("select public.list_my_timetables(2026,$1) value", [term]))).rows[0].value;
    const save = async (user: string, id: string | null, name: string, codes: string[], version: number, term = "2") => (await asUser(user, tx => tx.query<{ value: NamedTimetable }>(
      "select public.save_my_named_timetable($1::uuid,2026,$2,$3,$4::text[],$5::bigint) value", [id, term, name, codes, version]))).rows[0].value;
    const legacy = (await list(userA))[0];
    assert.equal(legacy.name, "기본 시간표"); assert.deepEqual(legacy.codes, ["COME0331-003"]); assert.equal(legacy.version, 1);
    assert.deepEqual(await list(userB), []);
    await assert.rejects(list(null), /permission denied/);
    await assert.rejects(asUser(userB, tx => tx.query("select public.get_my_named_timetable($1) value", [legacy.id])), /not found/);
    await assert.rejects(save(userB, legacy.id, "탈취", [], 1), /not found/);
    const copy = await save(userA, null, "대안 시간표", ["COME0331-001"], 0);
    assert.equal((await list(userA)).length, 2);
    const renamed = await save(userA, copy.id, "대안 2", copy.codes, copy.version);
    assert.equal(renamed.version, 2);
    assert.equal((await save(userA, copy.id, "대안 2", copy.codes, copy.version)).version, 2, "lost response retry");
    await assert.rejects(save(userA, copy.id, "충돌", [], 1), /changed/);
    await assert.rejects(save(userA, null, "기본 시간표", [], 0), /unique/);
    await assert.rejects(save(userA, copy.id, "학기 이동", [], 2, "summer"), /semester is fixed/);
    await assert.rejects(asUser(userA, tx => tx.query("select public.delete_my_named_timetable($1,1)", [copy.id])), /changed/);
    await asUser(userA, tx => tx.query("select public.delete_my_named_timetable($1,2)", [copy.id]));
    for (let index = 1; index < 20; index++) await save(userA, null, `시간표 ${index}`, [], 0);
    await assert.rejects(save(userA, null, "한도 초과", [], 0), /limit/);
    assert.equal((await save(userA, null, "하계", [], 0, "summer")).term, "summer");
    const old = await asUser(userA, tx => tx.query<{ value: { codes: string[] } }>("select public.get_my_timetable(2026,'2') value"));
    assert.deepEqual(old.rows[0].value.codes, legacy.codes);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(list(userA), /Active account required/);
    assert.equal((await db.query<{ n: number }>("select count(*)::int n from timetable_private.timetables")).rows[0].n, 0);
  } finally { await db.close(); }
});
