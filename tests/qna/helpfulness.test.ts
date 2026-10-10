import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { providerFixture } from "../auth/provider-fixture";
import { setHelpfulness } from "../../src/qna/helpfulness";
import { answerDTO, answerDetail, answerHistory, answerRevision, questionDetail, type QnaClient } from "../../src/qna/read";
import { qnaForm } from "../../src/qna/request";
import type { CommunityClient } from "../../src/auth/community";
import type { Helpfulness } from "../../src/qna/public";

const userC = "44444444-4444-4444-8444-444444444444";
async function fixture() {
  const f = await databaseFixture();
  await f.db.query("insert into auth.users values($1,now())", [userC]);
  for (const [id, name] of [[userA, "질문평가자"], [userB, "답변작성자"], [userC, "다른평가자"]]) {
    await f.asUser(id, tx => tx.query("select public.ensure_my_account()"));
    await f.asUser(id, tx => tx.query("select public.set_my_nickname($1)", [name]));
  }
  await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26; update qna_private.settings set questions_per_window=100,answers_per_window=100");
  const query = async <T>(who: string | null, text: string, values: unknown[] = []) => (await f.asUser(who, tx => tx.query<{ value: T }>(text, values))).rows[0].value;
  const qid = await query<string>(userA, "select public.create_qna_question('도움 평가 질문','본문','academic') value");
  const aid = await query<string>(userB, "select public.create_qna_answer($1,'원래 답변','opinion') value", [qid]);
  const self = await query<string>(userA, "select public.create_qna_answer($1,'자기 답변','opinion') value", [qid]);
  const client = (who: string | null = null) => ({ rpc: async (name: string, args: Record<string, unknown>) => ({ data:
    name === "get_public_qna" ? await query(who, "select public.get_public_qna($1,$2,$3,$4) value", [args.p_question_id, args.p_answer_page, args.p_limit, args.p_sort])
    : name === "get_public_qna_answer" ? await query(who, "select public.get_public_qna_answer($1,$2) value", [args.p_answer_id, args.p_sort])
    : name === "get_qna_answer_history" ? await query(who, "select public.get_qna_answer_history($1,$2,$3) value", [args.p_answer_id, args.p_page, args.p_limit])
    : await query(who, "select public.get_qna_answer_revision($1,$2) value", [args.p_answer_id, args.p_revision_id]), error: null }) } as unknown as QnaClient);
  const initial = await answerDetail(client(), aid);
  const vote = (value: Helpfulness | null, token: string | null = null, who: string | null = userA, answer = aid, revision = initial.revision_id) =>
    query<string | null>(who, "select public.set_qna_helpfulness($1,$2,$3,$4) value", [answer, revision, value, token]);
  return { ...f, query, qid, aid, self, initial, client, vote };
}

test("Helpfulness derives eligible identity, forbids self votes and keeps votes/audit private", async () => {
  const f = await fixture();
  try {
    for (const who of [null, unconfirmed]) await assert.rejects(f.vote("helpful", null, who), /permission denied|Authentication required/);
    await assert.rejects(f.vote("helpful", null, userB), /Self vote forbidden/);
    const self = await answerDetail(f.client(), f.self);
    await assert.rejects(f.vote("helpful", null, userA, f.self, self.revision_id), /Self vote forbidden/);
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    for (const state of ["unverified", "revoked"]) {
      await f.db.query("update auth_private.member_verifications set state=$1 where account_id=$2", [state, account]);
      await assert.rejects(f.vote("helpful"), /Member verification required/);
    }
    await f.db.query("update auth_private.member_verifications set state='verified' where account_id=$1", [account]);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    await assert.rejects(f.vote("helpful"), /Writing restricted/);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [account]);
    const token = await f.vote("helpful"); assert.ok(token);
    const guest = await answerDetail(f.client(), f.aid), mine = await answerDetail(f.client(userA), f.aid), other = await answerDetail(f.client(userC), f.aid);
    assert.equal(guest.helpful_count, 1); assert.equal(guest.my_helpfulness, null); assert.equal(guest.helpfulness_token, null);
    assert.equal(mine.my_helpfulness, "helpful"); assert.equal(mine.helpfulness_token, token); assert.equal(other.my_helpfulness, null);
    assert.doesNotMatch(JSON.stringify([guest, mine, other]), /actor_account_id|auth_user_id|account_id|email|previous_value|occurred_at/);
    for (const role of ["anon", "authenticated"]) for (const table of ["helpfulness_events", "helpfulness_state"]) {
      const flags = (await f.db.query<{ rls: boolean; access: boolean }>("select relrowsecurity rls,has_table_privilege($1,oid,'SELECT,INSERT,UPDATE,DELETE') access from pg_class where oid=$2::regclass", [role, `qna_private.${table}`])).rows[0];
      assert.equal(flags.rls, true); assert.equal(flags.access, false);
    }
    for (const who of [null, userA, userC]) for (const table of ["helpfulness_events", "helpfulness_state"])
      await assert.rejects(f.asUser(who, tx => tx.query(`select * from qna_private.${table}`)), /permission denied/);
    for (const sql of ["update qna_private.helpfulness_events set occurred_at=now()", "delete from qna_private.helpfulness_events"]) await assert.rejects(f.db.exec(sql), /Immutable helpfulness history/);
  } finally { await f.db.close(); }
});

