import { freshAdminSQL } from "../auth/admin-form-fixture";
import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";

// Memory PostgreSQL adversarial model. Actual multi-connection row locks,
// Storage bytes and HTTP response-close fencing require the guarded providers.
const reporter = "44444444-4444-4444-8444-444444444444";
const moderator = "55555555-5555-4555-8555-555555555555";
const worker = "66666666-6666-4666-8666-666666666666";
type Receipt = { receipt_id: string; submitted_at: string; status: string };
type Case = { case_id: string; target_kind: string; target_id: string; status: string; version: string; pending_hide_id: string | null };
type Result = Case & { action_id: string | null; completion: "complete" | "waiting" };

async function fixture() {
  const f = await databaseFixture();
  await f.db.query("insert into auth.users values($1,now()),($2,now())", [reporter, moderator]);
  for (const id of [userA, userB, reporter, moderator]) await f.asUser(id, tx => tx.query("select public.ensure_my_account()"));
  for (const [id, name] of [[userA, "신고질문작성자"], [userB, "신고답변작성자"]]) await f.asUser(id, tx => tx.query("select public.set_my_nickname($1)", [name]));
  const account = async (id: string) => (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [id])).rows[0].account_id;
  const aAccount = await account(userA), bAccount = await account(userB), reporterAccount = await account(reporter), moderatorAccount = await account(moderator);
  await f.db.query("update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any($1::uuid[])", [[aAccount, bAccount]]);
  await f.db.exec("update qna_private.settings set questions_per_window=100,answers_per_window=100,uploads_per_window=100");
  await f.db.query("insert into auth_private.account_capabilities values($1,'qna_moderator')", [moderatorAccount]);
  const query = async <T>(who: string | null, sql: string, values: unknown[] = []) => (await f.asUser(who, tx => tx.query<{ value: T }>(sql, values))).rows[0].value;
  const qid = await query<string>(userA, "select public.create_qna_question('비공개 신고 질문','원본 질문 내용','academic') value");
  const aid = await query<string>(userB, "select public.create_qna_answer($1,'원본 답변 내용','opinion') value", [qid]);
  const self = await query<string>(userA, "select public.create_qna_answer($1,'자기 답변 내용','opinion') value", [qid]);
  const report = (kind = "answer", context = aid, explanation = "검토할 신고 사유", who: string | null = reporter, reason = "other", contextKind = kind === "question" ? "question" : "answer") =>
    query<Receipt>(who, "select public.submit_qna_report($1,$2,$3,$4,$5) value", [kind, contextKind, context, reason, explanation]);
  const cases = async () => (await f.db.query<Case>("select * from qna_private.report_cases order by submitted_at,case_id")).rows;
  const observations = new Map<string, { target_visibility_version: string | null; restore_action_id: string | null }>();
  const moderate = async (c: Case, op: string, safe: string | null = "공개해도 안전한 운영 사유", internal: string | null = "운영 검토 메모", who: string | null = moderator) => {
    let v = null, action = null;
    if (["hide", "restore"].includes(op)) {
      if (!observations.has(c.version)) observations.set(c.version, await query(moderator, "select public.get_qna_moderation_case($1) value", [c.case_id]));
      const d = observations.get(c.version)!; v = d.target_visibility_version; action = op === "restore" ? d.restore_action_id : null;
    }
    return query<Result>(who, freshAdminSQL("select public.moderate_qna_report($1,$2,$3,$4,$5,$6,$7) value"), [c.case_id, c.version, op, safe, internal, v, action]);
  };
  const finalize = (r: Result, who: string | null = moderator) => query<Result>(who, freshAdminSQL("select public.finalize_qna_hide($1,$2) value"), [r.action_id, r.version]);
  const count = async (table: string) => Number((await f.db.query<{ count: number }>(`select count(*) count from qna_private.${table}`)).rows[0].count);
  const access = (who: string | null) => query<{ can_report: boolean; is_moderator: boolean }>(who, "select public.get_my_qna_reporting_access() value");
  const visibility = async (kind: string, id: string) => (await f.db.query<{ state: string }>("select state from qna_private.content_visibility where kind=$1 and target_id=$2", [kind, id])).rows[0].state;
  return { ...f, query, account, aAccount, bAccount, reporterAccount, moderatorAccount, qid, aid, self, report, cases, moderate, finalize, count, access, visibility };
}

