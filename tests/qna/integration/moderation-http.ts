import {freshAdminForm} from '../../auth/admin-form-fixture';
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { load } from "cheerio";
import { qnaFixtures } from "./fixture";
import { pendingConversionFixture } from "./moderation-pending-fixture";

let stage = "startup";
async function run() {
  const f = await qnaFixtures(), { sql, target, users: [a, b, u, m] } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS production moderation HTTP: " + name); };
  const browser = () => {
    const jar = new Map<string, string>();
    return { jar, request: async (path: string, body?: URLSearchParams | string, origin = target.origin, type?: string) => {
      const r = await fetch(new URL(path, target.origin), { method: body === undefined ? "GET" : "POST", redirect: "manual", signal: AbortSignal.timeout(20000),
        headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body === undefined ? {} : { Origin: origin }), ...(type ? { "Content-Type": type } : {}) }, body });
      for (const raw of r.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = pair.slice(split + 1); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      assert.match(r.headers.get("cache-control") ?? "", /private/); assert.match(r.headers.get("cache-control") ?? "", /no-store/);
      if (r.headers.has("location")) assert.equal(new URL(r.headers.get("location")!).origin, target.origin); return r;
    } };
  };
  const ca = browser(), cb = browser(), cu = browser(), cm = browser(), guest = browser();
  const form = async (value: Record<string, string>) => new URLSearchParams({...['review','escalate','dismiss','hide','restore','finalize_hide','review_reconsideration','close_reconsideration'].includes(value.operation)?await freshAdminForm(m.client,'moderate_qna_report'):{},...value});
  const message = (r: Response) => new URL(r.headers.get("location")!).searchParams.get("message");
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown> = {}) => { const r = await client.rpc(name, args); assert.equal(r.error, null); return r.data; };
  const report = async (kind: string, context: string, id: string, explanation = "새로운 신고 맥락") => await form({ operation: "report", target_kind: kind, context_kind: context, context_id: id, reason_code: "privacy", explanation });
  const caseRow = async (id: string) => (await sql`select * from qna_private.report_cases where case_id=${id}`)[0];
  const moderate = async (id: string, operation: string, safe_reason = "안전한 공개 사유", internal_reason = "관리자 내부 비밀") => {
    const row = await caseRow(id), read = await m.client.rpc("get_qna_moderation_case", { p_case_id: id });
    if (read.error) assert.equal(read.error.code, "42501");
    const detail = read.data ?? { target_visibility_version: "", restore_action_id: "" };
    return cm.request("/qna/moderation/actions", await form({ operation, case_id: id, expected_version: row.version, safe_reason, internal_reason,
      ...(["hide", "restore"].includes(operation) ? { expected_visibility_version: detail.target_visibility_version } : {}),
      ...(operation === "restore" ? { hide_action_id: detail.restore_action_id } : {}) }));
  };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator'),(${a.account_id},'admin')`;
    for (const [ctx, user] of [[ca, a], [cb, b], [cu, u], [cm, m]] as const) assert.equal((await ctx.request("/auth/actions", await form({ operation: "login", email: user.email, password: f.password, next: "/qna" }))).status, 303);
    const qid = await rpc(a.client, "create_qna_question", { p_title: `신고 HTTP ${f.tag}`, p_body: "보존할 질문 내용", p_category: "academic" });
    const secret = `숨길 답변 ${f.tag}`, body = `<script>window.__moderation_xss=1</script> ${secret}`;
    const aid = await rpc(b.client, "create_qna_answer", { p_question_id: qid, p_body: body, p_answer_type: "opinion", p_source_description: null, p_experience_period: null, p_evidence_upload_id: null });
    const original = await rpc(b.client, "get_public_qna_answer", { p_answer_id: aid });
    const entry = `/qna/reports/new?target_kind=answer&context_kind=answer&context_id=${aid}`;

    stage = "report eligibility and safe context";
    await sql`delete from public.account_profiles where account_id=${u.account_id}`;
    const entryHtml = await (await cu.request(entry)).text(); assert.equal(load(entryHtml)('[value=report]').length, 1); assert.ok(entryHtml.includes("학생 인증 여부와 관계없이"));
    assert.equal(message(await guest.request("/qna/reports/actions", await report("answer", "answer", aid))), "unauthenticated");
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${u.account_id}`;
    assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid))), "restricted");
    assert.equal(load(await (await cu.request(entry)).text())('[value=report]').length, 0);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${u.account_id}`;
    assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid))), "report_received");
    const c = (await sql`select * from qna_private.report_cases where reporter_account_id=${u.account_id} and target_id=${aid}`)[0];
    assert.equal(message(await cb.request("/qna/reports/actions", await report("answer", "answer", aid))), "report_received");
    assert.equal(message(await ca.request("/qna/reports/actions", await report("question", "question", qid))), "report_received");
    assert.equal(message(await ca.request("/qna/reports/actions", await report("user", "question", qid))), "forbidden");
    assert.equal(message(await ca.request("/qna/reports/actions", await report("user", "answer", aid))), "report_received");
    pass("unverified active reporter without profile succeeds; guest/restricted denied; self content allowed, self account denied, user target derived from public context");

    stage = "replay, supplements and hostile forms";
    assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid))), "report_received");
    for (let i = 0; i < 4; i++) assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid, `보충 맥락 ${i}`))), "report_received");
    assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid, "제한 초과"))), "rate_limited");
    assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid))), "report_received");
    assert.equal(Number((await sql`select count(*) n from qna_private.report_submissions where case_id=${c.case_id}`)[0].n), 5);
    const bad = await report("answer", "answer", aid); bad.append("actor_account_id", a.account_id);
    assert.equal(message(await cu.request("/qna/reports/actions", bad)), "invalid_input");
    const duplicate = await report("answer", "answer", aid); duplicate.append("context_id", randomUUID());
    assert.equal(message(await cu.request("/qna/reports/actions", duplicate)), "invalid_input");
    assert.equal(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid), "https://attacker.invalid")), "forbidden");
    for (const badBody of ["operation=report&context_id=%FF", "operation=report&" + "x".repeat(33000)]) assert.equal(message(await cu.request("/qna/reports/actions", badBody, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    pass("one unresolved case, exact replay/no-op does not consume quota, supplements share 5/10m quota; duplicate/actor/malformed/oversize/foreign Origin rejected");

    stage = "moderator isolation and state conflict";
    for (const ctx of [guest, cu, ca]) { const html = await (await ctx.request(`/qna/moderation/${c.case_id}`)).text(); assert.ok(!html.includes(secret)); assert.equal(load(html)('[value=review]').length, 0); }
    const before = await caseRow(c.case_id);
    assert.equal(message(await ca.request("/qna/moderation/actions", await form({ operation: "review", case_id: c.case_id, expected_version: before.version }))), "forbidden");
    assert.equal(message(await moderate(c.case_id, "review", "", "검토 시작")), "moderation_updated");
    assert.equal(message(await cm.request("/qna/moderation/actions", await form({ operation: "hide", case_id: c.case_id, expected_version: before.version, safe_reason: "이전 화면 사유", internal_reason: "" }))), "invalid_input");
    const moderatorHtml = await (await cm.request(`/qna/moderation/${c.case_id}`)).text(); assert.ok(load(moderatorHtml)('article').text().includes(body)); assert.equal(load(moderatorHtml)('article script,[onerror]').length, 0);
    for (const user of f.users) for (const privateValue of [user.id, user.email]) assert.ok(!moderatorHtml.includes(privateValue));
    const userCase = (await sql`select * from qna_private.report_cases where reporter_account_id=${a.account_id} and target_kind='user'`)[0];
    assert.equal(message(await moderate(userCase.case_id, "escalate", "", "별도 검토")), "moderation_updated");
    pass("admin alone and ordinary reporters cannot inspect/moderate; stale version conflicts; snapshots escaped and no Auth/email metadata; user report escalates without account sanction");

    stage = "hide, owner access and recourse";
    assert.equal(message(await moderate(c.case_id, "hide")), "moderation_updated");
    const hidden = await caseRow(c.case_id); assert.equal(hidden.status, "action_taken");
    const action = (await sql`select * from qna_private.moderation_actions where case_id=${c.case_id} and operation='hide'`)[0];
    for (const ctx of [guest, cb, cu]) for (const path of [`/qna/${qid}`, `/qna/${qid}/answers/${aid}/history`, `/qna/${qid}/answers/${aid}/revisions/${original.revision_id}`]) { const html = await (await ctx.request(path)).text(); assert.ok(!html.includes(secret)); assert.ok(!html.includes("관리자 내부 비밀")); }
    await sql`update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=${b.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${b.account_id}`;
    const ownerHtml = await (await cb.request("/qna/my-actions")).text(); assert.equal(load(ownerHtml)('[value=reconsider]').length, 1); assert.ok(ownerHtml.includes("안전한 공개 사유")); assert.ok(!ownerHtml.includes(secret) && !ownerHtml.includes("관리자 내부 비밀") && !ownerHtml.includes(c.case_id));
    assert.equal(message(await cu.request("/qna/my-actions/actions", await form({ operation: "reconsider", action_id: action.action_id, explanation: "다른 작성자" }))), "not_found");
    const recourse = await form({ operation: "reconsider", action_id: action.action_id, explanation: "제한된 활성 작성자의 재검토 맥락" });
    assert.equal(message(await cb.request("/qna/my-actions/actions", recourse)), "reconsideration_received"); assert.equal(message(await cb.request("/qna/my-actions/actions", recourse)), "reconsideration_received");
    assert.equal(Number((await sql`select count(*) n from qna_private.reconsideration_requests where action_id=${action.action_id}`)[0].n), 1);
    const request = (await sql`select r.request_id,s.version from qna_private.reconsideration_requests r join qna_private.reconsideration_state s using(request_id) where r.action_id=${action.action_id}`)[0];
    assert.equal(message(await cm.request("/qna/moderation/actions", await form({ operation: "review_reconsideration", request_id: request.request_id, expected_version: request.version }))), "reconsideration_updated");
    const reviewed = (await sql`select * from qna_private.reconsideration_state where request_id=${request.request_id}`)[0];
    assert.equal(message(await cm.request("/qna/moderation/actions", await form({ operation: "close_reconsideration", request_id: request.request_id, expected_version: reviewed.version, safe_reason: "안전한 재검토 결과", internal_reason: "재검토 내부 비밀" }))), "reconsideration_updated");
    const resultHtml = await (await cb.request("/qna/my-actions")).text(); assert.ok(resultHtml.includes("안전한 재검토 결과")); assert.ok(!resultHtml.includes("재검토 내부 비밀")); assert.equal(load(resultHtml)('[value=reconsider]').length, 0);
    pass("hidden current/revision/history absent to guest/reporter/owner; safe owner action and restricted/revoked recourse work once per action; only safe closure exposed");

    stage = "receipt privacy, restore and lifecycle";
    const receiptsHtml = await (await cu.request("/qna/reports")).text(); assert.ok(receiptsHtml.includes(c.receipt_id)); assert.ok(receiptsHtml.includes("처리 완료"));
    for (const unknown of ["__proto__", "constructor", "toString", "<script>alert(1)</script>"]) assert.equal((await cu.request(`/qna/reports?message=${encodeURIComponent(unknown)}`)).status, 200);
    for (const user of f.users) for (const privateValue of [user.id, user.account_id, user.email]) assert.ok(!receiptsHtml.includes(privateValue));
    assert.ok(!receiptsHtml.includes(c.case_id) && !receiptsHtml.includes("관리자 내부 비밀") && !receiptsHtml.includes("보충 맥락"));
    assert.equal(message(await moderate(c.case_id, "restore", "안전한 복구 사유")), "moderation_updated");
    assert.equal((await rpc(f.anon, "get_public_qna_answer", { p_answer_id: aid })).revision_id, original.revision_id);
    assert.equal((await rpc(f.anon, "get_public_qna_answer", { p_answer_id: aid })).body, body);
    stage = "unfinished conversion is visibly waiting until physical closure";
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${b.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${b.account_id}`;
    const pending = await pendingConversionFixture(f);
    assert.equal(message(await moderate(pending.caseId, "hide")), "moderation_waiting");
    const pendingState = await pending.state(); assert.equal(pendingState.visibility, "closing");
    const finalize = async () => cm.request("/qna/moderation/actions", await form({ operation: "finalize_hide", case_id: pending.caseId, action_id: pendingState.pending_hide_id, expected_version: pendingState.version }));
    const waitingHtml = await (await cm.request(`/qna/moderation/${pending.caseId}`)).text();
    assert.ok(waitingHtml.includes("숨김 처리 중 · 완료 대기") && waitingHtml.includes("원본을 제공할 수 있습니다") && waitingHtml.includes("보안 처리 상태 다시 확인"));
    assert.equal(load(waitingHtml)('[value=restore],[value=hide]').length, 0);
    assert.equal(message(await finalize()), "moderation_waiting"); await pending.freshSource(false);
    assert.equal((await guest.request(`/qna/evidence/${pending.answerId}`)).status, 404);
    await pending.recover(); assert.equal(message(await finalize()), "moderation_updated");
    assert.equal((await pending.state()).visibility, "hidden"); await pending.freshSource(true);
    pass("actual legacy object remains fresh-readable only during disclosed closing/waiting; native finalize stays waiting until verified conversion retires it, then hidden and old URL deny");
    stage = "capability and lifecycle freshness";
    await sql`delete from auth_private.account_capabilities where account_id=${m.account_id} and capability='qna_moderator'`;
    assert.equal(load(await (await cm.request(`/qna/moderation/${c.case_id}`)).text())('[value=restore]').length, 0);
    assert.equal(message(await moderate(c.case_id, "restore")), "forbidden");
    assert.equal((await u.client.rpc("withdraw_my_account")).error, null);
    assert.ok(["withdrawn", "unauthenticated"].includes(message(await cu.request("/qna/reports/actions", await report("answer", "answer", aid))) ?? ""));
    pass("reporter receipt contains only own receipt/time/coarse status; restore preserves original revision; live capability revoke and stale withdrawn cookies deny");
    console.log(`PASS production moderation HTTP suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL production moderation HTTP", stage, errorClass: e.name, code: e.code,
  source: e.stack?.match(/moderation-http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