test("Set/switch/cancel/exact replay and ABA tokens keep one authoritative vote with independent separate counts", async () => {
  const f = await fixture();
  try {
    assert.equal(await f.vote(null), null);
    const t1 = await f.vote("helpful"); assert.ok(t1);
    assert.equal(await f.vote("helpful"), t1); assert.equal(await f.vote("helpful", t1), t1);
    await assert.rejects(f.vote("not_helpful"), /Helpfulness conflict/);
    await assert.rejects(f.query(userA, "select public.set_qna_helpfulness($1,$2,'forged',null) value", [f.aid, f.initial.revision_id]), /Invalid helpfulness/);
    const t2 = await f.vote("not_helpful", t1); assert.ok(t2);
    await f.vote("helpful", null, userC);
    let current = await answerDetail(f.client(), f.aid); assert.deepEqual([current.helpful_count, current.not_helpful_count], [1, 1]);
    const t3 = await f.vote(null, t2); assert.ok(t3); assert.equal(await f.vote(null, t2), t3);
    current = await answerDetail(f.client(userA), f.aid); assert.deepEqual([current.helpful_count, current.not_helpful_count, current.my_helpfulness, current.helpfulness_token], [1, 0, null, t3]);
    const t4 = await f.vote("helpful", t3); assert.ok(t4);
    await assert.rejects(f.vote("helpful"), /Helpfulness conflict/);
    const events = (await f.db.query<{ value: string | null }>("select * from qna_private.helpfulness_events order by occurred_at,event_id")).rows;
    assert.deepEqual(events.map(e => e.value), ["helpful", "not_helpful", "helpful", null, "helpful"]);
    assert.equal((await f.db.query("select * from qna_private.helpfulness_state")).rows.length, 2);
    assert.equal((await questionDetail(f.client(), f.qid)).accepted_answer, null);
    current = await answerDetail(f.client(), f.aid); assert.deepEqual([current.helpful_count, current.not_helpful_count], [2, 0]);
  } finally { await f.db.close(); }
});

test("Every persisted answer change resets only new revision; normalized no-op, accepted snapshot and historical evaluations persist", async () => {
  const f = await fixture();
  try {
    const token = await f.vote("helpful");
    await f.query(userA, "select public.set_qna_acceptance($1,$2,null) value", [f.qid, f.aid]);
    const same = await f.query(userB, "select public.edit_qna_answer($1,$2,'  원래 답변  ','opinion') value", [f.aid, f.initial.revision_id]);
    assert.equal(same, f.initial.revision_id); assert.equal((await answerDetail(f.client(userA), f.aid)).helpfulness_token, token);
    const typo = await f.query<string>(userB, "select public.edit_qna_answer($1,$2,'원래 답변.','opinion') value", [f.aid, same]);
    assert.notEqual(typo, same); let current = await answerDetail(f.client(userA), f.aid);
    assert.deepEqual([current.helpful_count, current.not_helpful_count, current.my_helpfulness, current.helpfulness_token], [0, 0, null, null]);
    await assert.rejects(f.vote("not_helpful", token), /Revision conflict/);
    await f.vote("not_helpful", null, userA, f.aid, typo);
    const type = await f.query<string>(userB, "select public.edit_qna_answer($1,$2,'원래 답변.','experience',null,'2026년') value", [f.aid, typo]);
    current = await answerDetail(f.client(), f.aid); assert.equal(current.revision_id, type); assert.equal(current.created_at, f.initial.created_at);
    assert.deepEqual([current.helpful_count, current.not_helpful_count], [0, 0]);
    const history = await answerHistory(f.client(userA), f.aid, f.qid);
    assert.deepEqual(history.revisions.map(r => [r.helpful_count, r.not_helpful_count]), [[0, 0], [0, 1], [1, 0]]);
    assert.equal((await answerRevision(f.client(), f.aid, f.qid, same)).body, "원래 답변");
    const accepted = (await questionDetail(f.client(), f.qid)).accepted_answer!;
    assert.equal(accepted.accepted_revision_id, same); assert.equal(accepted.changed_since_acceptance, true);
    assert.doesNotMatch(JSON.stringify(history), /my_helpfulness|helpfulness_token|actor_account_id/);
  } finally { await f.db.close(); }
});

