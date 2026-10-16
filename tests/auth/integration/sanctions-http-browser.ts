import assert from "node:assert/strict";
import { load } from "cheerio";
import { sanctionFixture } from "./sanction-fixture";
import { disposableEdge } from "../../qna/integration/browser-fixture";

let stage = "setup";
async function run() {
  const f = await sanctionFixture(), { target, sql, owner, manager, moderator, rpc } = f;
  let edge: Awaited<ReturnType<typeof disposableEdge>> | undefined;
  const browser = () => {
    const jar = new Map<string, string>();
    return { request: async (path: string, body?: URLSearchParams | string, origin = target.origin, type?: string) => {
      const r = await fetch(new URL(path, target.origin), { method: body === undefined ? "GET" : "POST", redirect: "manual", signal: AbortSignal.timeout(20000), headers: {
        Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body === undefined ? {} : { Origin: origin }), ...(type ? { "Content-Type": type } : {}) }, body });
      for (const raw of r.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = pair.slice(split + 1); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      assert.match(r.headers.get("cache-control") ?? "", /private/); assert.match(r.headers.get("cache-control") ?? "", /no-store/);
      if (r.headers.has("location")) assert.equal(new URL(r.headers.get("location")!).origin, target.origin); return r;
    } };
  };
  const member = browser(), admin = browser(), mod = browser(), guest = browser();
  const message = (r: Response) => new URL(r.headers.get("location")!).searchParams.get("message");
  const detailPath = `/admin/account-sanctions/${f.caseId}`, actionPath = "/admin/account-sanctions/actions";
  const form = async (operation: string, path = detailPath) => {
    const $ = load(await (await admin.request(path)).text()), node = $(`form:has([name=operation][value=${operation}])`).first(); assert.equal(node.length, 1, `Form ${operation}`);
    const p = new URLSearchParams(); node.find("input[name]").each((_, el) => { p.set($(el).attr("name")!, $(el).attr("value") ?? ""); });
    p.set("safe_reason", "회원 안전 사유 <script>window.sanctionXss=1</script>"); p.set("internal_reason", "제재 전용 내부 근거"); return p;
  };
  try {
    for (const [ctx, user] of [[member, owner], [admin, manager], [mod, moderator]] as const) assert.equal((await ctx.request("/auth/actions", new URLSearchParams({ operation: "login", email: user.email, password: f.password, next: "/account/profile" }))).status, 303);
    stage = "HTTP authority and hostile forms";
    for (const ctx of [member, mod, guest]) { const html = await (await ctx.request(detailPath)).text(); assert.equal(load(html)('[value=warn],[value=restrict]').length, 0); assert.ok(!html.includes(owner.nickname)); }
    const saved = await form("warn");
    assert.equal(message(await admin.request(actionPath, saved, "https://attacker.invalid")), "forbidden");
    for (const key of ["account_id", "capability", "expected_version"]) { const bad = new URLSearchParams(saved); bad.append(key, owner.account_id); assert.equal(message(await admin.request(actionPath, bad)), "invalid_input"); }
    for (const raw of ["operation=warn&safe_reason=%FF", "operation=warn&" + "x".repeat(33000)]) assert.equal(message(await admin.request(actionPath, raw, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    assert.equal(message(await mod.request(actionPath, saved)), "forbidden"); assert.notEqual(message(await guest.request(actionPath, saved)), "updated");
    const warned = await admin.request(actionPath, saved); assert.equal(message(warned), "updated"); assert.equal(message(await admin.request(actionPath, saved)), "updated");
    const warningPath = new URL(warned.headers.get("location")!).pathname + "?kind=action";
    const warningHtml = await (await member.request("/account/sanctions")).text(); assert.ok(!warningHtml.includes("제재 전용 내부 근거")); assert.equal(load(warningHtml)("article script").length, 0);
    const retraction = await form("retract", warningPath); assert.equal(message(await admin.request(actionPath, retraction)), "updated"); assert.equal(message(await admin.request(actionPath, saved)), "conflict");
    console.log("PASS production sanctions HTTP: cache/origin/auth gates, forged/duplicate/malformed/oversize forms, escaped private DTOs, warning/retraction/replay");

    stage = "HTTP restriction and self remedy";
    assert.equal(message(await admin.request(actionPath, await form("restrict"))), "updated");
    const own = await rpc(owner.client, "my_account_sanctions"), appeal = new URLSearchParams({ operation: "appeal", action_id: own.current_action.action_id, explanation: "HTTP 이의제기" });
    assert.equal(message(await member.request("/account/sanctions/actions", appeal)), "appealed"); assert.equal(message(await member.request("/account/sanctions/actions", appeal)), "appealed");
    const unauthorized = new URLSearchParams(appeal); unauthorized.set("action_id", f.caseId); assert.notEqual(message(await member.request("/account/sanctions/actions", unauthorized)), "appealed");
    assert.equal((await rpc(owner.client, "my_account_sanctions")).restricted, true);
    assert.equal((await owner.client.rpc("create_notice_source_request", { p_name: "신규 출처", p_url: "https://example.invalid/new", p_reason: "차단 검증" })).error?.code, "42501");
    for (const subscribe of [true, false]) await rpc(owner.client, "set_my_notice_subscription", { p_source_id: "cse", p_subscribed: subscribe });
    for (const route of ["/account/profile", "/account/verification", "/notices/sources", "/qna/my-actions", `/qna/${f.question}`]) assert.equal((await member.request(route)).status, 200);
    assert.equal((await admin.request("/account/verification/reviewer")).status, 200); // Denied page, no role escalation.
    assert.equal((await manager.client.rpc("has_verification_reviewer")).data, false);
    assert.equal((await manager.client.rpc("get_my_qna_reporting_access")).data.is_moderator, false);
    const release = await form("release", `/admin/account-sanctions/${own.current_action.action_id}?kind=action`); assert.equal(message(await admin.request(actionPath, release)), "updated");
    console.log("PASS production sanctions HTTP: restricted member login/read/profile/verification/subscriptions/content recourse retained, source request denied and own appeal idempotent");

    stage = "Edge native forms and 390/320";
    const contrast = `(() => {const rgb=s=>s.match(/[0-9.]+/g).slice(0,3).map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);const lum=s=>rgb(s).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);const x=lum(getComputedStyle(document.querySelector('main')).color),y=lum(getComputedStyle(document.body).backgroundColor);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5;})()`;
    edge = await disposableEdge(28); const a = await edge.context(), m = await edge.context(), stale = await edge.context();
    for (const [ctx, user] of [[a, owner], [m, manager], [stale, manager]] as const) { await ctx.navigate(target.origin + "/login"); await ctx.submit("login", { email: user.email, password: f.password, next: "/account/profile" }); await ctx.wait("location.pathname==='/account/profile'"); }
    for (const width of [390, 320]) { await m.viewport(width); await m.navigate(target.origin + detailPath); assert.equal(await m.evaluate("document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('form button')].every(b=>b.getBoundingClientRect().height>=44)"), true); assert.equal(await m.evaluate(contrast), true, "Readable main text contrast"); await m.screenshot("moderation", width); }
    await stale.navigate(target.origin + detailPath);
    await m.submit("warn", { safe_reason: "화면 경고 <script>window.sanctionXss=1</script>", internal_reason: "화면 내부 비밀" });
    await m.wait("location.search.includes('updated')");
    await stale.submit("warn", { safe_reason: "오래된 경고", internal_reason: "오래된 근거" }); await stale.wait("location.search.includes('conflict')");
    await m.navigate(target.origin + detailPath); await m.submit("restrict", { safe_reason: "화면 활동 제한", internal_reason: "화면 내부 비밀" }); await m.wait("location.search.includes('updated')");
    await sql`update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=${owner.account_id}`;
    for (const width of [390, 320]) { await a.viewport(width); await a.navigate(target.origin + "/account/sanctions"); assert.equal(await a.evaluate("document.documentElement.scrollWidth<=innerWidth && document.body.innerText.includes('화면 활동 제한') && !!document.querySelector('[value=appeal]') && !document.body.innerText.includes('화면 내부 비밀') && window.sanctionXss===undefined && [...document.querySelectorAll('form button')].every(b=>b.getBoundingClientRect().height>=44)"), true); assert.equal(await a.evaluate(contrast), true, "Readable owner text contrast"); await a.screenshot("owner", width); }
    await a.submit("appeal", { explanation: "화면에서 재검토 요청" }); await a.wait("location.search.includes('appealed') && !document.querySelector('[value=appeal]')");
    await m.navigate(target.origin + "/admin/account-sanctions");
    // Two independent appeals are present. Process the browser-created one.
    const latest = (await sql`select r.appeal_id from auth_private.account_sanction_appeals r where subject_account_id=${owner.account_id} order by submitted_at desc limit 1`)[0].appeal_id;
    const selector = `form:has([name=appeal_id][value='${latest}'])`;
    for (const width of [390, 320]) { await m.viewport(width); assert.equal(await m.evaluate("document.documentElement.scrollWidth<=innerWidth"), true); await m.screenshot("history", width); }
    await m.submitSelector(selector, { safe_reason: "검토를 시작했습니다", internal_reason: "검토 비밀" });
    await m.submitSelector(selector, { safe_reason: "확인 후 검토를 완료했습니다", internal_reason: "종결 비밀" });
    await a.navigate(target.origin + "/account/sanctions"); assert.equal(await a.evaluate("document.body.innerText.includes('현재 커뮤니티 활동이 제한') && document.body.innerText.includes('검토 완료') && !document.body.innerText.includes('종결 비밀')"), true);
    const current = await rpc(owner.client, "my_account_sanctions"); await m.navigate(target.origin + `/admin/account-sanctions/${current.current_action.action_id}?kind=action`);
    await m.evaluate("document.querySelector('[name=safe_reason]').value='수동 해제';document.querySelector('[name=internal_reason]').value='해제 근거'");
    await m.keyboard("form:has([value=release]) button"); await m.wait("location.search.includes('updated')");
    await a.navigate(target.origin + "/account/sanctions"); assert.equal(await a.evaluate("document.body.innerText.includes('현재 커뮤니티 활동 제한은 없습니다')"), true);
    await m.navigate(target.origin + detailPath); await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id}`;
    await m.submit("warn", { safe_reason: "회수된 권한", internal_reason: "허용 불가" }); await m.wait("location.search.includes('forbidden')");
    console.log("PASS production sanctions Edge: 390/320 overflow/buttons/screenshots, inert XSS, native warning/stale/restrict/appeal/review/close, keyboard release and revoked saved form");
  } finally { await edge?.close(); await f.cleanup(); }
}
run().catch((e: Error & { code?: string }) => { console.error(JSON.stringify({ result: "FAIL sanctions HTTP/Edge", stage, name: e.name, code: e.code, source: e.stack?.match(/sanctions-http-browser\.ts:\d+:\d+/)?.[0], message: e.message.replace(/postgres(?:ql)?:\/\/\S+|eyJ\S+|sb_(?:secret|publishable)_\S+/g, "[redacted]") })); process.exitCode = 1; });
