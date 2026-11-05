import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { defaultAppearance } from "../../src/timetable/appearance";
import { preparedAttachmentValue, questionTimetableIds, type PreparedTimetableAttachment, type TimetableAttachment } from "../../src/timetable/attachments-public";
import type { Course, NamedTimetable } from "../../src/timetable/public";
import catalog from "../../src/timetable/course-catalog.json";

const course: Course = { code: "TEST0001-001", name: "합성 시간표 과목", instructor: "교수", department: "학과", category: "전공", location: "101", rawTime: "월 09:00 ~ 10:00", credits: 3, meetings: [{ day: 0, start: 540, end: 600 }] };
test("attachment requests strictly bound unique IDs, courses and appearance", () => {
  const id = userA, snapshot = { name: "시간표", year: 2026, term: "2", courses: [course], appearance: defaultAppearance(), attached_at: new Date().toISOString() };
  assert.equal(preparedAttachmentValue({ id, snapshot, expires_at: new Date().toISOString() }).snapshot.courses[0].name, course.name);
  assert.deepEqual(questionTimetableIds(JSON.stringify([id])), [id]);
  for (const value of [[id, id], [id, userB, id, userB], ["invalid"], "bad JSON"]) assert.throws(() => questionTimetableIds(value));
  for (const appearance of [{ ...defaultAppearance(), fontSize: 99 }, { ...defaultAppearance(), fields: [] }, { ...defaultAppearance(), fields: ["name", "name"] }]) assert.throws(() => preparedAttachmentValue({ id, snapshot: { ...snapshot, appearance }, expires_at: new Date().toISOString() }));
});

