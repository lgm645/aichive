import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { providerFixture } from "../auth/provider-fixture";
import { createQuestion } from "../../src/qna/write";
import { qnaForm, formMaxBytes } from "../../src/qna/request";
import { normalizedText } from "../../src/qna/validation";
import type { CommunityClient } from "../../src/auth/community";

test("Question RPC requires current verified unrestricted profile, ignores admin/forgery and atomically limits writes", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const who of [userA, userB]) { await asUser(who, tx => tx.query("select public.ensure_my_account()")); await asUser(who, tx => tx.query("select public.set_my_nickname($1)", [who === userA ? "작성자A" : "작성자B"])); }
    const id = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    const create = (who: string | null, title = "  질문\t제목  ", body = " 본문\r\n내용 ", category = "academic") => asUser(who, tx => tx.query<{ id: string }>("select public.create_qna_question($1,$2,$3) id", [title, body, category]));
    for (const who of [null, userA, unconfirmed]) await assert.rejects(create(who), /permission denied|Authentication required|Member verification required/);
    await db.query("insert into auth_private.account_capabilities values($1,'admin')", [id]);
    await assert.rejects(create(userA), /Member verification required/);
    await db.query("update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=$1", [id]);
    for (const [title, body, category] of [["", "body", "academic"], ["title", " ", "academic"], ["a".repeat(161), "body", "academic"], ["title", "b".repeat(12001), "academic"], ["title", "body\u0001", "academic"], ["title", "body", "wrong"]]) await assert.rejects(create(userA, title, body, category), /Invalid/);
    const qid = (await create(userA)).rows[0].id;
    const q = (await db.query<{ title: string; body: string; author_account_id: string }>("select * from qna_private.questions where question_id=$1", [qid])).rows[0];
    assert.equal(q.title, "질문 제목"); assert.equal(q.body, "본문\n내용"); assert.equal(q.author_account_id, id);
    await create(userA); await create(userA); await assert.rejects(create(userA), /Write rate limited/);
    await db.query("update qna_private.write_windows set started_at=clock_timestamp()-interval '61 seconds'"); await create(userA);
    await db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [id]); await assert.rejects(create(userA), /Writing restricted/);
    await db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [id]);
    await db.query("update auth_private.member_verifications set state='revoked' where account_id=$1", [id]); await assert.rejects(create(userA), /Member verification required/);
    assert.equal((await db.query("select * from qna_private.questions")).rows.length, 4);
    await db.query("update auth_private.member_verifications set state='verified' where account_id=$1", [id]);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()")); await assert.rejects(create(userA), /Account withdrawn/);
    await assert.rejects(asUser(userB, tx => tx.query("select public.create_qna_question('t','b','academic',$1)", [id])), /does not exist/);
    assert.equal((await db.query("select * from auth_private.archive_nickname_reservations where account_id=$1", [id])).rows.length, 1);
  } finally { await db.close(); }
});

test("Question service verifies provider identity/current backend access and rejects unknown client identity fields", async () => {
  const f = providerFixture(); const calls: string[] = []; let access = "unverified";
  const client = { ...f.client, rpc: async (name: string, args?: Record<string, unknown>) => {
    calls.push(name);
    if (name === "my_qna_access") return { data: access, error: null };
    if (name === "qna_limits") return { data: { title_max: 160, body_max: 12000 }, error: null };
    if (name === "create_qna_question") { assert.deepEqual(args, { p_title: "질문 제목", p_body: "본문", p_category: "academic" }); return { data: "11111111-1111-4111-8111-111111111111", error: null }; }
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const input = { title: " 질문\t제목 ", body: "본문", category: "academic" };
  for (const state of ["unverified", "revoked", "restricted", "withdrawn", "profile_required", "guest"]) { access = state; await assert.rejects(createQuestion(client, input)); }
  assert.ok(!calls.includes("create_qna_question"));
  access = "eligible"; assert.equal(await createQuestion(client, input), userA);
  for (const extra of ["account_id", "author", "nickname", "verified", "cohort", "created_at"]) await assert.rejects(createQuestion(client, { ...input, [extra]: "forged" }), /invalid_input/);
  f.state.verified = false; await assert.rejects(createQuestion(client, input), /unauthenticated/);
  assert.ok(f.calls.some(c => c.method === "getUser"));
});

test("Bounded strict form decoder denies duplicate/unknown fields, bad UTF-8 and oversize; Unicode remains safe plain text", async () => {
  const req = (body: string | Uint8Array, contentType = "application/x-www-form-urlencoded") => new Request("http://localhost/qna/actions", { method: "POST", headers: { "content-type": contentType }, body: body as BodyInit });
  assert.equal((await qnaForm(req("operation=question&title=test&body=%ED%95%9C%EA%B8%80&category=academic"))).get("body"), "한글");
  for (const body of ["operation=question&title=a&title=b", "operation=question&account_id=forged", "operation=answer", "operation=question&body=%C0%AF", "operation=question&body=%ZZ", "operation=question&body=" + "a".repeat(formMaxBytes)]) await assert.rejects(qnaForm(req(body)), /invalid_input/);
  await assert.rejects(qnaForm(req(new Uint8Array([0xff, 0xfe])))); await assert.rejects(qnaForm(req("{}", "application/json")));
  assert.equal(normalizedText("  👨‍👩‍👧‍👦\r\n<script>literal</script>  ", 100), "👨‍👩‍👧‍👦\n<script>literal</script>");
  assert.equal(normalizedText("한글", 2), "한글");
  for (const value of ["bad\u0000", "bad\u202E", "\ud800", " "]) assert.throws(() => normalizedText(value, 100));
});

test("question attachment bridge accepts only bounded prepared IDs and retains the legacy creation path", async () => {
  const f = providerFixture(); let invoked = "", expired = false;
  const client = { ...f.client, rpc: async (name: string, args?: Record<string, unknown>) => {
    if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name === "qna_limits") return { data: { title_max: 160, body_max: 12000 }, error: null };
    if (name.startsWith("create_qna_question")) {
      invoked = name;
      if (name.endsWith("with_timetables")) assert.deepEqual(args?.p_attachment_ids, [userA, userB]);
      return expired ? { data: null, error: { code: "P0002" } } : { data: userA, error: null };
    }
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const input = { title: "시간표 질문", body: "본문", category: "courses" };
  assert.equal(await createQuestion(client, input), userA);
  assert.equal(invoked, "create_qna_question");
  const ids = JSON.stringify([userA, userB]);
  const req = new Request("http://localhost/qna/actions", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ operation: "question", ...input, timetable_ids: ids }) });
  assert.equal((await qnaForm(req)).get("timetable_ids"), ids);
  assert.equal(await createQuestion(client, { ...input, timetable_ids: ids }), userA);
  assert.equal(invoked, "create_qna_question_with_timetables");
  for (const timetable_ids of ["{}", JSON.stringify([userA, userA]), JSON.stringify([userA, userB, userA, userB]), JSON.stringify(["forged"])]) {
    await assert.rejects(createQuestion(client, { ...input, timetable_ids }), /invalid_input/);
  }
  expired = true;
  await assert.rejects(createQuestion(client, { ...input, timetable_ids: ids }), /timetable_unavailable/);
});
