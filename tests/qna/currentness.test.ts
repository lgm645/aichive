import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { providerFixture } from "../auth/provider-fixture";
import { setCurrentness, myCurrentness } from "../../src/qna/currentness";
import { currentnessOptions, type Currentness, type CurrentnessSummary } from "../../src/qna/public";
import { answerDetail, answerHistory, answerRevision, answerDTO, currentnessDTO, questionDetail, type QnaClient } from "../../src/qna/read";
import { qnaForm } from "../../src/qna/request";
import type { CommunityClient } from "../../src/auth/community";

const userC = "44444444-4444-4444-8444-444444444444";
const empty: CurrentnessSummary = { valid_count: 0, changed_count: 0, inaccurate_count: 0,
  valid_latest_at: null, changed_latest_at: null, inaccurate_latest_at: null, first_changed_report_at: null, last_changed_report_at: null };
async function fixture() {
  const f = await databaseFixture();
  await f.db.query("insert into auth.users values($1,now())", [userC]);
  for (const [id, name] of [[userA, "현재성질문자"], [userB, "현재성답변자"], [userC, "현재성평가자"]]) {
    await f.asUser(id, tx => tx.query("select public.ensure_my_account()"));
    await f.asUser(id, tx => tx.query("select public.set_my_nickname($1)", [name]));
  }
  await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26; update qna_private.settings set questions_per_window=100,answers_per_window=100");
  const query = async <T>(who: string | null, text: string, values: unknown[] = []) => (await f.asUser(who, tx => tx.query<{ value: T }>(text, values))).rows[0].value;
  const qid = await query<string>(userA, "select public.create_qna_question('정보 평가 질문','본문','academic') value");
  const aid = await query<string>(userB, "select public.create_qna_answer($1,'원래 답변','opinion') value", [qid]);
  const client = (who: string | null = null) => ({ rpc: async (name: string, args: Record<string, unknown>) => ({ data:
    name === "get_public_qna" ? await query(who, "select public.get_public_qna($1,$2,$3,$4) value", [args.p_question_id, args.p_answer_page, args.p_limit, args.p_sort])
    : name === "get_public_qna_answer" ? await query(who, "select public.get_public_qna_answer($1,$2) value", [args.p_answer_id, args.p_sort])
    : name === "get_qna_answer_history" ? await query(who, "select public.get_qna_answer_history($1,$2,$3) value", [args.p_answer_id, args.p_page, args.p_limit])
    : name === "get_my_qna_currentness" ? await query(who, "select public.get_my_qna_currentness($1::uuid[]) value", [args.p_answer_ids])
    : await query(who, "select public.get_qna_answer_revision($1,$2) value", [args.p_answer_id, args.p_revision_id]), error: null }) } as unknown as QnaClient);
  const initial = await answerDetail(client(), aid);
  const vote = (value: Currentness | null, token: string | null = null, who: string | null = userA, revision = initial.revision_id) =>
    query<string | null>(who, "select public.set_qna_currentness($1,$2,$3,$4) value", [aid, revision, value, token]);
  const time = async (token: string) => (await f.db.query<{ selected_at: string }>("select to_jsonb(e)->>'occurred_at' as selected_at from qna_private.currentness_events e where state_token=$1", [token])).rows[0].selected_at;
  return { ...f, query, qid, aid, initial, client, vote, time };
}

test("Approved B recomputes active recent times after switch/cancel while preserving historical first/last changed reports", async () => {
  const f = await fixture();
  try {
    assert.deepEqual(f.initial.currentness, empty);
    const t1 = (await f.vote("changed"))!, at1 = await f.time(t1);
    const t2 = (await f.vote("changed", null, userC))!, at2 = await f.time(t2);
    let s = (await answerDetail(f.client(), f.aid)).currentness;
    assert.deepEqual([s.changed_count, s.changed_latest_at, s.first_changed_report_at, s.last_changed_report_at], [2, at2, at1, at2]);
    const t3 = (await f.vote("valid", t2, userC))!, at3 = await f.time(t3);
    s = (await answerDetail(f.client(), f.aid)).currentness;
    assert.deepEqual([s.changed_count, s.changed_latest_at, s.valid_count, s.valid_latest_at], [1, at1, 1, at3]);
    await f.vote(null, t1); await f.vote(null, t3, userC);
    s = (await answerDetail(f.client(), f.aid)).currentness;
    assert.deepEqual(s, { ...empty, first_changed_report_at: at1, last_changed_report_at: at2 });
    const before = (await f.db.query("select * from qna_private.currentness_events order by event_id")).rows;
    const mine = (await myCurrentness(f.client(userA), [f.aid]))[f.aid];
    assert.equal(await f.vote(null, mine.token), mine.token);
    assert.deepEqual((await f.db.query("select * from qna_private.currentness_events order by event_id")).rows, before);
    const again = (await f.vote("changed", mine.token))!, at4 = await f.time(again);
    s = (await answerDetail(f.client(), f.aid)).currentness;
    assert.deepEqual([s.first_changed_report_at, s.last_changed_report_at, s.changed_latest_at], [at1, at4, at4]);
    assert.ok(Date.parse(at4) >= Date.parse(at3));
  } finally { await f.db.close(); }
});

