import {freshAdminRPC} from '../../auth/admin-form-fixture';
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { qnaFixtures, png, jpeg, invalidImages } from "./fixture";

// Installed headless Edge/Chromium and a generated disposable test profile only.
// Follows the repository's existing browser integration convention, never a
// personal profile. No credentials, cookie values, URLs or traces are logged.
const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
async function protocol(url: string) {
  const socket = new WebSocket(url), pending = new Map<number, { resolve: (r: any) => void; reject: (e: Error) => void }>(), events = new Map<string, number>(); let sequence = 0;
  await new Promise<void>((resolve, reject) => { socket.onopen = () => resolve(); socket.onerror = () => reject(new Error("Browser protocol unavailable")); });
  socket.onmessage = event => {
    const reply = JSON.parse(String(event.data));
    if (!reply.id) { if (reply.method) { const key = `${reply.sessionId}:${reply.method}`; events.set(key, (events.get(key) ?? 0) + 1); } return; }
    const waiter = pending.get(reply.id); if (!waiter) return; pending.delete(reply.id);
    if (reply.error) waiter.reject(new Error("Browser command failed")); else waiter.resolve(reply.result);
  };
  socket.onclose = () => { for (const waiter of pending.values()) waiter.reject(new Error("Browser connection closed")); pending.clear(); };
  return { socket, events, call: (method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<any> => {
    const id = ++sequence; return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  } };
}
async function run() {
  const executable = process.env.AUTH_TEST_BROWSER_EXECUTABLE ?? ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(existsSync);
  if (!executable || !existsSync(executable)) { console.log("BLOCKED Q&A browser: installed Edge/Chromium required"); process.exitCode = 2; return; }
  const f = await qnaFixtures(), { sql, target, users: [userA, userB, userU], tag } = f;
  const profile = await mkdtemp(path.join(tmpdir(), "aichive-issue13-browser-"));
  const child = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: "ignore", windowsHide: true });
  let rpc: Awaited<ReturnType<typeof protocol>> | undefined, groups = 0, stage = "startup";
  const pass = (name: string) => { groups++; console.log("PASS actual Q&A browser: " + name); };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
    let active = ""; for (let n = 0; n < 100; n++) { try { active = await readFile(path.join(profile, "DevToolsActivePort"), "utf8"); break; } catch { await delay(100); } }
    const [port, endpoint] = active.trim().split(/\r?\n/); assert.match(port, /^\d+$/); assert.match(endpoint, /^\/devtools\/browser\//);
    rpc = await protocol(`ws://127.0.0.1:${port}${endpoint}`); const connection = rpc;
    console.log("Actual Q&A browser: " + (await connection.call("Browser.getVersion")).product);
    const context = async () => {
      const { browserContextId } = await connection.call("Target.createBrowserContext", { disposeOnDetach: true });
      const { targetId } = await connection.call("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await connection.call("Target.attachToTarget", { targetId, flatten: true }); await connection.call("Page.enable", {}, sessionId);
      const evaluate = async (expression: string) => {
        const r = await connection.call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
        if (r.exceptionDetails) throw new Error("Q&A browser DOM action failed"); return r.result.value;
      };
      const wait = async (expression: string) => {
        for (let n = 0; n < 150; n++) { try { if (await evaluate(expression)) return; } catch { /* Navigation can retire the old execution context. */ } await delay(100); }
        const state = await evaluate("({path:location.pathname,ready:document.readyState,operations:[...document.querySelectorAll('[name=operation]')].map(x=>x.value),unavailable:document.body.innerText.includes('Q&A를 불러올 수 없습니다'),verification:document.body.innerText.includes('회원 인증이 필요합니다')})").catch(() => null);
        console.error(JSON.stringify({ stage, state })); throw new Error("Q&A browser expected state timed out");
      };
      const loaded = async (before: number) => { for (let n = 0; n < 200 && (connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) <= before; n++) await delay(100); assert.ok((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before); await wait("document.readyState==='complete'"); };
      const navigate = async (url: string) => { const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0; await connection.call("Page.navigate", { url }, sessionId); await loaded(before); };
      const choose = async (name: string, value: string) => { await evaluate(`(() => {const x=document.querySelector('[name=${JSON.stringify(name)}]'); x.value=${JSON.stringify(value)}; x.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`); };
      const submitForm = async (selector: string, fields: Record<string, string>) => {
        await wait(`!!document.querySelector(${JSON.stringify(selector)})`); const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0;
        await evaluate(`(() => {const form=document.querySelector(${JSON.stringify(selector)}); for(const [name,value] of Object.entries(${JSON.stringify(fields)})){const input=form.querySelector('[name="'+name+'"]');if(!input)throw Error('Missing fixture field');if(input.type==='checkbox')input.checked=true;else input.value=value;} form.requestSubmit();return true;})()`);
        await loaded(before);
      };
      const submit = (operation: string, fields: Record<string, string>) => submitForm(`form:has([name=operation][value=${operation}])`, fields);
      return { browserContextId, sessionId, evaluate, wait, navigate, choose, submit, submitForm };
    };
    const a = await context(), b = await context(), unverified = await context(), guest = await context();
    const login = async (ctx: Awaited<ReturnType<typeof context>>, user: typeof userA, next = "/qna") => { await ctx.navigate(`${target.origin}/login`); await ctx.submit("login", { email: user.email, password: f.password, next }); await ctx.wait(`location.pathname===${JSON.stringify(next)}`); };
    stage = "guest list"; await guest.navigate(`${target.origin}/qna`); await guest.wait("document.body.innerText.includes('Q&A 지식 아카이브')");
    assert.equal(await guest.evaluate("!!document.querySelector('a[href=\"/qna/new\"]')"), false);
    stage = "unverified login and eligibility"; await login(unverified, userU); await unverified.wait("document.body.innerText.includes('회원 인증이 필요합니다')");
    assert.equal(await unverified.evaluate("!!document.querySelector('a[href=\"/account/verification\"]')"), true);
    await unverified.navigate(`${target.origin}/qna/new`); assert.equal(await unverified.evaluate("!!document.querySelector('[name=title]')"), false);
    pass("guest read/login prompt and unverified login/read/verification CTA with no write form");

    stage = "verified A question/self-answer"; await login(a, userA); await a.wait("!!document.querySelector('a[href=\"/qna/new\"]')"); await a.navigate(`${target.origin}/qna/new`);
    const malicious = `<script>window.__qna_xss=1</script>\n<img src=x onerror="window.__qna_xss=2">\n<broken <b\njavascript:alert(1)\n[link](javascript:alert(1))\n![img](x\" onerror=alert(1))\n한글 👨‍👩‍👧‍👦 ${tag}`;
    await a.submit("question", { title: `공개 질문 ${tag} <img src=x onerror=alert(1)>`, body: malicious, category: "courses" });
    await a.wait("location.search.includes('question_created') && document.body.innerText.includes('내가 작성함')");
    const qid = await a.evaluate("location.pathname.split('/').pop()"); assert.match(qid, /^[0-9a-f-]{36}$/);
    const checkXss = async (ctx: typeof a) => {
      assert.equal(await ctx.evaluate("window.__qna_xss === undefined"), true);
      assert.equal(await ctx.evaluate("!!document.querySelector('[onerror],a[href^=\"javascript:\"]')"), false);
      assert.equal(await ctx.evaluate(`document.querySelector('article').textContent.includes(${JSON.stringify(malicious)})`), true);
      for (const user of f.users) assert.equal(await ctx.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(user.email)}) || document.documentElement.innerHTML.includes(${JSON.stringify(user.account_id)}) || document.documentElement.innerHTML.includes(${JSON.stringify(user.id)})`), false);
    };
    await checkXss(a); await a.submit("answer", { body: `자기 질문 답변 ${tag}` }); await a.wait("location.search.includes('answer_created')");
    await a.navigate(`${target.origin}/account/profile`); await a.submit("logout", {}); await a.wait("location.pathname==='/login'");
    await guest.navigate(`${target.origin}/qna/${qid}`); await guest.wait(`document.body.innerText.includes(${JSON.stringify(`자기 질문 답변 ${tag}`)})`); await checkXss(guest);
    assert.equal(await guest.evaluate("!!document.querySelector('form[aria-label=\"답변 작성\"]')"), false);
    pass("verified A actual question/self-answer forms, own marker, logout; guest detail and stored script/event/malformed HTML/URL/Markdown/Unicode text remain inert without private identity leaks");

    stage = "verified B typed answers and image"; await login(b, userB, `/qna/${qid}`); await b.choose("answer_type", "experience"); await b.wait("!!document.querySelector('[name=experience_period]')");
    await b.submit("answer", { body: `B의 경험 답변 ${tag}`, experience_period: "2026-2학기" }); await b.wait("location.search.includes('answer_created')");
    await b.choose("answer_type", "official"); await b.wait("!!document.querySelector('[name=evidence]')");
    const attach = async (bytes: Uint8Array, mime: string) => b.evaluate(`(() => {const bytes=Uint8Array.from(atob(${JSON.stringify(Buffer.from(bytes).toString("base64"))}),c=>c.charCodeAt(0)); const dt=new DataTransfer(); dt.items.add(new File([bytes],'synthetic-evidence',{type:${JSON.stringify(mime)}})); const input=document.querySelector('[name=evidence]'); input.files=dt.files; input.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);
    const artifacts = async () => (await sql`select
      (select count(*)::int from qna_private.answers where question_id=${qid}) answers,
      (select count(*)::int from qna_private.evidence_uploads where author_account_id=${userB.account_id}) slots,
      (select count(*)::int from storage.objects where bucket_id in ('qna-evidence','qna-evidence-vault')) objects`)[0];
    const beforeInvalid = await artifacts();
    await attach(invalidImages[0].bytes, "image/png");
    await b.submit("answer", { body: `손상 자료 ${tag}`, source_description: "합성 손상 자료" });
    await b.wait("location.search.includes('invalid_evidence') && document.body.innerText.includes('유효한 PNG 또는 JPEG')");
    assert.deepEqual(await artifacts(), beforeInvalid);
    assert.equal(await b.evaluate(`document.body.innerText.includes(${JSON.stringify(`손상 자료 ${tag}`)})`), false);
    assert.equal(await b.evaluate("document.querySelectorAll('section[aria-label=\"답변 목록\"] img').length"), 0);
    pass("reviewer's exact corrupt eight-byte PNG rejected through native UI with safe image message; no answer/slot/object or published broken-image placeholder");
    await b.choose("answer_type", "official"); await b.wait("!!document.querySelector('[name=evidence]')"); await attach(png, "image/png");
    await b.wait("!!document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]') && document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]').naturalWidth>0");
    assert.equal(await b.evaluate("(async()=>{const i=document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]');await i.decode();return i.naturalWidth>0;})()"), true);
    await b.submit("answer", { body: `B의 공식자료 답변 ${tag}`, source_description: "경북대학교 학사공지" }); await b.wait("location.search.includes('answer_created')");
    await b.wait("!!document.querySelector('img[alt=\"답변의 공식자료 근거 이미지\"]') && document.querySelector('img[alt=\"답변의 공식자료 근거 이미지\"]').naturalWidth>0");
    assert.equal(await b.evaluate("(async()=>{const i=document.querySelector('img[alt=\"답변의 공식자료 근거 이미지\"]');await i.decode();return i.naturalWidth>0;})()"), true);
    await b.choose("answer_type", "official"); await b.wait("!!document.querySelector('[name=evidence]')"); await attach(jpeg, "image/jpeg");
    await b.wait("document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]').naturalWidth>0");
    assert.equal(await b.evaluate("(async()=>{const i=document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]');await i.decode();return i.naturalWidth>0;})()"), true);
    await b.submit("answer", { body: `B의 JPEG 자료 답변 ${tag}`, source_description: "합성 JPEG 학사공지" }); await b.wait("location.search.includes('answer_created')");
    await guest.navigate(`${target.origin}/qna/${qid}`); await guest.wait("document.querySelectorAll('section[aria-label=\"답변 목록\"] article').length===4");
    await guest.wait("document.querySelectorAll('img[alt=\"답변의 공식자료 근거 이미지\"]').length===2");
    // Evaluation summaries can put lazy images below the initial viewport.
    for (let imageIndex = 0; imageIndex < 2; imageIndex++) {
      await guest.evaluate(`[...document.querySelectorAll('img[alt="답변의 공식자료 근거 이미지"]')][${imageIndex}].scrollIntoView({block:'center'})`);
      await guest.wait(`[...document.querySelectorAll('img[alt="답변의 공식자료 근거 이미지"]')][${imageIndex}].naturalWidth>0`);
    }
    await guest.wait("document.querySelectorAll('img[alt=\"답변의 공식자료 근거 이미지\"]').length===2 && [...document.querySelectorAll('img[alt=\"답변의 공식자료 근거 이미지\"]')].every(i=>i.naturalWidth>0)");
    assert.equal(await guest.evaluate("(async()=>{const images=[...document.querySelectorAll('img[alt=\"답변의 공식자료 근거 이미지\"]')];await Promise.all(images.map(i=>i.decode()));return images.every(i=>i.naturalWidth>0&&i.naturalHeight>0);})()"), true); await checkXss(guest);
    pass("verified B experience/multiple official answers, native PNG/JPEG preview/upload and guest decode() with naturalWidth>0; four A/B contributions remain visible");

    stage = "guest Korean search and pagination"; await sql`insert into qna_private.questions(author_account_id,author_nickname,author_cohort,title,body,category,created_at)
      select ${userA.account_id},${userA.nickname},26,'기숙사 검색 '||n,${`한글 ${tag}`},'campus','2026-10-08Z'::timestamptz from generate_series(1,23)n`;
    await guest.navigate(`${target.origin}/qna`); await guest.submitForm('form[aria-label="질문 검색"]', { q: `기숙 ${tag}`, category: "campus" });
    await guest.wait("document.querySelectorAll('div[aria-label=\"질문 목록\"] article').length===20");
    const next = await guest.evaluate("document.querySelector('nav[aria-label=\"페이지 이동\"] a').href"); await guest.navigate(next);
    await guest.wait("document.querySelectorAll('div[aria-label=\"질문 목록\"] article').length===3 && document.body.innerText.includes('2 페이지')");
    await guest.submitForm('form[aria-label="질문 검색"]', { q: `없는단어 ${tag}`, category: "campus" }); await guest.wait("document.body.innerText.includes('조건에 맞는 질문이 없습니다')");
    await unverified.navigate(`${target.origin}/qna/${qid}`); assert.equal(await unverified.evaluate("!!document.querySelector('form[aria-label=\"답변 작성\"]')"), false);
    pass("guest real Korean search/category native form and 20/3 pagination with no results; unverified detail remains readable with backend-gated forms");

    stage = "revoke/withdrawal"; const application = randomUUID(); await sql`insert into auth_private.account_capabilities values(${userU.account_id},'verification_reviewer')`;
    await sql`insert into auth_private.verification_applications(application_id,account_id,eligibility,state,submitted_at,expires_at,decided_at,reviewer_account_id,reason)
      values(${application},${userA.account_id},'current_student','approved',clock_timestamp()-interval '1 minute',clock_timestamp()+interval '29 days',clock_timestamp(),${userU.account_id},'eligible')`;
    await sql`insert into auth_private.verification_proofs(application_id,object_name,mime_type,byte_size,uploaded_at,delete_by)
      select application_id,application_id::text,'image/png',8,decided_at,decided_at+interval '7 days' from auth_private.verification_applications where application_id=${application}`;
    assert.equal((await freshAdminRPC(userU.client,"revoke_verification",{ p_application_id: application, p_reason: "wrong_approval" })).error, null);
    await login(a, userA, `/qna/${qid}`); await a.wait("document.body.innerText.includes('회원 인증이 취소되어')"); assert.equal(await a.evaluate("!!document.querySelector('form[aria-label=\"답변 작성\"]')"), false);
    const before = (await sql`select count(*)::int n from qna_private.answers where question_id=${qid}`)[0].n;
    const denied = await a.evaluate(`(async()=>{const r=await fetch('/qna/actions',{method:'POST',body:new URLSearchParams({operation:'answer',question_id:${JSON.stringify(qid)},body:'forged write',answer_type:'opinion'})});return new URL(r.url).searchParams.get('message');})()`);
    assert.equal(denied, "verification_required"); assert.equal((await sql`select count(*)::int n from qna_private.answers where question_id=${qid}`)[0].n, before);
    const stale = await context(); const cookies = (await connection.call("Storage.getCookies", { browserContextId: b.browserContextId })).cookies;
    await connection.call("Storage.setCookies", { browserContextId: stale.browserContextId, cookies });
    await b.navigate(`${target.origin}/account/withdraw`); await b.submit("withdraw", { confirm: "withdraw" }); await b.wait("location.search.includes('withdrawn_done')");
    await stale.navigate(`${target.origin}/qna/${qid}`); await stale.wait(`document.body.innerText.includes(${JSON.stringify(userB.nickname + " · 탈퇴됨")})`);
    assert.equal(await stale.evaluate("!!document.querySelector('form[aria-label=\"답변 작성\"]')"), false);
    await guest.navigate(`${target.origin}/qna/${qid}`); await guest.wait("document.querySelectorAll('section[aria-label=\"답변 목록\"] article').length===4"); await checkXss(guest);
    pass("real reviewer revoke preserves archive/denies actual browser POST; native withdrawal with a stale-cookie context preserves attribution/multiple answers and disables future forms");

    await guest.navigate(`${target.origin}/qna`); await connection.call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, guest.sessionId);
    assert.equal(await guest.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), true);
    pass("390px viewport has no horizontal overflow; public navigation and responsive search/list remain available");
    console.log(`PASS actual production Q&A browser suite: ${groups} groups`);
  } finally {
    if (rpc) { await rpc.call("Browser.close").catch(() => undefined); rpc.socket.close(); }
    if (child.exitCode === null) child.kill(); await delay(500);
    await f.cleanup();
    const resolved = await realpath(profile), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue13-browser-"));
    await rm(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual Q&A browser", errorClass: e.name, code: e.code, source: e.stack?.match(/browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
