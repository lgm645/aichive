import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA } from "../auth/database-fixture";
import { answerDTO, listQuestions, questionDetail, summaryDTO, type QnaClient } from "../../src/qna/read";

test("Guest DB read/search/category/pages use Korean prefix GIN search and deterministic tied UUID ordering", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    await db.query("insert into qna_private.questions(question_id,author_account_id,author_nickname,author_cohort,title,body,category,created_at) select md5(n::text)::uuid,$1,'기록작성자',26,'수강신청 일정 '||n,'장학금 신청 기간 한글 본문',case when n%2=0 then 'courses' else 'academic' end,'2026-10-08Z' from generate_series(1,43)n", [account]);
    const list = async (query = "", category: string | null = null, page = 1, size = 20) => (await asUser(null, tx => tx.query<{ value: { questions: Record<string, unknown>[]; has_more: boolean } }>("select public.list_public_qna($1,$2,$3,$4) value", [query, category, page, size]))).rows[0].value;
    const first = await list("수강"), second = await list("수강", null, 2), third = await list("수강", null, 3);
    assert.deepEqual([first.questions.length, second.questions.length, third.questions.length], [20, 20, 3]);
    assert.deepEqual([first.has_more, second.has_more, third.has_more], [true, true, false]);
    assert.equal(new Set([...first.questions, ...second.questions, ...third.questions].map(q => q.question_id)).size, 43);
    assert.deepEqual(first, await list("수강"));
    for (const term of ["수강신청", "수강", "장학", "장학금 신청"]) assert.equal((await list(term)).questions.length, 20);
    for (const term of ["수강 신청 일정", "장학금신청기간", "수강신청일정43"])
      assert.ok((await list(term)).questions.length > 0, term);
    assert.deepEqual(await list("수강 신청 일정", "courses", 2), await list("수강", "courses", 2));
    assert.equal((await list("일정43장학금")).questions.length, 0, "title and body must not form a single word");
    for (const term of ["없는단어", "%%%%", "' | ! &"]) assert.equal((await list(term)).questions.length, 0);
    assert.equal((await list("수강", "courses", 2)).questions.length, 1);
    assert.equal((await list("", null, 10000)).questions.length, 0);
    for (const args of [["", null, 0, 20], ["", null, 1, 51], ["", "forged", 1, 20], ["a".repeat(101), null, 1, 20]]) await assert.rejects(asUser(null, tx => tx.query("select public.list_public_qna($1,$2,$3,$4)", args)), /Invalid query/);
    const qid = first.questions[0].question_id;
    await db.query("insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type) select $1,$2,'기록작성자',26,'답변 '||n,'opinion' from generate_series(1,21)n", [qid, account]);
    const detail = (await asUser(userA, tx => tx.query<{ value: Record<string, unknown> }>("select public.get_public_qna($1) value", [qid]))).rows[0].value;
    assert.equal((detail.question as { is_mine: boolean; answer_count: number }).is_mine, true);
    assert.equal((detail.question as { answer_count: number }).answer_count, 21);
    assert.equal((detail.answers as unknown[]).length, 20); assert.equal(detail.has_more, true);
    const json = JSON.stringify(detail);
    assert.doesNotMatch(json, /account_id|auth_user_id|email|capability|verified_cohort|evidence_upload_id/);
    assert.ok(!json.includes(account) && !json.includes(userA));
    const listed = await list(); assert.equal(listed.questions[0].answer_count, 21);
    await db.query("update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=$1", [account]);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    const archived = (await list()).questions[0] as { author: { cohort: number; nickname: string; withdrawn: boolean }; is_mine: boolean };
    assert.deepEqual(archived.author, { cohort: 26, nickname: "기록작성자", withdrawn: true }); assert.equal(archived.is_mine, false);
    assert.equal((await asUser(null, tx => tx.query<{ value: { question: unknown } }>("select public.get_public_qna(gen_random_uuid()) value"))).rows[0].value.question, null);
  } finally { await db.close(); }
});

test("Service DTO boundary strips extra identity data and refuses malformed provider shapes", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const state = { revision_id: id, revision_number: 1, edited_at: null, has_replies: false };
  const summary = { ...state, question_id: id, title: "제목", excerpt: "본문", category: "academic", created_at: "2026-10-08T00:00:00Z", is_mine: false, answer_count: 0,
    account_id: "private", email: "private@example.invalid", author: { nickname: "닉네임", cohort: 26, withdrawn: false, auth_user_id: "private" } };
  assert.doesNotMatch(JSON.stringify(summaryDTO(summary)), /private|email|account_id|auth_user_id/);
  assert.throws(() => summaryDTO({ ...summary, answer_count: -1 }));
  const answer = { ...state, answer_id: id, question_id: id, body: "<script>inert</script>", answer_type: "experience", experience_period: "2026-2학기", source_description: null,
    has_evidence: false, author: summary.author, created_at: summary.created_at, is_mine: false, account_id: "private",
    currentness: { valid_count: 0, changed_count: 0, inaccurate_count: 0, valid_latest_at: null, changed_latest_at: null, inaccurate_latest_at: null, first_changed_report_at: null, last_changed_report_at: null }, helpful_count: 0, not_helpful_count: 0, my_helpfulness: null, helpfulness_token: null };
  assert.equal(answerDTO(answer).body, answer.body);
  assert.throws(() => answerDTO({ ...answer, answer_type: "official" }));
  const calls: unknown[] = [];
  const client = { rpc: async (name: string, args: unknown) => { calls.push({ name, args }); return { data: name === "get_public_qna" ? { question: null } : { questions: [summary], page: 1, page_size: 20, has_more: false }, error: null }; } } as unknown as QnaClient;
  assert.equal((await listQuestions(client, { q: "  수강\t 신청  " })).questions.length, 1);
  assert.deepEqual(calls[0], { name: "list_public_qna", args: { p_query: "수강 신청", p_category: null, p_page: 1, p_limit: 20 } });
  await assert.rejects(listQuestions(client, { page: "0" })); await assert.rejects(questionDetail(client, id), /not_found/);
});