test("All three states, exact replay/no-op, stale and ABA tokens keep one state and immutable DB-time history", async () => {
  const f = await fixture();
  try {
    assert.deepEqual(Object.values(currentnessOptions), ["현재도 유효해요", "지금은 달라요", "내용이 부정확해요"]);
    assert.equal(await f.vote(null), null);
    const t1 = (await f.vote("valid"))!;
    assert.equal(await f.vote("valid"), t1); assert.equal(await f.vote("valid", t1), t1);
    const t2 = (await f.vote("inaccurate", t1))!;
    assert.equal(await f.vote("inaccurate", t1), t2);
    await assert.rejects(f.vote("changed", t1), /Currentness conflict/);
    await assert.rejects(f.vote("changed", userC), /Currentness conflict/);
    const t3 = (await f.vote(null, t2))!, t4 = (await f.vote("valid", t3))!;
    await assert.rejects(f.vote("valid"), /Currentness conflict/);
    await assert.rejects(f.vote(null, t1), /Currentness conflict/);
    assert.equal((await myCurrentness(f.client(userA), [f.aid]))[f.aid].token, t4);
    const events = (await f.db.query<{ value: string | null; event_id: string; state_token: string }>("select * from qna_private.currentness_events order by occurred_at,event_id")).rows;
    assert.deepEqual(events.map(e => e.value), ["valid", "inaccurate", null, "valid"]);
    assert.ok(events.every(e => e.event_id !== e.state_token));
    assert.equal((await f.db.query("select * from qna_private.currentness_state")).rows.length, 1);
    for (const sql of ["update qna_private.currentness_events set occurred_at=now()", "delete from qna_private.currentness_events"]) await assert.rejects(f.db.exec(sql), /Immutable currentness history/);
  } finally { await f.db.close(); }
});

test("RPC denies ineligible/self/cross-revision/forged input; aggregates omit private evaluator and state tokens", async () => {
  const f = await fixture();
  try {
    for (const who of [null, unconfirmed, userB]) await assert.rejects(f.vote("valid", null, who), /permission denied|Authentication required|Self evaluation forbidden/);
    await assert.rejects(f.query(userA, "select public.set_qna_currentness($1,$2,'unknown',null) value", [f.aid, f.initial.revision_id]), /Invalid currentness/);
    await assert.rejects(f.vote("valid", null, userA, userC), /Revision conflict/);
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    for (const state of ["unverified", "revoked"]) {
      await f.db.query("update auth_private.member_verifications set state=$1 where account_id=$2", [state, account]);
      await assert.rejects(f.vote("valid"), /Member verification required/);
    }
    await f.db.query("update auth_private.member_verifications set state='verified' where account_id=$1", [account]);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    await assert.rejects(f.vote("valid"), /Writing restricted/);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [account]);
    const token = (await f.vote("changed"))!;
    const guest = await answerDetail(f.client(), f.aid), history = await answerHistory(f.client(userC), f.aid, f.qid);
    assert.doesNotMatch(JSON.stringify([guest, history]), /state_token|currentness_token|actor_account_id|account_id|email|previous_value|occurred_at/);
    assert.ok(!JSON.stringify([guest, history]).includes(token));
    assert.equal((await myCurrentness(f.client(userA), [f.aid]))[f.aid].value, "changed");
    assert.equal((await myCurrentness(f.client(userC), [f.aid]))[f.aid].token, null);
    await assert.rejects(myCurrentness(f.client(), [f.aid]), /permission denied/);
    await assert.rejects(f.query(userA, "select public.get_my_qna_currentness($1::uuid[]) value", [[f.aid, f.aid]]), /Invalid personal state query/);
    for (const role of ["anon", "authenticated"]) for (const table of ["currentness_events", "currentness_state"]) {
      const flags = (await f.db.query<{ rls: boolean; access: boolean }>("select relrowsecurity rls,has_table_privilege($1,oid,'SELECT,INSERT,UPDATE,DELETE') access from pg_class where oid=$2::regclass", [role, `qna_private.${table}`])).rows[0];
      assert.equal(flags.rls, true); assert.equal(flags.access, false);
      await assert.rejects(f.asUser(role === "anon" ? null : userA, tx => tx.query(`select * from qna_private.${table}`)), /permission denied/);
    }
  } finally { await f.db.close(); }
});

