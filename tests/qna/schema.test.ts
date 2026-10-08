import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";

test("Archive schema uses stable restricted FKs, canonical metadata, RLS and zero raw client grants", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    const question = (await db.query<{ question_id: string }>("insert into qna_private.questions(author_account_id,author_nickname,author_cohort,title,body,category) values ($1,'ArchiveA',26,'제목','본문','academic') returning question_id", [account])).rows[0].question_id;
    await assert.rejects(db.query("insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type) values ($1,$2,'ArchiveA',26,'본문','official')", [question, account]), /check constraint/);
    await assert.rejects(db.query("insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type) values (gen_random_uuid(),$1,'ArchiveA',26,'본문','opinion')", [account]), /foreign key/);
    await assert.rejects(db.query("delete from auth_private.accounts where account_id=$1", [account]), /foreign key/);
    await db.query("delete from auth.users where id=$1", [userA]);
    assert.equal((await db.query("select * from qna_private.questions where question_id=$1", [question])).rows.length, 1);
    for (const role of ["anon", "authenticated"]) for (const table of ["questions", "answers", "evidence_uploads", "settings", "write_windows"]) {
      const flags = (await db.query<{ rls: boolean; access: boolean }>("select relrowsecurity rls, has_table_privilege($1,oid,'SELECT,INSERT,UPDATE,DELETE') access from pg_class where oid=$2::regclass", [role, `qna_private.${table}`])).rows[0];
      assert.equal(flags.rls, true); assert.equal(flags.access, false);
    }
    for (const who of [null, userB]) await assert.rejects(asUser(who, tx => tx.query("select * from qna_private.questions")), /permission denied/);
    await db.exec("grant usage on schema qna_private to authenticated; grant select,insert,update,delete on qna_private.questions to authenticated");
    assert.equal((await asUser(userB, tx => tx.query("select * from qna_private.questions"))).rows.length, 0);
    assert.equal((await asUser(userB, tx => tx.query("delete from qna_private.questions returning *"))).rows.length, 0);
    assert.equal((await asUser(userB, tx => tx.query("update qna_private.questions set title='Forged' returning *"))).rows.length, 0);
    await assert.rejects(asUser(userB, tx => tx.query("insert into qna_private.questions(author_account_id,author_nickname,author_cohort,title,body,category) values ($1,'ArchiveA',26,'제목','본문','academic')", [account])), /row-level security/);
  } finally { await db.close(); }
});

test("Auth-owned writer gate locks canonical verification/restriction and historical nickname reservations", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const who of [userA, userB]) await asUser(who, tx => tx.query("select public.ensure_my_account()"));
    await asUser(userA, tx => tx.query("select public.set_my_nickname('ArchiveName')"));
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    // Helpers are not client entry points even if a caller knows an internal ID.
    await assert.rejects(asUser(userA, tx => tx.query("select * from auth_private.qna_writer_identity()")), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("select auth_private.retain_qna_attribution($1,'ArchiveName')", [account])), /permission denied/);
    await db.query("select auth_private.retain_qna_attribution($1,'ArchiveName')", [account]);
    await asUser(userA, tx => tx.query("select public.set_my_nickname('NewName')"));
    await assert.rejects(asUser(userB, tx => tx.query("select public.set_my_nickname('archivename')")), /Nickname reserved/);
    assert.equal((await db.query<{ value: string }>("select public_attribution value from auth_private.archive_identity where account_id=$1", [account])).rows[0].value, "retained");
    assert.equal((await db.query("select * from auth_private.archive_nickname_reservations where account_id=$1", [account])).rows.length, 1);
  } finally { await db.close(); }
});

test("DB content normalization preserves safe plain text and rejects controls, empty or unsupported metadata", async () => {
  const { db } = await databaseFixture();
  try {
    const text = (await db.query<{ value: string }>("select qna_private.normalized_text($1,true) value", ["\u3000한글\t 질문\r\n제목 "])).rows[0].value;
    assert.equal(text, "한글 질문 제목");
    assert.equal((await db.query<{ value: string }>("select qna_private.normalized_text($1) value", ["<script>alert(1)</script>\r\n본문"])).rows[0].value, "<script>alert(1)</script>\n본문");
    for (const input of ["bad\u0001control", "bad\u202Espoof"]) await assert.rejects(db.query("select qna_private.normalized_text($1)", [input]), /Invalid content/);
  } finally { await db.close(); }
});