test("Voter withdrawal and provider cleanup retain current and historical counts but forbid future votes", async () => {
  const f = await fixture();
  try {
    await f.vote("helpful");
    const revision = await f.query<string>(userB, "select public.edit_qna_answer($1,$2,'새 답변','opinion') value", [f.aid, f.initial.revision_id]);
    const token = await f.vote("not_helpful", null, userA, f.aid, revision);
    const before = (await f.db.query("select * from qna_private.helpfulness_events order by event_id")).rows;
    await f.query(userA, "select public.withdraw_my_account() value");
    await assert.rejects(f.vote("helpful", token, userA, f.aid, revision), /Account withdrawn/);
    await f.db.query("delete from auth.users where id=$1", [userA]);
    const history = await answerHistory(f.client(), f.aid, f.qid);
    assert.deepEqual(history.revisions.map(r => [r.helpful_count, r.not_helpful_count]), [[0, 1], [1, 0]]);
    assert.deepEqual((await f.db.query("select * from qna_private.helpfulness_events order by event_id")).rows, before);
    assert.equal((await answerDetail(f.client(userA), f.aid)).my_helpfulness, null);
  } finally { await f.db.close(); }
});

test("Newest/helpful sorting covers complete 0/1/20/21/41 answer sets before pages and excludes the pin from navigation", async () => {
  const f = await fixture();
  try {
    for (const count of [0, 1, 20, 21, 41]) {
      const qid = await f.query<string>(userA, "select public.create_qna_question($1,'본문','other') value", [`평가 경계 ${count}`]);
      const rows = (await f.db.query<{ answer_id: string; revision_id: string }>("insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at) select $1,(select account_id from auth_private.accounts where auth_user_id=$2),'답변작성자',26,'답변 '||n,'opinion','2026-10-10Z' from generate_series(1,$3)n returning answer_id,revision_id", [qid, userB, count])).rows;
      const newest = rows.map(r => r.answer_id).sort().reverse(), lift = rows.find(r => r.answer_id === newest.at(-1));
      if (lift) await f.vote("helpful", null, userA, lift.answer_id, lift.revision_id);
      for (const pin of [null, ...(rows.length ? [newest[0]] : [])]) {
        await f.query(userA, "select public.set_qna_acceptance($1,$2,null) value", [qid, pin]);
        for (const sort of ["newest", "helpful"]) {
          const regular = newest.filter(id => id !== pin), expected = sort === "helpful" && lift && lift.answer_id !== pin ? [lift.answer_id, ...regular.filter(id => id !== lift.answer_id)] : regular;
          const pages = await Promise.all([1, 2, 3].map(page => questionDetail(f.client(), qid, page, sort)));
          assert.deepEqual(pages.flatMap(p => p.answers.map(a => a.answer_id)), expected);
          assert.deepEqual(pages.map(p => p.has_more), [expected.length > 20, expected.length > 40, false]);
          assert.equal(new Set(pages.flatMap(p => p.answers.map(a => a.answer_id))).size, expected.length);
          for (const p of pages) { assert.equal(p.accepted_answer?.answer_id ?? null, pin); assert.equal(p.question.answer_count, count); }
          for (const row of rows) assert.equal((await answerDetail(f.client(), row.answer_id, qid, sort)).answer_page, row.answer_id === pin ? 1 : 1 + Math.floor(expected.indexOf(row.answer_id) / 20));
        }
      }
    }
    await assert.rejects(questionDetail(f.client(), f.qid, 1, "forged"), /invalid_input/);
    await assert.rejects(f.query(null, "select public.get_public_qna($1,1,20,'forged') value", [f.qid]), /Invalid query/);
    await assert.rejects(f.query(null, "select public.get_public_qna_answer($1,null) value", [f.aid]), /Invalid query/);
  } finally { await f.db.close(); }
});