for (const kind of ["question", "answer"]) test(`Cross-case ${kind} restore binds canonical latest visibility and owning hide; old case and content ABA deny`, async () => {
  const f = await fixture();
  try {
    const id = kind === "question" ? f.qid : f.aid;
    await f.report(kind, id); await f.report(kind, id, "독립 신고자", userA);
    const cases = await f.cases();
    let first = await f.moderate(cases[0], "review"), second = await f.moderate(cases[1], "review");
    first = await f.moderate(first, "hide"); const oldHide = first.action_id;
    first = await f.moderate(first, "restore");
    const observed = await f.query<{ target_visibility_version: string }>(moderator, "select public.get_qna_moderation_case($1) value", [first.case_id]);
    second = await f.moderate(second, "hide");
    const current = await f.query<{ target_visibility_version: string }>(moderator, "select public.get_qna_moderation_case($1) value", [second.case_id]);
    const stale = [first.case_id, first.version, "restore", "이전 사건 복구", null, observed.target_visibility_version, oldHide];
    const invoke = (args: unknown[]) => f.query<Result>(moderator, freshAdminSQL("select public.moderate_qna_report($1,$2,$3,$4,$5,$6,$7) value"), args);
    await assert.rejects(invoke(stale), /Moderation conflict/);
    await assert.rejects(invoke([...stale.slice(0, 5), current.target_visibility_version, second.action_id]), /Moderation conflict/, "Fresh global tokens cannot confer another case's action ownership");
    assert.equal(await f.visibility(kind, id), "hidden");
    const request = [second.case_id, second.version, "restore", "정상 복구", null, current.target_visibility_version, second.action_id];
    const restored = await invoke(request); assert.deepEqual(await invoke(request), restored);
    assert.equal((await f.db.query<{ restores_action_id: string }>("select restores_action_id from qna_private.moderation_actions where action_id=$1", [restored.action_id])).rows[0].restores_action_id, second.action_id);
    const newer = await f.moderate(restored, "hide");
    await assert.rejects(invoke(request), /Moderation conflict/);
    await assert.rejects(invoke([...request.slice(0, 5), current.target_visibility_version, newer.action_id]), /Moderation conflict/);
    assert.equal(await f.visibility(kind, id), "hidden");
  } finally { await f.db.close(); }
});

test("Reports use active confirmed unrestricted identity, independent of verification/profile; capability is explicit", async () => {
  const f = await fixture();
  try {
    assert.deepEqual(await f.access(reporter), { can_report: true, is_moderator: false });
    assert.deepEqual(await f.access(moderator), { can_report: true, is_moderator: true });
    assert.equal((await f.report()).status, "received");
    await f.db.query("update auth_private.member_verifications set state='revoked' where account_id=$1", [f.reporterAccount]);
    await f.report("answer", f.aid, "인증 취소 뒤에도 신고 가능");
    await f.db.query("insert into auth_private.account_capabilities values($1,'admin'),($1,'verification_reviewer'),($1,'notice_source_manager')", [f.reporterAccount]);
    await assert.rejects(f.query(reporter, "select public.get_qna_moderation_queue() value"), /Q&A moderator required/);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [f.reporterAccount]);
    assert.deepEqual(await f.access(reporter), { can_report: false, is_moderator: false });
    await assert.rejects(f.report("answer", f.aid, "제한 계정 거부"), /Reporting restricted/);
    for (const who of [null, unconfirmed]) await assert.rejects(f.report("answer", f.aid, "익명 거부", who), /permission denied|Authentication required|Email confirmation required/);
    await f.asUser(reporter, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(f.report(), /Account withdrawn|Reporting authentication required/);
    assert.equal(await f.count("report_cases"), 1); assert.equal(await f.count("report_submissions"), 2);
  } finally { await f.db.close(); }
});