test("Revision no-op/typo/type reset preserves old counts/times and independently preserves helpfulness and accepted snapshot", async () => {
  const f = await fixture();
  try {
    const token = (await f.vote("changed"))!, original = (await answerDetail(f.client(), f.aid)).currentness;
    await f.query(userA, "select public.set_qna_helpfulness($1,$2,'helpful',null) value", [f.aid, f.initial.revision_id]);
    await f.query(userA, "select public.set_qna_acceptance($1,$2,null) value", [f.qid, f.aid]);
    const same = await f.query<string>(userB, "select public.edit_qna_answer($1,$2,'  원래 답변  ','opinion') value", [f.aid, f.initial.revision_id]);
    assert.equal(same, f.initial.revision_id); assert.deepEqual((await answerDetail(f.client(), f.aid)).currentness, original);
    const next = await f.query<string>(userB, "select public.edit_qna_answer($1,$2,'원래 답변.','opinion') value", [f.aid, same]);
    assert.deepEqual((await answerDetail(f.client(), f.aid)).currentness, empty);
    await assert.rejects(f.vote("valid", token), /Revision conflict/);
    await f.vote("inaccurate", null, userA, next);
    const typed = await f.query<string>(userB, "select public.edit_qna_answer($1,$2,'원래 답변.','experience',null,'2026년') value", [f.aid, next]);
    assert.deepEqual((await answerDetail(f.client(), f.aid)).currentness, empty);
    const history = await answerHistory(f.client(), f.aid, f.qid);
    assert.deepEqual(history.revisions.map(r => [r.currentness.changed_count, r.currentness.inaccurate_count]), [[0, 0], [0, 1], [1, 0]]);
    assert.equal(history.revisions[0].revision_id, typed); assert.equal(history.revisions[2].helpful_count, 1);
    assert.deepEqual((await answerRevision(f.client(), f.aid, f.qid, same)).currentness, original);
    const accepted = (await questionDetail(f.client(), f.qid)).accepted_answer!;
    assert.equal(accepted.accepted_revision_id, same); assert.equal(accepted.changed_since_acceptance, true);
    assert.equal((await answerRevision(f.client(), f.aid, f.qid, same)).body, "원래 답변");
  } finally { await f.db.close(); }
});

test("Withdrawal and provider removal retain legitimate active counts and selection/report times", async () => {
  const f = await fixture();
  try {
    const token = (await f.vote("changed"))!, before = (await answerDetail(f.client(), f.aid)).currentness;
    await f.query(userA, "select public.withdraw_my_account() value");
    await assert.rejects(f.vote(null, token), /Account withdrawn/);
    await f.db.query("delete from auth.users where id=$1", [userA]);
    assert.deepEqual((await answerDetail(f.client(), f.aid)).currentness, before);
    assert.deepEqual((await answerRevision(f.client(), f.aid, f.qid, f.initial.revision_id)).currentness, before);
    await assert.rejects(myCurrentness(f.client(userA), [f.aid]), /Authentication required/);
  } finally { await f.db.close(); }
});

