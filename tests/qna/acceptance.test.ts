import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { providerFixture } from "../auth/provider-fixture";
import { setAcceptance } from "../../src/qna/acceptance";
import { answerDetail, answerRevision, questionDetail, type QnaClient } from "../../src/qna/read";
import { qnaForm } from "../../src/qna/request";
import type { CommunityClient } from "../../src/auth/community";

async function fixture() {
  const f = await databaseFixture();
  for (const [id, name] of [[userA, "질문작성자"], [userB, "답변작성자"]]) {
    await f.asUser(id, tx => tx.query("select public.ensure_my_account()"));
    await f.asUser(id, tx => tx.query("select public.set_my_nickname($1)", [name]));
  }
  await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26; update qna_private.settings set questions_per_window=100,answers_per_window=100");
  const query = async <T>(who: string | null, text: string, values: unknown[] = []) => (await f.asUser(who, tx => tx.query<{ value: T }>(text, values))).rows[0].value;
  const qid = await query<string>(userA, "select public.create_qna_question('채택 질문','질문 본문','academic') value");
  const aid = await query<string>(userB, "select public.create_qna_answer($1,'다른 사람 답변','opinion') value", [qid]);
  const self = await query<string>(userA, "select public.create_qna_answer($1,'자기 답변','opinion') value", [qid]);
  const accept = (answer: string | null, token: string | null = null, who: string | null = userA, question = qid) => query<string | null>(who, "select public.set_qna_acceptance($1,$2,$3) value", [question, answer, token]);
  const events = async () => (await f.db.query<{ previous_answer_id: string | null; answer_id: string | null; previous_event_id: string | null; actor_account_id: string }>("select * from qna_private.acceptance_events order by occurred_at,event_id")).rows;
  const client = { rpc: async (name: string, args: Record<string, unknown>) => ({ data: name === "get_public_qna"
    ? await query(null, "select public.get_public_qna($1,$2,$3) value", [args.p_question_id, args.p_answer_page, args.p_limit])
    : name === "get_public_qna_answer" ? await query(null, "select public.get_public_qna_answer($1) value", [args.p_answer_id])
    : await query(null, "select public.get_qna_answer_revision($1,$2) value", [args.p_answer_id, args.p_revision_id]), error: null }) } as unknown as QnaClient;
  return { ...f, query, qid, aid, self, accept, events, client };
}

test("Acceptance RPC enforces question ownership/current eligibility and private history grants; self answers are eligible", async () => {
  const f = await fixture();
  try {
    for (const who of [null, userB, unconfirmed]) await assert.rejects(f.accept(f.aid, null, who), /permission denied|Author required|Authentication required/);
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    await f.db.query("insert into auth_private.account_capabilities values($1,'admin')", [account]);
    const other = await f.query<string>(userB, "select public.create_qna_question('다른 질문','내용','academic') value");
    await assert.rejects(f.accept(f.aid, null, userA, other), /Author required/);
    for (const state of ["unverified", "revoked"]) {
      await f.db.query("update auth_private.member_verifications set state=$1,verified_cohort=null where account_id=$2", [state, account]);
      await assert.rejects(f.accept(f.aid), /Member verification required/);
    }
    await f.db.query("update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=$1", [account]);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    await assert.rejects(f.accept(f.aid), /Writing restricted/);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [account]);
    const token = await f.accept(f.self); assert.ok(token);
    for (const who of [null, userA, userB]) for (const table of ["acceptance_events", "acceptance_state"]) {
      await assert.rejects(f.asUser(who, tx => tx.query(`select * from qna_private.${table}`)), /permission denied/);
      await assert.rejects(f.asUser(who, tx => tx.query(`delete from qna_private.${table}`)), /permission denied/);
    }
    await f.asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(f.accept(null, token), /Account withdrawn/);
    const data = await questionDetail(f.client, f.qid); assert.equal(data.accepted_answer?.answer_id, f.self);
    assert.equal(data.question.author.withdrawn, true); assert.equal(data.accepted_answer.author.withdrawn, true);
    assert.equal((await f.events()).length, 1);
  } finally { await f.db.close(); }
});