test("Target identity is derived only from visible content; self-content allowed, self-user forbidden, withdrawn target retained", async () => {
  const f = await fixture();
  try {
    await f.report("question", f.qid, "내 질문도 신고", userA);
    await f.report("answer", f.self, "내 답변도 신고", userA);
    await assert.rejects(f.report("user", f.self, "내 계정 신고", userA), /Self user report denied/);
    await assert.rejects(f.report("user", f.bAccount), /Report context unavailable/);
    await assert.rejects(f.query(reporter, "select public.submit_qna_report('question','answer',$1,'other','교차 대상') value", [f.aid]), /Invalid report/);
    await f.asUser(userB, tx => tx.query("select public.withdraw_my_account()"));
    const receipt = await f.report("user");
    const c = (await f.cases()).find(c => c.target_kind === "user")!;
    assert.equal(c.target_id, f.bAccount);
    assert.deepEqual(Object.keys(receipt).sort(), ["receipt_id", "status", "submitted_at"]);
    await f.db.query("update qna_private.content_visibility set state='hidden' where kind='answer' and target_id=$1", [f.aid]);
    await assert.rejects(f.report("answer", f.aid), /Report context unavailable/);
    assert.equal(await f.count("report_cases"), 3);
  } finally { await f.db.close(); }
});

test("One unresolved case preserves original immutable allegation, accepts bounded supplements, and charges neither replay nor duplicate", async () => {
  const f = await fixture();
  try {
    const receipt = await f.report(); const initial = (await f.cases())[0];
    assert.deepEqual(await f.report(), receipt);
    assert.deepEqual(await f.report("answer", f.aid, "  검토할 신고 사유  "), receipt);
    await f.report("answer", f.aid, "보충 설명");
    await f.report("answer", f.aid, "보충 설명", reporter, "privacy");
    assert.equal(await f.count("report_cases"), 1); assert.equal(await f.count("report_submissions"), 3);
    const updated = (await f.cases())[0]; assert.notEqual(updated.version, initial.version);
    await assert.rejects(f.moderate(initial, "review"), /Moderation conflict/);
    await assert.rejects(f.db.exec("update qna_private.report_submissions set explanation='변조'"), /Immutable moderation history/);
    await assert.rejects(f.db.exec("delete from qna_private.report_submissions"), /Immutable moderation history/);
    const submissions = (await f.db.query<{ explanation: string }>("select explanation from qna_private.report_submissions order by submitted_at")).rows;
    assert.deepEqual(submissions.map(s => s.explanation), ["검토할 신고 사유", "보충 설명", "보충 설명"]);
    const review = await f.moderate(updated, "review"), dismissed = await f.moderate(review, "dismiss");
    assert.equal(dismissed.status, "dismissed");
    const fresh = await f.report(); assert.notEqual(fresh.receipt_id, receipt.receipt_id); assert.equal(await f.count("report_cases"), 2);
    await assert.rejects(f.report("answer", f.aid, "x".repeat(2001)), /Invalid report/);
    await assert.rejects(f.report("answer", f.aid, "\u202e숨긴 방향"), /Invalid content/);
  } finally { await f.db.close(); }
});

test("User report contexts supplement one stable author target; separate reporters have independent cases", async () => {
  const f = await fixture();
  try {
    const extra = await f.query<string>(userB, "select public.create_qna_answer($1,'같은 작성자의 다른 답변','opinion') value", [f.qid]);
    const original = await f.report("user");
    assert.deepEqual(await f.report("user", extra), original);
    assert.equal(await f.count("report_submissions"), 2);
    const other = await f.report("user", f.aid, "다른 신고자", userA);
    assert.notEqual(other.receipt_id, original.receipt_id); assert.equal(await f.count("report_cases"), 2);
    const c = (await f.cases())[0];
    const escalated = await f.moderate(c, "escalate"); assert.equal(escalated.status, "escalated");
    await assert.rejects(f.moderate(escalated, "hide"), /Account sanctions are unavailable|Invalid report transition/);
    const receipts = await f.query<Receipt[]>(reporter, "select public.list_my_qna_report_receipts() value");
    assert.equal(receipts.length, 1); assert.equal(receipts[0].status, "reviewing");
    assert.doesNotMatch(JSON.stringify(receipts), /case_id|account_id|explanation|reason|email|internal/);
  } finally { await f.db.close(); }
});

