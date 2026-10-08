import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";

test("Published snapshot/revocation/withdrawal/provider cleanup retain archive and every historical nickname", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const [who, name] of [[userA, "첫닉네임"], [userB, "다른작성자"]]) { await asUser(who, tx => tx.query("select public.ensure_my_account()")); await asUser(who, tx => tx.query("select public.set_my_nickname($1)", [name])); }
    await db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    const qid = (await asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('아카이브 제목','아카이브 본문','academic') id"))).rows[0].id;
    await asUser(userA, tx => tx.query("select public.set_my_nickname('다음닉네임')"));
    await asUser(userA, tx => tx.query("select public.create_qna_answer($1,'새 닉네임 답변','opinion')", [qid]));
    await asUser(userB, tx => tx.query("select public.create_qna_answer($1,'다른 작성자의 답변','opinion')", [qid]));
    await db.query("update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=$1", [account]);
    const detail = () => asUser(null, tx => tx.query<{ value: { question: { author: { nickname: string; cohort: number; withdrawn: boolean } }; answers: { author: { nickname: string; cohort: number; withdrawn: boolean } }[] } }>("select public.get_public_qna($1) value", [qid]));
    assert.deepEqual((await detail()).rows[0].value.question.author, { nickname: "첫닉네임", cohort: 26, withdrawn: false });
    assert.equal((await db.query<{ restricted: boolean }>("select restricted from auth_private.operational_restrictions where account_id=$1", [account])).rows[0].restricted, false);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    await db.query("delete from auth.users where id=$1", [userA]);
    for (let n = 0; n < 2; n++) assert.equal((await db.query<{ done: boolean }>("select public.finish_account_cleanup($1) done", [account])).rows[0].done, true);
    const archived = (await detail()).rows[0].value;
    assert.deepEqual(archived.question.author, { nickname: "첫닉네임", cohort: 26, withdrawn: true });
    assert.equal(archived.answers.length, 2); assert.ok(archived.answers.some(a => a.author.nickname === "다음닉네임" && a.author.withdrawn && a.author.cohort === 26));
    for (const name of ["첫닉네임", "다음닉네임"]) await assert.rejects(asUser(userB, tx => tx.query("select public.set_my_nickname($1)", [name])), /Nickname reserved|duplicate key/);
    assert.equal((await db.query<{ state: string }>("select state from auth_private.cleanup_jobs where account_id=$1", [account])).rows[0].state, "complete");
    assert.equal((await db.query("select * from auth_private.archive_nickname_reservations where account_id=$1", [account])).rows.length, 2);
    await assert.rejects(db.query("delete from auth_private.accounts where account_id=$1", [account]), /foreign key/);
    // Still-active contributor can add new information after original author exits.
    await asUser(userB, tx => tx.query("select public.create_qna_answer($1,'이후 답변','opinion')", [qid]));
    assert.equal((await detail()).rows[0].value.answers.length, 3);
  } finally { await db.close(); }
});

test("Ordinary own/cross-user raw UPDATE/DELETE or invented edit/delete RPC cannot change archive", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const [who, name] of [[userA, "소유자"], [userB, "타인"]]) { await asUser(who, tx => tx.query("select public.ensure_my_account()")); await asUser(who, tx => tx.query("select public.set_my_nickname($1)", [name])); }
    await db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const qid = (await asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('보존','본문','academic') id"))).rows[0].id;
    await asUser(userA, tx => tx.query("select public.create_qna_answer($1,'답변','opinion')", [qid]));
    for (const who of [null, userA, userB]) for (const table of ["questions", "answers"]) for (const verb of ["update", "delete"]) {
      await assert.rejects(asUser(who, tx => tx.query(verb === "update" ? `update qna_private.${table} set body='변조'` : `delete from qna_private.${table}`)), /permission denied/);
    }
    for (const name of ["delete_qna_question", "delete_qna_answer", "edit_qna_question", "edit_qna_answer"]) await assert.rejects(asUser(userA, tx => tx.query(`select public.${name}($1)`, [qid])), /does not exist/);
    const unsafe = await db.query("select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','qna_private','auth_private') and p.prosecdef and p.proname like '%qna%' and not coalesce(p.proconfig,'{}') @> array['search_path=\"\"']");
    assert.equal(unsafe.rows.length, 0);
  } finally { await db.close(); }
});