test("Acceptance/change/cancellation are atomic, no-op/replay is idempotent, ABA/stale/invalid targets conflict without audit pollution", async () => {
  const f = await fixture();
  try {
    assert.equal(await f.accept(null), null); assert.equal((await f.events()).length, 0);
    const t1 = await f.accept(f.aid); assert.ok(t1);
    assert.equal(await f.accept(f.aid), t1); assert.equal(await f.accept(f.aid, t1), t1);
    await assert.rejects(f.accept(f.self), /Acceptance conflict/);
    await assert.rejects(f.accept(userA, t1), /Answer unavailable/);
    const other = await f.query<string>(userB, "select public.create_qna_question('다른 질문','본문','other') value");
    const cross = await f.query<string>(userB, "select public.create_qna_answer($1,'다른 질문 답변','opinion') value", [other]);
    await assert.rejects(f.accept(cross, t1), /Answer unavailable/);
    await assert.rejects(f.accept(f.aid, null, userA, userB), /Question unavailable/);
    const t2 = await f.accept(f.self, t1), t3 = await f.accept(null, t2); assert.ok(t2 && t3);
    assert.equal(await f.accept(null, t2), t3); assert.equal(await f.accept(null, t3), t3);
    const t4 = await f.accept(f.aid, t3); assert.ok(t4);
    await assert.rejects(f.accept(f.aid), /Acceptance conflict/);
    const history = await f.events(); assert.equal(history.length, 4);
    assert.deepEqual(history.map(h => [h.previous_answer_id, h.answer_id]), [[null, f.aid], [f.aid, f.self], [f.self, null], [null, f.aid]]);
    assert.deepEqual(history.map(h => h.previous_event_id), [null, t1, t2, t3]);
    assert.equal(new Set(history.map(h => h.actor_account_id)).size, 1);
    for (const action of ["update qna_private.acceptance_events set occurred_at=now()", "delete from qna_private.acceptance_events"]) await assert.rejects(f.db.exec(action), /Immutable acceptance history/);
    await assert.rejects(f.db.query("delete from qna_private.answers where answer_id=$1", [f.self]), /foreign key/);
    await f.query(userB, "select public.create_qna_answer($1,'채택 후 새 답변','opinion') value", [f.qid]);
    assert.equal((await questionDetail(f.client, f.qid)).question.answer_count, 3);
  } finally { await f.db.close(); }
});

test("Acceptance fixes exact immutable revision; edits and withdrawn authors preserve selection and snapshots without private fields", async () => {
  const f = await fixture();
  try {
    const initial = await answerDetail(f.client, f.aid), token = await f.accept(f.aid);
    const history = await f.events();
    await f.query(userB, "select public.edit_qna_answer($1,$2,'나중 경험 수정','experience',null,'2026-2학기') value", [f.aid, initial.revision_id]);
    const data = await questionDetail(f.client, f.qid), accepted = data.accepted_answer!;
    assert.equal(accepted.accepted_revision_id, initial.revision_id); assert.equal(accepted.changed_since_acceptance, true); assert.equal(data.acceptance_token, token);
    const snapshot = await answerRevision(f.client, f.aid, f.qid, initial.revision_id);
    assert.equal(snapshot.body, initial.body); assert.equal(snapshot.answer_type, "opinion"); assert.equal(snapshot.is_current, false);
    assert.deepEqual(await f.events(), history);
    await f.asUser(userB, tx => tx.query("select public.withdraw_my_account()")); await f.db.query("delete from auth.users where id=$1", [userB]);
    assert.equal((await questionDetail(f.client, f.qid)).accepted_answer?.author.withdrawn, true);
    assert.equal((await answerRevision(f.client, f.aid, f.qid, initial.revision_id)).author.withdrawn, true);
    assert.doesNotMatch(JSON.stringify([data, snapshot]), /actor_account_id|auth_user_id|email|previous_event_id|evidence_upload_id/);
    await f.accept(f.self, token); assert.deepEqual((await f.events())[0], history[0]);
    assert.equal((await answerRevision(f.client, f.aid, f.qid, initial.revision_id)).body, initial.body);
    await assert.rejects(answerRevision(f.client, f.aid, userB, initial.revision_id), /not_found/);
    await assert.rejects(answerRevision(f.client, f.self, f.qid, initial.revision_id), /not_found/);
  } finally { await f.db.close(); }
});