test("Combined initial/supplement rolling 5 per 10m quota is atomic in the memory model; replay at the limit stays free", async () => {
  const f = await fixture();
  try {
    const first = await f.report();
    await Promise.all([1, 2, 3, 4].map(n => f.report("answer", f.aid, `보충 ${n}`)));
    assert.equal(await f.count("report_submissions"), 5);
    assert.deepEqual(await f.report(), first);
    await assert.rejects(f.report("answer", f.aid, "여섯 번째"), /Report quota exceeded/);
    assert.equal(await f.count("report_submissions"), 5); assert.equal(await f.count("report_cases"), 1);
  } finally { await f.db.close(); }
});

test("Rolling 24h quota includes old supplements but excludes records older than a day without mutating immutable history", async () => {
  const f = await fixture();
  try {
    await f.report(); const c = (await f.cases())[0];
    await f.db.query(`insert into qna_private.report_submissions(case_id,reporter_account_id,reason_code,explanation,context_kind,context_id,context_snapshot,submitted_at)
      select $1,$2,'other','이전 보충 '||n,'answer',$3,'{}'::jsonb,clock_timestamp()-interval '2 hours' from generate_series(1,18) n`, [c.case_id, f.reporterAccount, f.aid]);
    await f.db.query(`insert into qna_private.report_submissions(case_id,reporter_account_id,reason_code,explanation,context_kind,context_id,context_snapshot,submitted_at)
      select $1,$2,'other','오래된 보충 '||n,'answer',$3,'{}'::jsonb,clock_timestamp()-interval '25 hours' from generate_series(1,4) n`, [c.case_id, f.reporterAccount, f.aid]);
    // Only two submissions are inside ten minutes. A failure on the next one
    // therefore proves the day window independently of the short-window guard.
    await f.report("answer", f.aid, "현재 보충");
    await assert.rejects(f.report("answer", f.aid, "24시간 한도"), /Report quota exceeded/);
    assert.equal(await f.count("report_submissions"), 24);
  } finally { await f.db.close(); }
});

test("Moderator transitions bind expected version, actor and payload; exact replay/no-op and ABA do not pollute audit", async () => {
  const f = await fixture();
  try {
    await f.report(); const initial = (await f.cases())[0];
    for (const who of [null, reporter, userA, unconfirmed]) await assert.rejects(f.moderate(initial, "review", null, null, who), /permission denied|Q&A moderator required/);
    await assert.rejects(f.moderate(initial, "hide"), /Invalid report transition/);
    const review = await f.moderate(initial, "review"); assert.equal(await f.count("moderation_events"), 1);
    assert.deepEqual(await f.moderate(initial, "review"), review);
    assert.deepEqual(await f.moderate(review, "review"), { ...review, action_id: null });
    await assert.rejects(f.moderate(initial, "review", "바꾼 사유"), /Moderation conflict/);
    await assert.rejects(f.moderate(review, "hide", null), /Invalid moderation action/);
    const hidden = await f.moderate(review, "hide"); assert.equal(hidden.status, "action_taken"); assert.equal(hidden.completion, "complete");
    assert.deepEqual(await f.moderate(review, "hide"), hidden);
    const restored = await f.moderate(hidden, "restore"); assert.equal(await f.visibility("answer", f.aid), "visible");
    const hiddenAgain = await f.moderate(restored, "hide"); assert.equal(await f.visibility("answer", f.aid), "hidden");
    await assert.rejects(f.moderate(review, "hide"), /Moderation conflict/);
    await assert.rejects(f.moderate(hiddenAgain, "restore", " "), /Invalid moderation action/);
    assert.equal(await f.count("moderation_actions"), 3); assert.equal(await f.count("moderation_events"), 6);
    for (const table of ["moderation_events", "moderation_actions", "moderation_hide_requests"]) await assert.rejects(f.db.exec(`delete from qna_private.${table}`), /Immutable moderation history/);
    await f.db.query("delete from auth_private.account_capabilities where account_id=$1 and capability='qna_moderator'", [f.moderatorAccount]);
    await assert.rejects(f.moderate(hiddenAgain, "restore"), /Q&A moderator required/);
    assert.equal(await f.count("moderation_actions"), 3);
  } finally { await f.db.close(); }
});