test("Helpfulness services/forms deny forged, duplicate, missing, malformed and own selections before mutations; DTOs reject corrupt counts", async () => {
  const f = providerFixture(), calls: string[] = [];
  const answer = { answer_id: userB, question_id: userA, revision_id: userC, revision_number: 1, edited_at: null, answer_page: 1,
    body: "답변", answer_type: "opinion", source_description: null, experience_period: null, has_evidence: false, author: { nickname: "답변작성자", cohort: 26, withdrawn: false },
    created_at: "2026-10-10Z", is_mine: false, currentness: { valid_count: 0, changed_count: 0, inaccurate_count: 0, valid_latest_at: null, changed_latest_at: null, inaccurate_latest_at: null, first_changed_report_at: null, last_changed_report_at: null }, helpful_count: 0, not_helpful_count: 0, my_helpfulness: null, helpfulness_token: null };
  let access = "eligible";
  const client = { ...f.client, rpc: async (name: string, args: Record<string, unknown>) => {
    calls.push(name); if (name === "my_qna_access") return { data: access, error: null };
    if (name === "get_public_qna_answer") return { data: answer, error: null };
    if (name === "set_qna_helpfulness") { assert.deepEqual(args, { p_answer_id: userB, p_expected_revision_id: userC, p_value: "helpful", p_expected_event_id: null }); return { data: userC, error: null }; }
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const input = { question_id: userA, answer_id: userB, expected_revision_id: userC, value: "helpful", expected_event_id: null };
  assert.equal(await setHelpfulness(client, input), userC);
  for (const bad of [{ ...input, actor_account_id: userB }, { ...input, expected_event_id: undefined }, { ...input, value: "forged" }]) {
    calls.length = 0; await assert.rejects(setHelpfulness(client, bad), /invalid_input/); assert.ok(!calls.includes("set_qna_helpfulness"));
  }
  answer.is_mine = true; calls.length = 0; await assert.rejects(setHelpfulness(client, input), /forbidden/); assert.ok(!calls.includes("set_qna_helpfulness")); answer.is_mine = false;
  await assert.rejects(setHelpfulness(client, { ...input, expected_revision_id: userA }), /conflict/);
  access = "revoked"; await assert.rejects(setHelpfulness(client, input), /verification_required/);
  for (const corrupt of [{ helpful_count: -1 }, { not_helpful_count: 1.5 }, { helpful_count: Number.MAX_SAFE_INTEGER + 1 }, { my_helpfulness: "forged" }, { my_helpfulness: "helpful" }]) assert.throws(() => answerDTO({ ...answer, ...corrupt }), /unavailable/);
  assert.doesNotMatch(JSON.stringify(answerDTO({ ...answer, actor_account_id: "private", provider_id: "private", voters: ["private"] })), /private|voters|actor|provider/);
  const body = `operation=set_helpfulness&question_id=${userA}&answer_id=${userB}&expected_revision_id=${userC}&expected_event_id=&value=helpful&sort=helpful`;
  const request = (raw: string) => new Request("http://localhost/qna/actions", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: raw });
  assert.equal((await qnaForm(request(body))).get("value"), "helpful");
  for (const raw of [body + "&actor_account_id=" + userA, body + "&value=not_helpful", body.replace("&expected_event_id=", ""), body.replace(`&expected_revision_id=${userC}`, "")]) await assert.rejects(qnaForm(request(raw)), /invalid_input/);
});

test("Populated forward vote migrations rollback/retry without altering baseline data and dump/restore preserves vote states", async () => {
  const f = await databaseFixture({ applyMigrations: false }); let restored: PGlite | undefined;
  try {
    for (const m of f.migrations.slice(0, 29)) await f.db.exec(m.sql);
    for (const [who, name] of [[userA, "질문복원"], [userB, "답변복원"]]) {
      await f.asUser(who, tx => tx.query("select public.ensure_my_account()")); await f.asUser(who, tx => tx.query("select public.set_my_nickname($1)", [name]));
    }
    await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const qid = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('보존 질문','본문','academic') id"))).rows[0].id;
    const aid = (await f.asUser(userB, tx => tx.query<{ id: string }>("select public.create_qna_answer($1,'보존 답변','opinion') id", [qid]))).rows[0].id;
    await f.asUser(userA, tx => tx.query("select public.set_qna_acceptance($1,$2,null)", [qid, aid]));
    const tables = ["auth_private.accounts", "auth_private.member_verifications", "qna_private.questions", "qna_private.answers", "qna_private.answer_revisions", "qna_private.question_revisions", "qna_private.acceptance_state", "qna_private.acceptance_events", "public.notices"];
    const snapshot = async () => Promise.all(tables.map(async table => (await f.db.query(`select to_jsonb(t) value from ${table} t order by to_jsonb(t)::text`)).rows));
    const baseline = await snapshot();
    for (const m of f.migrations.slice(29)) {
      await assert.rejects(f.db.exec(m.sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/); await f.db.exec("rollback");
      assert.deepEqual(await snapshot(), baseline); await f.db.exec(m.sql); assert.deepEqual(await snapshot(), baseline);
    }
    const revision = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.answers where answer_id=$1", [aid])).rows[0].revision_id;
    await f.asUser(userA, tx => tx.query("select public.set_qna_helpfulness($1,$2,'helpful',null)", [aid, revision]));
    const events = (await f.db.query("select * from qna_private.helpfulness_events")).rows;
    const backup = await f.db.dumpDataDir(); restored = new PGlite({ loadDataDir: backup }); await restored.waitReady;
    assert.deepEqual((await restored.query("select * from qna_private.helpfulness_events")).rows, events);
    const read = (await restored.query<{ value: { helpful_count: number } }>("select public.get_public_qna_answer($1,'helpful') value", [aid])).rows[0].value;
    assert.equal(read.helpful_count, 1);
  } finally { await restored?.close(); await f.db.close(); }
});
