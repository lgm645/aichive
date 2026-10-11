import assert from "node:assert/strict";
import { qnaFixtures } from "./fixture";
import { disposableEdge } from "./browser-fixture";
import { pendingConversionFixture } from "./moderation-pending-fixture";

let stage = "startup";
async function run() {
  const f = await qnaFixtures(), { sql, target, users: [ownerQuestion, ownerAnswer, reporter, moderator] } = f;
  let edge: Awaited<ReturnType<typeof disposableEdge>> | undefined, groups = 0;
  const pass = (name: string) => { groups++; console.log("PASS production moderation Edge: " + name); };
  const rpc = async (client: typeof ownerQuestion.client, name: string, args: Record<string, unknown> = {}) => { const r = await client.rpc(name, args); assert.equal(r.error, null); return r.data; };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[ownerQuestion.account_id, ownerAnswer.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${moderator.account_id},'qna_moderator'),(${ownerQuestion.account_id},'admin')`;
    const qid = await rpc(ownerQuestion.client, "create_qna_question", { p_title: `신고 Edge ${f.tag}`, p_body: "보존할 질문 맥락", p_category: "academic" });
    const inert = '<script>window.__moderation_xss=1</script><img src=x onerror="window.__moderation_xss=2"> 숨길 한글 답변';
    const aid = await rpc(ownerAnswer.client, "create_qna_answer", { p_question_id: qid, p_body: inert, p_answer_type: "opinion", p_source_description: null, p_experience_period: null, p_evidence_upload_id: null });
    const original = await rpc(ownerAnswer.client, "get_public_qna_answer", { p_answer_id: aid });
    edge = await disposableEdge(25); const a = await edge.context(), b = await edge.context(), u = await edge.context(), m = await edge.context(), stale = await edge.context(), guest = await edge.context();
    const login = async (ctx: typeof u, user: typeof reporter) => { await ctx.navigate(`${target.origin}/login`); await ctx.submit("login", { email: user.email, password: f.password, next: "/qna" }); await ctx.wait("location.pathname==='/qna'"); };
    for (const [ctx, user] of [[a, ownerQuestion], [b, ownerAnswer], [u, reporter], [m, moderator], [stale, moderator]] as const) await login(ctx, user);
    const entry = `${target.origin}/qna/reports/new?target_kind=answer&context_kind=answer&context_id=${aid}`;
    stage = "report accessibility and mobile";
    await guest.navigate(entry); assert.equal(await guest.evaluate("!!document.querySelector('[value=report]')"), false);
    await u.navigate(entry); assert.equal(await u.evaluate("document.body.innerText.includes('학생 인증 여부와 관계없이') && !!document.querySelector('[value=report]')"), true);
    assert.equal(await u.evaluate(`document.body.innerText.includes(${JSON.stringify(inert)}) && window.__moderation_xss===undefined && !document.querySelector('[onerror]')`), true);
    for (const width of [390, 320]) { await u.viewport(width); await u.navigate(entry); assert.equal(await u.evaluate("document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('form button')].every(b=>b.getBoundingClientRect().height>=40)"), true); await u.evaluate("document.querySelector('form:has([value=report])').scrollIntoView({block:'start'})"); await u.screenshot("report", width); }
    await u.evaluate("document.querySelector('[name=explanation]').value='키보드로 신고한 새로운 공개 맥락';document.querySelector('[name=reason_code]').value='privacy'");
    await u.keyboard('form:has([value=report]) button'); await u.wait("location.pathname==='/qna/reports' && location.search.includes('report_received') && !!document.querySelector('[role=status]')");
    const c = (await sql`select * from qna_private.report_cases where reporter_account_id=${reporter.account_id} and target_id=${aid}`)[0];
    for (const user of f.users) for (const privateValue of [user.id, user.account_id, user.email]) assert.equal(await u.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(privateValue)})`), false);
    pass("guest controls absent; unverified reporter native keyboard submission, inert snapshot text, receipt privacy and 390/320 report form without overflow");

    stage = "moderator gate and conflicting native forms";
    await a.navigate(`${target.origin}/qna/moderation/${c.case_id}`); assert.equal(await a.evaluate("!!document.querySelector('[value=review]')"), false);
    await m.navigate(`${target.origin}/qna/moderation/${c.case_id}`); await stale.navigate(`${target.origin}/qna/moderation/${c.case_id}`);
    assert.equal(await m.evaluate(`document.body.innerText.includes(${JSON.stringify(inert)}) && window.__moderation_xss===undefined && !document.querySelector('[onerror]')`), true);
    await m.submit("review", { internal_reason: "최초 관리자 검토 메모" }); await m.wait("location.search.includes('moderation_updated') && !!document.querySelector('[value=hide]')");
    await stale.submit("review", { internal_reason: "다른 오래된 검토 메모" }); await stale.wait("location.search.includes('conflict') && !!document.querySelector('[role=alert]')");
    await m.submit("hide", { safe_reason: "안전한 작성자 공개 사유", internal_reason: "공개하지 않는 관리자 비밀" }); await m.wait("location.search.includes('moderation_updated') && document.body.innerText.includes('조치됨')");
    for (const ctx of [guest, b, u]) { await ctx.navigate(`${target.origin}/qna/${qid}`); assert.equal(await ctx.evaluate(`document.body.innerText.includes(${JSON.stringify(inert)})`), false); assert.equal(await ctx.evaluate("document.body.innerText.includes('공개하지 않는 관리자 비밀')"), false); }
    pass("admin without Q&A capability cannot inspect; moderator snapshot inert, native state transition/stale conflict; hide withholds content from guest/reporter/owner");

    stage = "restricted owner recourse and mobile";
    await sql`update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=${ownerAnswer.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${ownerAnswer.account_id}`;
    for (const width of [390, 320]) { await b.viewport(width); await b.navigate(`${target.origin}/qna/my-actions`); assert.equal(await b.evaluate("document.documentElement.scrollWidth<=innerWidth && document.body.innerText.includes('안전한 작성자 공개 사유') && !!document.querySelector('[value=reconsider]') && [...document.querySelectorAll('form button')].every(b=>b.getBoundingClientRect().height>=40)"), true); await b.evaluate("document.querySelector('article:has([value=reconsider])').scrollIntoView({block:'start'})"); await b.screenshot("owner", width); }
    assert.equal(await b.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(inert)}) || document.documentElement.innerHTML.includes(${JSON.stringify(c.case_id)}) || document.body.innerText.includes('공개하지 않는 관리자 비밀')`), false);
    await b.submit("reconsider", { explanation: "학생 인증 취소와 활동 제한 중인 작성자의 재검토 맥락" }); await b.wait("location.search.includes('reconsideration_received') && !!document.querySelector('[role=status]') && !document.querySelector('[value=reconsider]')");
    pass("revoked/restricted active owner sees safe action only and submits distinct recourse; 390/320 owner forms readable and no hidden content/internal case data");

    stage = "moderator queue mobile and safe closure";
    for (const width of [390, 320]) { await m.viewport(width); await m.navigate(`${target.origin}/qna/moderation`); assert.equal(await m.evaluate("document.documentElement.scrollWidth<=innerWidth && document.body.innerText.includes('활동 제한 중인 작성자의 재검토 맥락') && [...document.querySelectorAll('form button')].every(b=>b.getBoundingClientRect().height>=40)"), true); await m.evaluate("document.querySelector('article:has([value=review_reconsideration])').scrollIntoView({block:'start'})"); await m.screenshot("moderation", width); }
    await m.submit("review_reconsideration", { internal_reason: "관리자 재검토 비밀" }); await m.wait("!!document.querySelector('[value=close_reconsideration]')");
    await m.submit("close_reconsideration", { safe_reason: "안전한 재검토 결과 전달", internal_reason: "관리자 종결 비밀" }); await m.wait("location.search.includes('reconsideration_updated') && !document.querySelector('[value=close_reconsideration]')");
    await b.navigate(`${target.origin}/qna/my-actions`); assert.equal(await b.evaluate("document.body.innerText.includes('안전한 재검토 결과 전달') && document.body.innerText.includes('재검토 완료') && !document.body.innerText.includes('관리자 종결 비밀') && !document.querySelector('[value=reconsider]')"), true);
    await u.navigate(`${target.origin}/qna/reports`); assert.equal(await u.evaluate("document.body.innerText.includes('처리 완료') && !document.body.innerText.includes('관리자 종결 비밀') && !document.body.innerText.includes('안전한 작성자 공개 사유')"), true);
    pass("390/320 moderator queue no overflow; native recourse review/close, safe owner result and coarse reporter receipt separated; six generated screenshots");

    stage = "restore and capability freshness";
    await m.navigate(`${target.origin}/qna/moderation/${c.case_id}`); await m.submit("restore", { safe_reason: "안전한 복구 공개 사유", internal_reason: "복구 내부 메모" });
    await guest.navigate(`${target.origin}/qna/${qid}`); assert.equal(await guest.evaluate(`document.body.innerText.includes(${JSON.stringify(inert)}) && window.__moderation_xss===undefined`), true);
    assert.equal((await rpc(f.anon, "get_public_qna_answer", { p_answer_id: aid })).revision_id, original.revision_id);
    stage = "pending conversion native forms and mobile";
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${ownerAnswer.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${ownerAnswer.account_id}`;
    const pending = await pendingConversionFixture(f);
    await m.navigate(`${target.origin}/qna/moderation/${pending.caseId}`);
    await m.submit("hide", { safe_reason: "전환 완료 뒤 적용할 사유", internal_reason: "합성 미완료 전환" });
    await m.wait("location.search.includes('moderation_waiting') && !!document.querySelector('[value=finalize_hide]')");
    for (const width of [390, 320]) {
      await m.viewport(width); await m.navigate(`${target.origin}/qna/moderation/${pending.caseId}`);
      assert.equal(await m.evaluate("document.documentElement.scrollWidth<=innerWidth && document.body.innerText.includes('숨김 처리 중 · 완료 대기') && document.body.innerText.includes('원본을 제공할 수 있습니다') && !document.querySelector('[value=restore],[value=hide]') && [...document.querySelectorAll('form button')].every(b=>b.getBoundingClientRect().height>=40)"), true);
      await m.evaluate("document.querySelector('form:has([value=finalize_hide])').scrollIntoView({block:'start'})"); await m.screenshot("moderation", width);
    }
    await m.submit("finalize_hide", {}); await m.wait("location.search.includes('moderation_waiting')"); await pending.freshSource(false);
    assert.equal((await pending.state()).visibility, "closing");
    await pending.recover(); await m.submit("finalize_hide", {});
    await m.wait("location.search.includes('moderation_updated') && !!document.querySelector('[value=restore]') && !document.querySelector('[value=finalize_hide]')");
    assert.equal((await pending.state()).visibility, "hidden"); await pending.freshSource(true);
    pass("390/320 truthful incomplete conversion warning and keyboard/native finalize; still waiting while old origin serves, completes only after verified recovery and old URL closure");
    stage = "capability freshness after pending recovery";
    await sql`delete from auth_private.account_capabilities where account_id=${moderator.account_id} and capability='qna_moderator'`;
    await m.navigate(`${target.origin}/qna/moderation/${c.case_id}`); assert.equal(await m.evaluate("!!document.querySelector('[value=restore],[value=hide],[value=review]')"), false);
    pass("native restore retains original content/revision; moderator capability removal immediately withholds private controls");
    console.log(`PASS production moderation Edge suite: ${groups} groups`);
  } finally { await edge?.close(); await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL production moderation Edge", stage, errorClass: e.name, code: e.code,
  source: e.stack?.match(/moderation-browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