test("Parent hide/restore preserves content, immutable revisions, acceptance/votes and independently hidden child", async () => {
  const f = await fixture();
  try {
    const revision = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.answers where answer_id=$1", [f.aid])).rows[0].revision_id;
    await f.query(userA, "select public.set_qna_acceptance($1,$2,null) value", [f.qid, f.aid]);
    await f.query(userA, "select public.set_qna_helpfulness($1,$2,'helpful',null) value", [f.aid, revision]);
    const before = JSON.stringify((await f.db.query("select * from qna_private.answers order by answer_id")).rows);
    const revisions = await f.count("answer_revisions");
    await f.report("question", f.qid); await f.report();
    const parent = (await f.cases()).find(c => c.target_kind === "question")!, child = (await f.cases()).find(c => c.target_kind === "answer")!;
    const childHidden = await f.moderate(await f.moderate(child, "review"), "hide");
    const parentHidden = await f.moderate(await f.moderate(parent, "review"), "hide");
    assert.equal(await f.visibility("question", f.qid), "hidden");
    await f.moderate(parentHidden, "restore");
    assert.equal(await f.visibility("question", f.qid), "visible"); assert.equal(await f.visibility("answer", f.aid), "hidden");
    assert.equal(await f.visibility("answer", f.self), "visible");
    assert.equal(JSON.stringify((await f.db.query("select * from qna_private.answers order by answer_id")).rows), before);
    assert.equal(await f.count("answer_revisions"), revisions); assert.equal(await f.count("acceptance_events"), 1); assert.equal(await f.count("helpfulness_events"), 1);
    await f.moderate(childHidden, "restore"); assert.equal(await f.visibility("answer", f.aid), "visible");
  } finally { await f.db.close(); }
});

test("Hide fences admissions before completion, waits indefinitely for ordinary permits, and ignores separately authorized moderator permits", async () => {
  const f = await fixture();
  try {
    // Synthetic FK-consistent permit setup models already admitted HTTP workers;
    // actual response-close ownership and byte ordering are provider obligations.
    const evidence = await f.query<string>(userB, "select public.begin_qna_evidence($1,'image/png',100) value", [f.qid]);
    const revision = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.answers where answer_id=$1", [f.aid])).rows[0].revision_id;
    const permit = (await f.db.query<{ permit_id: string }>(`insert into qna_private.evidence_serving_permits(question_id,answer_id,revision_id,evidence_id,mode,worker_id,created_at)
      values($1,$2,$3,$4,'public',$5,clock_timestamp()-interval '3 days') returning permit_id`, [f.qid, f.aid, revision, evidence, worker])).rows[0].permit_id;
    await f.report(); const c = (await f.cases())[0];
    const review = await f.moderate(c, "review"), waiting = await f.moderate(review, "hide");
    assert.equal(waiting.completion, "waiting"); assert.equal(waiting.status, "reviewing"); assert.equal(await f.visibility("answer", f.aid), "closing");
    assert.equal(await f.count("moderation_actions"), 0); assert.deepEqual(await f.finalize(waiting), waiting);
    assert.deepEqual(await f.moderate(review, "hide"), waiting);
    await assert.rejects(f.report("answer", f.aid, "닫히는 중 새 신고"), /Report context unavailable/);
    await assert.rejects(f.moderate(waiting, "dismiss"), /Hide is waiting/);
    await assert.rejects(f.db.query("select public.finish_qna_evidence_delivery($1,$2)", [permit, reporter]), /Evidence delivery unavailable/);
    assert.equal((await f.finalize(waiting)).completion, "waiting");
    await f.db.query("select public.finish_qna_evidence_delivery($1,$2)", [permit, worker]);
    await f.db.query(`insert into qna_private.evidence_serving_permits(question_id,answer_id,revision_id,evidence_id,mode,worker_id)
      values($1,$2,$3,$4,'moderator',$5)`, [f.qid, f.aid, revision, evidence, worker]);
    const done = await f.finalize(waiting); assert.equal(done.status, "action_taken"); assert.equal(done.completion, "complete");
    assert.equal(await f.visibility("answer", f.aid), "hidden"); assert.equal(await f.count("moderation_actions"), 1);
    assert.deepEqual(await f.finalize(waiting), done);
    await f.moderate(done, "restore"); await assert.rejects(f.finalize(waiting), /Moderation conflict/);
  } finally { await f.db.close(); }
});

