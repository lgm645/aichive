import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";

test("private timetable enforces account ownership, semester isolation, version conflicts, retry and withdrawal cleanup", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const user of [userA, userB]) await asUser(user, tx => tx.query("select public.ensure_my_account()"));
    await assert.rejects(asUser(null, tx => tx.query("select public.get_my_timetable(2026, '2')")), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("select * from timetable_private.timetables")), /permission denied/);
    const get = async (user: string, term = "2") => {
      const result = await asUser(user, tx => tx.query<{ value: { codes: string[]; version: number } }>("select public.get_my_timetable(2026, $1) value", [term]));
      return result.rows[0].value;
    };
    const save = async (codes: string[], version: number) => {
      const result = await asUser(userA, tx => tx.query<{ value: { codes: string[]; version: number } }>("select public.save_my_timetable(2026, '2', $1::text[], $2::bigint) value", [codes, version]));
      return result.rows[0].value;
    };
    assert.deepEqual(await get(userA), { codes: [], version: 0 });
    assert.deepEqual(await save(["COME0331-003"], 0), { codes: ["COME0331-003"], version: 1 });
    assert.deepEqual(await get(userB), { codes: [], version: 0 });
    assert.deepEqual(await get(userA, "summer"), { codes: [], version: 0 });
    assert.equal((await save(["COME0331-003"], 0)).version, 1, "lost-response retry is idempotent");
    await assert.rejects(save(["COME0331-001"], 0), /Timetable changed/);
    assert.equal((await save(["COME0331-001"], 1)).version, 2);
    await assert.rejects(save(["invalid"], 2), /Invalid timetable/);
    await assert.rejects(save(["COME0331-001", "COME0331-001"], 2), /Invalid timetable/);
    assert.deepEqual(await get(userA), { codes: ["COME0331-001"], version: 2 });
    assert.equal((await save([], 2)).version, 3);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(get(userA), /Active account required/);
    await assert.rejects(save(["COME0331-003"], 3), /Active account required/);
    assert.equal((await db.query("select * from timetable_private.timetables")).rows.length, 0);
  } finally { await db.close(); }
});