test("Services/forms and strict DTOs reject forged fields, corrupt counts/dates and leaked tokens", async () => {
  const f = providerFixture(), calls: string[] = [];
  const answer = { answer_id: userB, question_id: userA, revision_id: userC, revision_number: 1, edited_at: null, answer_page: 1,
    body: "답변", answer_type: "opinion", source_description: null, experience_period: null, has_evidence: false, author: { nickname: "답변자", cohort: 26, withdrawn: false },
    created_at: "2026-10-10Z", is_mine: false, helpful_count: 0, not_helpful_count: 0, my_helpfulness: null, helpfulness_token: null, currentness: empty };
  const client = { ...f.client, rpc: async (name: string, args: Record<string, unknown>) => {
    calls.push(name); if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name === "get_public_qna_answer") return { data: answer, error: null };
    if (name === "set_qna_currentness") { assert.deepEqual(args, { p_answer_id: userB, p_expected_revision_id: userC, p_value: "valid", p_expected_token: null }); return { data: userC, error: null }; }
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const input = { question_id: userA, answer_id: userB, expected_revision_id: userC, value: "valid", expected_token: null };
  assert.equal(await setCurrentness(client, input), userC);
  for (const bad of [{ ...input, actor_account_id: userB }, { ...input, expected_token: undefined }, { ...input, value: "forged" }]) {
    calls.length = 0; await assert.rejects(setCurrentness(client, bad), /invalid_input/); assert.ok(!calls.includes("set_qna_currentness"));
  }
  answer.is_mine = true; await assert.rejects(setCurrentness(client, input), /forbidden/); answer.is_mine = false;
  await assert.rejects(setCurrentness(client, { ...input, question_id: userB }), /not_found/);
  await assert.rejects(setCurrentness(client, { ...input, expected_revision_id: userA }), /conflict/);
  for (const bad of [{ valid_count: -1 }, { valid_count: 1 }, { valid_latest_at: "bad" }, { changed_count: 1.5 }, { last_changed_report_at: "2026-10-10Z" },
    { first_changed_report_at: "2026-10-11Z", last_changed_report_at: "2026-10-10Z" }]) assert.throws(() => currentnessDTO({ ...empty, ...bad }), /unavailable/);
  assert.deepEqual(answerDTO({ ...answer, currentness: { ...empty, token: "private", actor: "private" } }).currentness, empty);
  const body = `operation=set_currentness&question_id=${userA}&answer_id=${userB}&expected_revision_id=${userC}&expected_token=&value=valid&sort=helpful`;
  const request = (raw: string) => new Request("http://localhost/qna/actions", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: raw });
  assert.equal((await qnaForm(request(body))).get("value"), "valid");
  for (const raw of [body + "&actor_account_id=" + userA, body + "&value=changed", body.replace("&expected_token=", ""), body.replace(`&expected_revision_id=${userC}`, "")]) await assert.rejects(qnaForm(request(raw)), /invalid_input/);
});

test("Populated 033+ failure rollback/retry and memory restore preserve earlier D-11 and D-09 states", async () => {
  const f = await databaseFixture({ applyMigrations: false }); let restored: PGlite | undefined;
  try {
    for (const m of f.migrations.slice(0, 32)) await f.db.exec(m.sql);
    for (const [who, name] of [[userA, "평가복원질문자"], [userB, "평가복원답변자"]]) {
      await f.asUser(who, tx => tx.query("select public.ensure_my_account()")); await f.asUser(who, tx => tx.query("select public.set_my_nickname($1)", [name]));
    }
    await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const qid = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('복원 질문','본문','academic') id"))).rows[0].id;
    const aid = (await f.asUser(userB, tx => tx.query<{ id: string }>("select public.create_qna_answer($1,'복원 답변','opinion') id", [qid]))).rows[0].id;
    const revision = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.answers where answer_id=$1", [aid])).rows[0].revision_id;
    await f.asUser(userA, tx => tx.query("select public.set_qna_helpfulness($1,$2,'helpful',null)", [aid, revision]));
    const snapshot = async () => (await f.db.query("select * from qna_private.helpfulness_events order by event_id")).rows;
    const baseline = await snapshot();
    for (const m of f.migrations.slice(32)) {
      await assert.rejects(f.db.exec(m.sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/); await f.db.exec("rollback");
      assert.deepEqual(await snapshot(), baseline); await f.db.exec(m.sql); assert.deepEqual(await snapshot(), baseline);
    }
    await f.asUser(userA, tx => tx.query("select public.set_qna_currentness($1,$2,'changed',null)", [aid, revision]));
    const before = (await f.db.query("select public.get_public_qna_answer($1) value", [aid])).rows;
    const backup = await f.db.dumpDataDir(); restored = new PGlite({ loadDataDir: backup }); await restored.waitReady;
    assert.deepEqual((await restored.query("select public.get_public_qna_answer($1) value", [aid])).rows, before);
    assert.deepEqual((await restored.query("select * from qna_private.helpfulness_events order by event_id")).rows, baseline);
  } finally { await restored?.close(); await f.db.close(); }
});