test("Owner recourse exposes only safe actions, survives restriction/revocation, is once per action even after closure, and audits safe closure", async () => {
  const f = await fixture();
  try {
    await f.report(); const hidden = await f.moderate(await f.moderate((await f.cases())[0], "review"), "hide", "안전 사유", "신고자 비밀 내부 메모");
    await f.db.query("update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=$1", [f.bAccount]);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [f.bAccount]);
    const actions = await f.query<{ action_id: string; safe_reason: string; reconsideration: unknown }[]>(userB, "select public.get_my_qna_moderation_actions() value");
    assert.equal(actions.length, 1); assert.equal(actions[0].safe_reason, "안전 사유");
    assert.doesNotMatch(JSON.stringify(actions), /case_id|reporter|internal|account_id|신고자 비밀|email|explanation/);
    const request = () => f.query<Receipt>(userB, "select public.request_qna_reconsideration($1,$2) value", [hidden.action_id, "소유자의 재검토 설명"]);
    const first = await request(); assert.deepEqual(await request(), first);
    await assert.rejects(f.query(userA, "select public.request_qna_reconsideration($1,'소유자 아님') value", [hidden.action_id]), /Owner action unavailable/);
    let state = (await f.db.query<{ request_id: string; version: string }>("select * from qna_private.reconsideration_state")).rows[0];
    const review = await f.query<{ request_id: string; version: string }>(moderator, freshAdminSQL("select public.review_qna_reconsideration($1,$2,'review',null,null) value"), [state.request_id, state.version]);
    await assert.rejects(f.query(moderator, freshAdminSQL("select public.review_qna_reconsideration($1,$2,'close',' ',null) value"), [review.request_id, review.version]), /Invalid reconsideration action/);
    const closed = await f.query<{ request_id: string; version: string; status: string }>(moderator, freshAdminSQL("select public.review_qna_reconsideration($1,$2,'close','안전한 종료 사유','비공개 검토 메모') value"), [review.request_id, review.version]);
    assert.equal((await request()).status, "closed"); assert.equal((await request()).receipt_id, first.receipt_id);
    assert.deepEqual(await f.query(moderator, freshAdminSQL("select public.review_qna_reconsideration($1,$2,'close','안전한 종료 사유','비공개 검토 메모') value"), [review.request_id, review.version]), closed);
    assert.equal(await f.count("reconsideration_requests"), 1); assert.equal(await f.count("reconsideration_events"), 2);
    const owner = await f.query<unknown>(userB, "select public.get_my_qna_moderation_actions() value");
    assert.match(JSON.stringify(owner), /안전한 종료 사유/); assert.doesNotMatch(JSON.stringify(owner), /비공개 검토 메모|신고자 비밀/);
    const restored = await f.moderate(hidden, "restore");
    await f.query(userB, "select public.request_qna_reconsideration($1,'다른 조치의 별도 권리') value", [restored.action_id]);
    assert.equal(await f.count("reconsideration_requests"), 2);
    for (const table of ["reconsideration_requests", "reconsideration_events"]) await assert.rejects(f.db.exec(`delete from qna_private.${table}`), /Immutable moderation history/);
    await f.asUser(userB, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(request(), /Active owner required/); await assert.rejects(f.query(userB, "select public.get_my_qna_moderation_actions() value"), /Active owner required/);
    assert.equal(await f.count("reconsideration_requests"), 2);
  } finally { await f.db.close(); }
});

