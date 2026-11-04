import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { answerDetail, listMyPosts, type QnaClient } from "../../src/qna/read";
import { returnPath } from "../../src/auth/validation";

const parent = "00000000-0000-4000-8000-000000000001";
const closing = "00000000-0000-4000-8000-000000000002";
const oldest = "00000000-0000-4000-8000-000000000003";
const hidden = "00000000-0000-4000-8000-000000000004";

test("my Q&A posts read existing authored data, page deterministically and enforce the account and visibility boundary", async () => {
  const { db, asUser, migrations } = await databaseFixture({ applyMigrations: false });
  try {
    const feature = migrations.find(migration => migration.name.endsWith("_qna_my_posts.sql"));
    assert.ok(feature);
    for (const migration of migrations) if (migration !== feature) await db.exec(migration.sql);
    for (const user of [userA, userB]) await asUser(user, tx => tx.query("select public.ensure_my_account()"));
    async function account(user: string) {
      return (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [user])).rows[0].account_id;
    }
    const [a, b] = [await account(userA), await account(userB)];
    await db.query(`insert into qna_private.questions
      (question_id,author_account_id,author_nickname,author_cohort,title,body,category,created_at)
      values ($1,$3,'질문작성자',26,'다른 사람의 질문','다른 사람의 질문 본문','academic','2026-10-07Z'),
        ($2,$4,'답변작성자',26,'공개 제한 제목','공개 제한 본문','academic','2026-10-07Z')`, [parent, closing, b, a]);
    await db.query(`insert into qna_private.questions
      (question_id,author_account_id,author_nickname,author_cohort,title,body,category,created_at)
      select md5('my question ' || n)::uuid,$1,'답변작성자',26,'내 질문 ' || n,'내 질문 본문','academic','2026-10-08Z'
      from generate_series(1,21) n`, [a]);
    await db.query(`insert into qna_private.answers
      (answer_id,question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at)
      select md5('my answer ' || n)::uuid,$1,$2,'답변작성자',26,repeat('가', 300),'opinion','2026-10-09Z'
      from generate_series(1,20) n`, [parent, a]);
    await db.query(`insert into qna_private.answers
      (answer_id,question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at)
      values ($1,$3,$5,'답변작성자',26,'내 오래된 답변','opinion','2026-10-08Z'),
        ($2,$3,$5,'답변작성자',26,'숨긴 내 답변','opinion','2026-10-10Z'),
        (gen_random_uuid(),$4,$5,'답변작성자',26,'부모가 숨겨진 내 답변','opinion','2026-10-10Z'),
        (gen_random_uuid(),$3,$6,'질문작성자',26,'다른 사람의 답변','opinion','2026-10-10Z')`, [oldest, hidden, parent, closing, a, b]);
    await db.query("update qna_private.content_visibility set state='closing' where kind='question' and target_id=$1", [closing]);
    await db.query("update qna_private.content_visibility set state='hidden' where kind='answer' and target_id=$1", [hidden]);
    await db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [a]);
    await db.exec(feature.sql);

    const clientFor = (user: string): QnaClient => ({ rpc: async (name: string, args: Record<string, unknown>) => {
      const answer = name === "get_public_qna_answer";
      assert.ok(answer || name === "list_my_qna_posts");
      const statement = answer ? "select public.get_public_qna_answer($1,$2) value" : "select public.list_my_qna_posts($1,$2) value";
      const values = answer ? [args.p_answer_id, args.p_sort] : [args.p_view, args.p_page];
      const result = await asUser(user, tx => tx.query<{ value: unknown }>(statement, values));
      return { data: result.rows[0].value, error: null };
    } } as unknown as QnaClient);
    const caller = clientFor(userA);
    for (const view of ["questions", "answers"] as const) {
      const first = await listMyPosts(caller, view), second = await listMyPosts(caller, view, "2");
      assert.deepEqual([first.posts.length, first.has_more, second.posts.length, second.has_more], [20, true, 1, false]);
      const id = (post: typeof first.posts[number]) => post.answer_id ?? post.question_id;
      const firstIds = first.posts.map(id);
      assert.deepEqual(firstIds, [...firstIds].sort().reverse(), "tied timestamps use descending IDs");
      assert.equal(new Set([...firstIds, id(second.posts[0])]).size, 21);
      assert.doesNotMatch(JSON.stringify([first, second]), /account_id|auth_user_id|공개 제한|숨긴 내 답변|다른 사람의 답변/);
    }
    const oldestPost = (await listMyPosts(caller, "answers", "2")).posts[0];
    assert.deepEqual([oldestPost.question_id, oldestPost.answer_id, oldestPost.title, oldestPost.excerpt],
      [parent, oldest, "다른 사람의 질문", "내 오래된 답변"]);
    assert.equal((await listMyPosts(caller, "answers")).posts[0].excerpt.length, 240);
    assert.equal((await answerDetail(caller, oldest, parent)).answer_page, 2);
    await assert.rejects(answerDetail(caller, oldest, closing), /not_found/);
    assert.equal((await listMyPosts(clientFor(userB), "questions")).posts[0].question_id, parent);
    assert.deepEqual((await listMyPosts(clientFor(userB), "answers")).posts.map(row => row.excerpt), ["다른 사람의 답변"]);

    for (const user of [null, unconfirmed]) {
      await assert.rejects(asUser(user, tx => tx.query("select public.list_my_qna_posts('questions',1)")), /permission denied|Active account required/);
    }
    await assert.rejects(asUser(userA, tx => tx.query("select author_account_id from qna_private.questions")), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("select public.list_my_qna_posts('forged',1)")), /Invalid post list/);
    await assert.rejects(asUser(userA, tx => tx.query("select public.list_my_qna_posts('answers',10001)")), /Invalid post list/);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(listMyPosts(caller, "questions"), /Active account required/);
  } finally { await db.close(); }
});

test("my posts login return allows only the exact question or answer view paths", () => {
  for (const path of ["/qna/my-posts", "/qna/my-posts?view=answers"]) assert.equal(returnPath(path), path);
  assert.equal(returnPath("/qna/my-posts?view=answers&next=//evil.example"), "/account/profile");
});