test("Accepted paging at 0/1/20/21/41 is bounded, deterministic and exactly once; all navigation excludes the pinned answer", async () => {
  const f = await fixture();
  try {
    for (const count of [0, 1, 20, 21, 41]) {
      const qid = await f.query<string>(userA, "select public.create_qna_question($1,'본문','other') value", [`경계 ${count}`]);
      const rows = (await f.db.query<{ answer_id: string }>("insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at) select $1,(select account_id from auth_private.accounts where auth_user_id=$2),'답변작성자',26,'경계 답변 '||n,'opinion','2026-10-10Z' from generate_series(1,$3)n returning answer_id", [qid, userB, count])).rows;
      for (const selected of [null, ...(rows.length ? [rows[0].answer_id] : [])]) {
        await f.accept(selected, null, userA, qid);
        const pages = await Promise.all([1, 2, 3].map(p => questionDetail(f.client, qid, p)));
        const all = pages.flatMap(p => p.answers), expected = rows.map(r => r.answer_id).filter(id => id !== selected).sort().reverse();
        assert.deepEqual(all.map(a => a.answer_id), expected); assert.equal(new Set(all.map(a => a.answer_id)).size, count - (selected ? 1 : 0));
        assert.deepEqual(pages.map(p => p.has_more), [expected.length > 20, expected.length > 40, false]);
        assert.equal(pages[0].question.answer_count, count); assert.deepEqual(pages[0], await questionDetail(f.client, qid));
        for (const p of pages) { assert.ok(p.answers.length <= 20); assert.equal(p.accepted_answer?.answer_id ?? null, selected); }
        for (const id of rows.map(r => r.answer_id)) { const navigation = await answerDetail(f.client, id); assert.equal(navigation.answer_page, id === selected ? 1 : 1 + Math.floor(expected.indexOf(id) / 20)); }
      }
    }
    for (const [page, limit] of [[0, 20], [10001, 20], [1, 21], [1, null]]) await assert.rejects(f.query(null, "select public.get_public_qna($1,$2,$3) value", [f.qid, page, limit]), /Invalid query/);
  } finally { await f.db.close(); }
});

test("Acceptance service/forms reject forged/duplicate/omitted owner and state fields, and gate current Auth before RPC", async () => {
  const f = providerFixture(), calls: string[] = [];
  const client = { ...f.client, rpc: async (name: string, args: Record<string, unknown>) => {
    calls.push(name); if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name !== "set_qna_acceptance") return f.client.rpc(name);
    assert.equal(name, "set_qna_acceptance"); assert.deepEqual(args, { p_question_id: userA, p_answer_id: userB, p_expected_event_id: null }); return { data: userA, error: null };
  } } as unknown as CommunityClient;
  assert.equal(await setAcceptance(client, { question_id: userA, answer_id: userB, expected_event_id: null }), userA);
  for (const input of [{ question_id: userA, answer_id: userB }, { question_id: userA, answer_id: userB, expected_event_id: null, account_id: userA }]) await assert.rejects(setAcceptance(client, input), /invalid_input/);
  const denied = { ...client, rpc: async (name: string) => name === "my_qna_access" ? { data: "revoked", error: null } : f.client.rpc(name) } as unknown as CommunityClient;
  await assert.rejects(setAcceptance(denied, { question_id: userA, answer_id: userB, expected_event_id: null }), /verification_required/);
  const body = `operation=accept_answer&question_id=${userA}&answer_id=${userB}&expected_event_id=`;
  const request = (raw: string) => new Request("http://localhost/qna/actions", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: raw });
  assert.equal((await qnaForm(request(body))).get("expected_event_id"), "");
  for (const raw of [body + "&actor_account_id=" + userA, body + "&answer_id=" + userB, body.replace("&expected_event_id=", ""), body.replace("accept_answer", "cancel_acceptance")]) await assert.rejects(qnaForm(request(raw)), /invalid_input/);
  assert.equal((await qnaForm(request(`operation=cancel_acceptance&question_id=${userA}&expected_event_id=${userB}`))).get("operation"), "cancel_acceptance");
});