test("Deleted targets retain immutable context and permit dismissal, while hiding an unavailable target never claims an action", async () => {
  const f = await fixture();
  try {
    const unanswered = await f.query<string>(userA, "select public.create_qna_question('삭제할 미답변 질문','원래 신고된 내용','other') value");
    await f.report("question", unanswered);
    const revision = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.questions where question_id=$1", [unanswered])).rows[0].revision_id;
    await f.query(userA, "select public.delete_qna_question($1,$2) value", [unanswered, revision]);
    const c = (await f.cases())[0], review = await f.moderate(c, "review");
    const detail = await f.query<{ context: { available: boolean }; submissions: { context_snapshot: { body: string } }[] }>(moderator, "select public.get_qna_moderation_case($1) value", [c.case_id]);
    assert.equal(detail.context.available, false); assert.equal(detail.submissions[0].context_snapshot.body, "원래 신고된 내용");
    await assert.rejects(f.moderate(review, "hide"), /Moderation target unavailable/);
    assert.equal(await f.count("moderation_actions"), 0); assert.equal((await f.moderate(review, "dismiss")).status, "dismissed");
  } finally { await f.db.close(); }
});

test("All new private moderation tables/helper functions deny browser roles; moderator DTOs exclude unrelated auth/proof metadata", async () => {
  const f = await fixture();
  try {
    await f.report();
    const tables = ["report_cases", "report_submissions", "moderation_events", "moderation_hide_requests", "moderation_actions", "reconsideration_requests", "reconsideration_state", "reconsideration_events"];
    for (const who of [null, reporter, moderator]) for (const table of tables) {
      await assert.rejects(f.asUser(who, tx => tx.query(`select * from qna_private.${table}`)), /permission denied/);
      await assert.rejects(f.asUser(who, tx => tx.query(`delete from qna_private.${table}`)), /permission denied/);
    }
    for (const table of tables) assert.equal((await f.db.query<{ allowed: boolean }>("select has_table_privilege('service_role',$1::regclass,'SELECT,INSERT,UPDATE,DELETE') allowed", [`qna_private.${table}`])).rows[0].allowed, false);
    for (const signature of ["public.submit_qna_report(text,text,uuid,text,text)", "public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid,uuid,uuid)", "public.finalize_qna_hide(uuid,uuid,uuid,uuid)", "public.get_qna_moderation_case(uuid)", "public.request_qna_reconsideration(uuid,text)"]) {
      assert.equal((await f.db.query<{ allowed: boolean }>("select has_function_privilege('service_role',$1::regprocedure,'EXECUTE') allowed", [signature])).rows[0].allowed, false);
      assert.equal((await f.db.query<{ allowed: boolean }>("select has_function_privilege('authenticated',$1::regprocedure,'EXECUTE') allowed", [signature])).rows[0].allowed, true);
    }
    for (const helper of ["reporter_id()", "recourse_owner_id()", "require_moderator()", "moderator_id()"])
      await assert.rejects(f.query(moderator, `select qna_private.${helper} value`), /permission denied/);
    const c = (await f.cases())[0];
    const detail = await f.query(moderator, "select public.get_qna_moderation_case($1) value", [c.case_id]);
    const queue = await f.query(moderator, "select public.get_qna_moderation_queue() value");
    assert.doesNotMatch(JSON.stringify([detail, queue]), /auth_user_id|email|member_verification|proof|recovery|operational_restrictions/);
    await f.asUser(moderator, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(f.query(moderator, "select public.get_qna_moderation_case($1) value", [c.case_id]), /Q&A moderator required/);
    assert.equal(await f.count("report_submissions"), 1);
  } finally { await f.db.close(); }
});
