import {freshAdminSQL,freshAdminRPC} from '../../auth/admin-form-fixture';
import { moderationRPC } from "./moderation-preconditions";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type postgres from "postgres";
import { qnaFixtures, png } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

type Case = { case_id: string; target_kind: string; target_id: string; status: string; version: string; pending_hide_id: string | null };
type Result = Case & { action_id: string | null; completion: string };
function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u, m], anon } = f;
  let stage = "setup", groups = 0;
  const pass = (label: string) => { groups++; console.log("PASS actual moderation: " + label); };
  const report = (client = u.client, kind = "answer", context = aid, explanation = "원래 신고 설명", reason = "other", contextKind = kind === "question" ? "question" : "answer") =>
    client.rpc("submit_qna_report", { p_target_kind: kind, p_context_kind: contextKind, p_context_id: context, p_reason_code: reason, p_explanation: explanation });
  const ownCase = async (account = u.account_id, kind = "answer", target = aid) => (await sql<Case[]>`select * from qna_private.report_cases
    where reporter_account_id=${account} and target_kind=${kind} and target_id=${target} order by submitted_at desc limit 1`)[0];
  const moderate = (c: Case, op: string, safe: string | null = "소유자에게 공개할 안전 사유", internal: string | null = "공개하지 않을 내부 사유", client = m.client) =>
    moderationRPC(client, "moderate_qna_report", { p_case_id: c.case_id, p_expected_version: c.version, p_operation: op, p_safe_reason: safe, p_internal_reason: internal });
  const completed = async (c: Case, op: string) => { const r = await moderate(c, op); assert.equal(r.error, null); return r.data as Result; };
  const asUser = <T>(id: string, action: (tx: postgres.TransactionSql) => Promise<T>) => sql.begin(async tx => {
    await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`; return action(tx);
  });
  const blocked = async (fragment: string) => {
    for (let attempt = 0; attempt < 60; attempt++) {
      if ((await sql`select exists(select 1 from pg_stat_activity where wait_event_type='Lock' and query like ${"%" + fragment + "%"} and pid<>pg_backend_pid()) value`)[0].value) return;
      await delay(30);
    }
    assert.fail("Expected independent PostgreSQL connection to wait on a lock");
  };
  let qid = "", aid = "";
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    await sql`delete from public.account_profiles where account_id=any(${[u.account_id, m.account_id]}::uuid[])`;
    qid = await createQuestion(a.client, { title: `신고 ${f.tag}`, body: "영구 원본 질문", category: "academic" });
    aid = await createAnswer(b.client, { question_id: qid, body: "영구 원본 공식 답변", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const child = await createAnswer(a.client, { question_id: qid, body: "별도로 숨길 자기 답변", answer_type: "opinion" });
    const revision = (await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    const archived = await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=${aid} order by revision_number`;
    assert.equal((await a.client.rpc("set_qna_acceptance", { p_question_id: qid, p_answer_id: aid, p_expected_event_id: null })).error, null);

    stage = "identity/grants";
    assert.deepEqual((await u.client.rpc("get_my_qna_reporting_access")).data, { can_report: true, is_moderator: false });
    assert.deepEqual((await m.client.rpc("get_my_qna_reporting_access")).data, { can_report: true, is_moderator: true });
    for (const client of [anon, f.admin]) assert.ok((await report(client)).error);
    await sql`update auth.users set email_confirmed_at=null where id=${u.id}`;
    assert.equal((await report()).error?.code, "42501");
    await sql`update auth.users set email_confirmed_at=clock_timestamp() where id=${u.id}`;
    for (const key of ["p_actor_account_id", "p_reporter_account_id", "p_target_account_id"]) assert.ok((await u.client.rpc("submit_qna_report", {
      p_target_kind: "answer", p_context_kind: "answer", p_context_id: aid, p_reason_code: "other", p_explanation: "위조", [key]: b.account_id })).error);
    assert.equal((await report(u.client, "user", u.account_id)).error?.code, "P0002");
    assert.equal((await report(a.client, "user", child)).error?.code, "42501");
    await sql`insert into auth_private.account_capabilities values(${u.account_id},'admin'),(${u.account_id},'verification_reviewer'),(${u.account_id},'notice_source_manager')`;
    assert.equal((await u.client.rpc("get_qna_moderation_queue")).error?.code, "42501");
    for (const table of ["report_cases", "report_submissions", "moderation_events", "moderation_hide_requests", "moderation_actions", "reconsideration_requests", "reconsideration_state", "reconsideration_events"]) {
      for (const role of ["anon", "authenticated", "service_role"]) {
        await assert.rejects(sql.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx.unsafe(`select * from qna_private.${table}`); }), e => (e as { code?: string }).code === "42501");
        const flags = (await sql`select relrowsecurity,has_table_privilege(${role},oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${"qna_private." + table}::regclass`)[0];
        assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
      }
      assert.ok((await m.client.schema("qna_private").from(table).select()).error);
    }
    pass("PostgREST confirmed active unrestricted reporters without profile/verification, explicit capability, forged identities and private SQL/REST grants");

    stage = "duplicate/supplement/quota races";
    const duplicates = await Promise.all([report(), report()]); assert.ok(duplicates.every(r => !r.error)); assert.deepEqual(duplicates[0].data, duplicates[1].data);
    let c = await ownCase();
    assert.equal((await sql`select count(*)::int n from qna_private.report_submissions where case_id=${c.case_id}`)[0].n, 1);
    const originalVersion = c.version;
    const supplements = await Promise.all([report(u.client, "answer", aid, "별도 보충 설명"), report(u.client, "answer", aid, "별도 보충 설명")]);
    assert.ok(supplements.every(r => !r.error)); c = await ownCase(); assert.notEqual(c.version, originalVersion);
    assert.equal((await sql`select count(*)::int n from qna_private.report_submissions where case_id=${c.case_id}`)[0].n, 2);
    const quotas = await Promise.all([1, 2, 3, 4].map(n => report(u.client, "answer", aid, `동시 할당 ${n}`)));
    assert.equal(quotas.filter(r => !r.error).length, 3); assert.equal(quotas.filter(r => r.error?.code === "P0001").length, 1);
    assert.deepEqual((await report()).data, duplicates[0].data);
    assert.equal((await sql`select count(*)::int n from qna_private.report_submissions where reporter_account_id=${u.account_id}`)[0].n, 5);
    await assert.rejects(sql`update qna_private.report_submissions set explanation='변조' where case_id=${c.case_id}`, e => (e as { code?: string }).code === "42501");
    // Seed owned immutable submissions in older slots to exercise the second
    // rolling window without changing any committed allegation timestamps.
    assert.equal((await report(b.client)).error, null); const bCase = await ownCase(b.account_id);
    await sql`insert into qna_private.report_submissions(case_id,reporter_account_id,reason_code,explanation,context_kind,context_id,context_snapshot,submitted_at)
      select ${bCase.case_id},${b.account_id},'other','24시간 이전 보충 '||n,'answer',${aid},'{}'::jsonb,clock_timestamp()-interval '2 hours' from generate_series(1,18) n`;
    await sql`insert into qna_private.report_submissions(case_id,reporter_account_id,reason_code,explanation,context_kind,context_id,context_snapshot,submitted_at)
      select ${bCase.case_id},${b.account_id},'other','하루 이상 이전 보충 '||n,'answer',${aid},'{}'::jsonb,clock_timestamp()-interval '25 hours' from generate_series(1,4) n`;
    assert.equal((await report(b.client, "answer", aid, "24시간 현재 보충")).error, null);
    assert.equal((await report(b.client, "answer", aid, "24시간 초과")).error?.code, "P0001");
    const receipts = (await u.client.rpc("list_my_qna_report_receipts")).data;
    assert.deepEqual(Object.keys(receipts[0]).sort(), ["receipt_id", "status", "submitted_at"]);
    assert.doesNotMatch(JSON.stringify(receipts), /case_id|account_id|reason|explanation|email|internal/);
    pass("independent concurrent identical/supplement requests, one unresolved case, real 5/10m and20/24h quota serialization and coarse receipts");

    stage = "restriction locking";
    const ready = latch(), release = latch();
    const held = asUser(u.id, async tx => { await tx`select public.submit_qna_report('answer','answer',${aid},'other','원래 신고 설명')`; ready.release(); await release.promise; });
    await ready.promise;
    const restriction = sql`update auth_private.operational_restrictions set restricted=true where account_id=${u.account_id}`;
    const restrictionStarted = Promise.resolve(restriction);
    try { await blocked("operational_restrictions"); } finally { release.release(); }
    await held; await restrictionStarted; assert.equal((await report()).error?.code, "42501");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${u.account_id}`;
    pass("held reporter transaction blocks current restriction mutation, then every future submission fails closed");

    stage = "version and capability races";
    c = await ownCase();
    const reviews = await Promise.all([moderate(c, "review"), moderate(c, "review")]);
    assert.ok(reviews.every(r => !r.error)); assert.deepEqual(reviews[0].data, reviews[1].data);
    let reviewing = reviews[0].data as Result;
    assert.equal((await moderate(c, "review", "다른 재시도 사유")).error?.code, "40001");
    const capReady = latch(), capRelease = latch();
    const heldModerator = asUser(m.id, async tx => { await tx`select public.get_qna_moderation_case(${c.case_id})`; capReady.release(); await capRelease.promise; });
    await capReady.promise;
    const revoke = Promise.resolve(sql`delete from auth_private.account_capabilities where account_id=${m.account_id} and capability='qna_moderator'`);
    try { await blocked("account_capabilities"); } finally { capRelease.release(); }
    await heldModerator; await revoke; assert.equal((await moderate(reviewing, "hide")).error?.code, "42501");
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    const details = (await m.client.rpc("get_qna_moderation_case", { p_case_id: c.case_id })).data;
    assert.doesNotMatch(JSON.stringify(details), /auth_user_id|email|proof|recovery|member_verification/);
    pass("version/payload-bound exact replay and actual capability row lock/revocation; necessary case context excludes unrelated identities/proofs");

    stage = "response permit fence";
    const worker = randomUUID();
    const admissionReady = latch(), admissionRelease = latch(), hideReady = latch(), hideRelease = latch();
    let permitId = "", waiting!: Result;
    const heldAdmission = sql.begin(async tx => {
      await tx.unsafe("set local role service_role");
      const admitted = (await tx`select public.begin_qna_evidence_delivery(${aid},${revision},null,'public',${worker}) value`)[0].value;
      permitId = admitted.permit_id; admissionReady.release(); await admissionRelease.promise;
    });
    await admissionReady.promise;
    const heldHide = asUser(m.id, async tx => {
      waiting = (await tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'hide','소유자에게 공개할 안전 사유','공개하지 않을 내부 사유',(public.get_qna_moderation_case($3)->>'target_visibility_version')::uuid,null) value"),[reviewing.case_id,reviewing.version,reviewing.case_id]))[0].value;
      hideReady.release(); await hideRelease.promise;
    });
    let lateAdmission: Awaited<ReturnType<typeof f.admin.rpc>>;
    try {
      await blocked("moderate_qna_report"); admissionRelease.release(); await heldAdmission;
      await hideReady.promise;
      const late = f.admin.rpc("begin_qna_evidence_delivery", { p_answer_id: aid, p_revision_id: revision, p_auth_user_id: null, p_mode: "public", p_worker_id: randomUUID() }).then(r => r);
      await blocked("begin_qna_evidence_delivery"); hideRelease.release(); await heldHide; lateAdmission = await late;
    } finally { admissionRelease.release(); hideRelease.release(); }
    assert.equal(lateAdmission.error?.code, "P0002"); assert.equal(waiting.completion, "waiting");
    assert.equal((await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state, "closing");
    assert.equal((await f.admin.rpc("begin_qna_evidence_delivery", { p_answer_id: aid, p_revision_id: revision, p_auth_user_id: null, p_mode: "public", p_worker_id: randomUUID() })).error?.code, "P0002");
    assert.equal((await freshAdminRPC(m.client,"finalize_qna_hide",{ p_action_id: waiting.action_id, p_expected_version: waiting.version })).data.completion, "waiting");
    assert.ok((await f.admin.rpc("finish_qna_evidence_delivery", { p_permit_id: permitId, p_worker_id: randomUUID() })).error);
    assert.equal((await f.admin.rpc("finish_qna_evidence_delivery", { p_permit_id: permitId, p_worker_id: worker })).error, null);
    const finalized = await freshAdminRPC(m.client,"finalize_qna_hide",{ p_action_id: waiting.action_id, p_expected_version: waiting.version });
    assert.equal(finalized.error, null); const hidden = finalized.data as Result; assert.equal(hidden.completion, "complete");
    assert.deepEqual((await freshAdminRPC(m.client,"finalize_qna_hide",{ p_action_id: waiting.action_id, p_expected_version: waiting.version })).data, hidden);
    const publicHidden = (await anon.rpc("get_public_qna_answer", { p_answer_id: aid })).data;
    assert.doesNotMatch(JSON.stringify(publicHidden), /영구 원본|author|revision|source|evidence|cohort|helpful|currentness|reason/);
    assert.equal((await sql`select count(*)::int n from qna_private.moderation_actions where case_id=${c.case_id}`)[0].n, 1);
    pass("actual admission-before-hide and hide-before-admission PostgreSQL lock orders; closing denies new delivery, wrong worker cannot finish, finalization waits and generic public tombstone closes content");

    stage = "owner recourse/restore";
    await sql`update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=${b.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${b.account_id}`;
    const safeActions = (await b.client.rpc("get_my_qna_moderation_actions")).data;
    assert.doesNotMatch(JSON.stringify(safeActions), /case_id|reporter|internal|공개하지 않을|email|account_id|explanation/);
    const recourse = await b.client.rpc("request_qna_reconsideration", { p_action_id: hidden.action_id, p_explanation: "소유자의 재검토 요청" }); assert.equal(recourse.error, null);
    assert.deepEqual((await b.client.rpc("request_qna_reconsideration", { p_action_id: hidden.action_id, p_explanation: "반복해도 원본 유지" })).data, recourse.data);
    assert.equal((await a.client.rpc("request_qna_reconsideration", { p_action_id: hidden.action_id, p_explanation: "위조 소유자" })).error?.code, "P0002");
    const request = (await sql`select s.* from qna_private.reconsideration_state s join qna_private.reconsideration_requests r using(request_id) where r.action_id=${hidden.action_id}`)[0];
    const requestReview = await freshAdminRPC(m.client,"review_qna_reconsideration",{ p_request_id: request.request_id, p_expected_version: request.version, p_operation: "review", p_safe_reason: null, p_internal_reason: null });
    assert.equal(requestReview.error, null);
    const closed = await freshAdminRPC(m.client,"review_qna_reconsideration",{ p_request_id: request.request_id, p_expected_version: requestReview.data.version, p_operation: "close", p_safe_reason: "안전한 종료 안내", p_internal_reason: "소유자 비공개 기록" }); assert.equal(closed.error, null);
    assert.equal((await b.client.rpc("request_qna_reconsideration", { p_action_id: hidden.action_id, p_explanation: "종료 뒤 재시도" })).data.status, "closed");
    const restored = await completed(hidden, "restore");
    assert.equal((await b.client.rpc("request_qna_reconsideration", { p_action_id: restored.action_id, p_explanation: "다른 조치 별도 권리" })).error, null);
    assert.deepEqual(await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=${aid} order by revision_number`, archived);
    assert.equal((await sql`select answer_id from qna_private.acceptance_events where question_id=${qid}`)[0].answer_id, aid);
    assert.equal((await moderate(reviewing, "hide")).error?.code, "40001");
    pass("active revoked/restricted owners retain private per-action recourse; retry even closed and safe closure audit; restore retains exact content/history/acceptance and rejects ABA");

    stage = "independent child restore/missing targets/lifecycle";
    assert.equal((await report(a.client, "answer", child, "자기 답변 신고")).error, null);
    const childCase = await ownCase(a.account_id, "answer", child); const childHidden = await completed(await completed(childCase, "review"), "hide");
    assert.equal((await report(a.client, "question", qid, "내 질문 신고")).error, null);
    const parentCase = await ownCase(a.account_id, "question", qid), parentHidden = await completed(await completed(parentCase, "review"), "hide");
    await completed(parentHidden, "restore");
    assert.equal((await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${child}`)[0].state, "hidden");
    await completed(childHidden, "restore");
    await sql`delete from qna_private.write_windows where account_id=${a.account_id}`;
    const deleted = await createQuestion(a.client, { title: "삭제 가능한 미답변", body: "보존할 신고 문맥", category: "other" });
    assert.equal((await report(a.client, "question", deleted, "삭제 전 신고")).error, null);
    const deletedRevision = (await sql`select revision_id from qna_private.questions where question_id=${deleted}`)[0].revision_id;
    assert.equal((await a.client.rpc("delete_qna_question", { p_question_id: deleted, p_expected_revision_id: deletedRevision })).error, null);
    const unavailable = await completed(await ownCase(a.account_id, "question", deleted), "review");
    assert.equal((await moderate(unavailable, "hide")).error?.code, "P0002");
    assert.equal((await m.client.rpc("get_qna_moderation_case", { p_case_id: unavailable.case_id })).data.context.available, false);
    await completed(unavailable, "dismiss");
    const preserved = await sql`select to_jsonb(r) value from qna_private.reconsideration_requests r where owner_account_id=${b.account_id} order by request_id`;
    assert.equal((await b.client.rpc("withdraw_my_account")).error, null);
    assert.equal((await b.client.rpc("get_my_qna_moderation_actions")).error?.code, "42501");
    assert.deepEqual(await sql`select to_jsonb(r) value from qna_private.reconsideration_requests r where owner_account_id=${b.account_id} order by request_id`, preserved);
    assert.equal((await report(a.client, "user", aid, "탈퇴 작성자 신고")).error, null);
    const userCase = await ownCase(a.account_id, "user", b.account_id);
    const escalated = await completed(userCase, "escalate"); assert.equal(escalated.status, "escalated");
    assert.equal((await moderate(escalated, "hide")).error?.code, "42501");
    assert.equal((await m.client.rpc("withdraw_my_account")).error, null);
    assert.equal((await m.client.rpc("get_qna_moderation_queue")).error?.code, "42501");
    pass("parent restore leaves independent child hidden; legal unanswered delete retains unavailable context/dismissal; withdrawn author remains a derived user target with escalation only; future owner/moderator access closes while audits survive");
    console.log(`PASS actual isolated report/moderation provider suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual moderation provider", errorClass: e.name, code: e.code,
  source: e.stack?.match(/moderation\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