test("copies freeze at attachment time, publish atomically and follow question visibility without exposing private drafts", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const semester of catalog.semesters) {
      const mismatches = await db.query<{ n: number }>(`select count(*)::int n from jsonb_array_elements($1::jsonb) c
        left join timetable_private.catalog_fingerprints f on f.year=$2 and f.term=$3 and f.code=c->>'code'
        where f.fingerprint is distinct from timetable_private.course_fingerprint(c)`, [JSON.stringify(semester.courses), semester.year, semester.term]);
      assert.equal(mismatches.rows[0].n, 0, "every official course fingerprint matches the database canonical payload");
    }
    // Register only this synthetic fixture through the DB owner; authenticated callers cannot write the registry.
    await db.query("insert into timetable_private.catalog_fingerprints values(2026,'2',$1,timetable_private.course_fingerprint($2::jsonb))", [course.code, JSON.stringify(course)]);
    for (const user of [userA, userB]) {
      await asUser(user, tx => tx.query("select public.ensure_my_account()"));
      await asUser(user, tx => tx.query("select public.set_my_nickname($1)", [user === userA ? "시간표작성자" : "다른작성자"]));
    }
    await db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26; update qna_private.settings set questions_per_window=100");
    const query = async <T>(user: string | null, sql: string, args: unknown[] = []) => (await asUser(user, tx => tx.query<{ value: T }>(sql, args))).rows[0].value;
    const saved = await query<NamedTimetable>(userA, "select public.save_my_named_timetable(null,2026,'2','원래 이름',array['TEST0001-001'],0) value");
    const prepare = (user: string | null, version = saved.version, courses: Course[] = [course], appearance = defaultAppearance()) => query<PreparedTimetableAttachment>(user,
      "select public.prepare_my_timetable_attachment($1,$2,$3::jsonb,$4::jsonb) value", [saved.id, version, JSON.stringify(courses), JSON.stringify(appearance)]);
    const copy = await prepare(userA);
    const second = await prepare(userA, 1, [course], { ...defaultAppearance(), fontSize: 13 });
    const third = await prepare(userA, 1, [course], { ...defaultAppearance(), fontSize: 14 });
    assert.equal((await prepare(userA)).id, copy.id, "lost response retry reuses the prepared snapshot");
    await assert.rejects(prepare(null), /permission denied/);
    await assert.rejects(prepare(userB), /not found/);
    await assert.rejects(prepare(userA, 0), /changed/);
    await assert.rejects(prepare(userA, 1, [{ ...course, code: "TEST0001-002" }]), /published catalog/);
    for (const forged of [{ ...course, name: "위조 과목명" }, { ...course, location: "위조 강의실" }, { ...course, meetings: [{ day: 0, start: 600, end: 660 }] }]) {
      await assert.rejects(prepare(userA, 1, [forged]), /published catalog/);
    }
    await assert.rejects(asUser(userA, tx => tx.query("select timetable_private.prepare_my_timetable_attachment($1,1,$2::jsonb,$3::jsonb)", [saved.id, JSON.stringify([course]), JSON.stringify(defaultAppearance())])), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("insert into timetable_private.catalog_fingerprints values(2026,'2','FORGED-001',repeat('0',64))")), /permission denied/);
    await assert.rejects(prepare(userA, 1, [course], { ...defaultAppearance(), fontSize: 99 }), /appearance bounds/);
    await assert.rejects(query(userB, "select public.get_my_prepared_timetable_attachment($1) value", [copy.id]), /not found/);
    await query(userA, "select public.save_my_named_timetable($1,2026,'2','변경 이름',array['TEST0001-001'],1) value", [saved.id]);
    await query(userA, "select public.delete_my_named_timetable($1,2) value", [saved.id]);
    const publish = (user: string | null, ids: string[]) => query<string>(user, "select public.create_qna_question_with_timetables('시간표 질문','본문','courses',$1::uuid[]) value", [ids]);
    await assert.rejects(publish(userB, [copy.id]), /not found/);
    assert.equal((await db.query<{ n: number }>("select count(*)::int n from qna_private.questions")).rows[0].n, 0, "failed copy claim rolls back question and rate claim");
    await assert.rejects(publish(userA, [copy.id, copy.id]), /Invalid timetable attachments/);
    await assert.rejects(publish(userA, [copy.id, second.id, third.id, userB]), /Invalid timetable attachments/);
    const qid = await publish(userA, [copy.id, second.id, third.id]);
    const read = () => query<TimetableAttachment[] | { hidden: boolean } | null>(null, "select public.get_qna_timetables($1) value", [qid]);
    const publicCopies = await read() as TimetableAttachment[];
    assert.equal(publicCopies.length, 3);
    assert.equal(publicCopies[0].snapshot.name, "원래 이름"); assert.deepEqual(publicCopies[0].snapshot.courses, [course]);
    for (const table of ["timetable_private.attachment_drafts", "qna_private.timetable_attachments"]) await assert.rejects(asUser(userA, tx => tx.query(`select * from ${table}`)), /permission denied/);
    await assert.rejects(db.query("update qna_private.timetable_attachments set snapshot='{}'"), /immutable/);
    await db.query("update qna_private.content_visibility set state='hidden' where kind='question' and target_id=$1", [qid]);
    assert.equal((await read() as { hidden: boolean }).hidden, true);
    await db.query("update qna_private.content_visibility set state='visible' where kind='question' and target_id=$1", [qid]);
    assert.deepEqual(await read(), publicCopies);
    const revision = (await db.query<{ revision_id: string }>("select revision_id from qna_private.questions where question_id=$1", [qid])).rows[0].revision_id;
    await query(userA, "select public.delete_qna_question($1,$2) value", [qid, revision]);
    assert.equal(await read(), null);
    assert.equal((await db.query<{ n: number }>("select count(*)::int n from qna_private.timetable_attachments")).rows[0].n, 0, "authorized pre-answer parent deletion cascades");
    const retainedQuestion = await publish(userA, [copy.id]);
    await db.exec("update timetable_private.attachment_drafts set expires_at=now()-interval '1 second'");
    await assert.rejects(publish(userA, [copy.id]), /expired/);
    await query(userA, "select public.withdraw_my_account() value");
    const retained = await query<TimetableAttachment[]>(null, "select public.get_qna_timetables($1) value", [retainedQuestion]);
    assert.deepEqual(retained[0].snapshot, copy.snapshot, "withdrawal clears private drafts, not published question copies");
  } finally { await db.close(); }
});
