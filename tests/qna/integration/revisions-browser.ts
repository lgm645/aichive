import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { qnaFixtures, png, jpeg, invalidImages } from "./fixture";

// Human-approved installed headless Edge with a disposable profile. Only local
// synthetic fixtures; no personal profile, credentials or cookie logging.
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
  const executable = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
  if (!executable) { console.log("BLOCKED revision browser: installed Edge required"); process.exitCode = 2; return; }
  const f = await qnaFixtures(), { sql, target, users: [userA, userB, userU] } = f;
  const profile = await mkdtemp(path.join(tmpdir(), "aichive-issue17-browser-"));
  const child = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: "ignore", windowsHide: true });
  let rpc: Awaited<ReturnType<typeof protocol>> | undefined, groups = 0, stage = "startup";
  const pass = (name: string) => { groups++; console.log("PASS actual Q&A revision Edge: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
    let active = ""; for (let n = 0; n < 100; n++) { try { active = await readFile(path.join(profile, "DevToolsActivePort"), "utf8"); break; } catch { await delay(100); } }
    const [port, endpoint] = active.trim().split(/\r?\n/); assert.match(port, /^\d+$/); assert.match(endpoint, /^\/devtools\/browser\//);
    rpc = await protocol(`ws://127.0.0.1:${port}${endpoint}`); const connection = rpc;
    console.log("Installed isolated Edge: " + (await connection.call("Browser.getVersion")).product);
    const context = async () => {
      const { browserContextId } = await connection.call("Target.createBrowserContext", { disposeOnDetach: true });
      const { targetId } = await connection.call("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await connection.call("Target.attachToTarget", { targetId, flatten: true }); await connection.call("Page.enable", {}, sessionId);
      const evaluate = async (expression: string) => {
        const r = await connection.call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
        if (r.exceptionDetails) throw new Error("Revision browser DOM action failed"); return r.result.value;
      };
      const wait = async (expression: string) => { for (let n = 0; n < 160; n++) { try { if (await evaluate(expression)) return; } catch {} await delay(100); } throw new Error("Browser assertion timeout: " + stage); };
      const loaded = async (before: number) => { for (let n = 0; n < 160; n++) { if ((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before) break; await delay(100); } assert.ok((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before, "Native navigation timed out: " + stage); await wait("document.readyState==='complete'"); };
      const navigate = async (url: string) => { const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0; await connection.call("Page.navigate", { url }, sessionId); await loaded(before); };
      const submit = async (operation: string, fields: Record<string, string> = {}) => {
        const selector = `form:has([name=operation][value=${operation}])`; await wait(`!!document.querySelector(${JSON.stringify(selector)})`);
        const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0;
        await evaluate(`(() => {const form=document.querySelector(${JSON.stringify(selector)}); for(const [name,value] of Object.entries(${JSON.stringify(fields)})){const input=form.querySelector('[name="'+name+'"]');if(!input)throw Error('Missing fixture field');if(input.type==='checkbox')input.checked=true;else input.value=value;} form.requestSubmit();return true;})()`);
        await loaded(before);
      };
      const choose = async (value: string) => { await evaluate(`(() => {const x=document.querySelector('[name=answer_type]'); x.value=${JSON.stringify(value)}; x.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`); };
      const attach = (bytes: Uint8Array, mime: string) => evaluate(`(() => {const bytes=Uint8Array.from(atob(${JSON.stringify(Buffer.from(bytes).toString("base64"))}),c=>c.charCodeAt(0)); const dt=new DataTransfer(); dt.items.add(new File([bytes],'synthetic-evidence',{type:${JSON.stringify(mime)}})); const input=document.querySelector('[name=evidence]'); input.files=dt.files; input.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);
      const click = async (selector: string) => { const href = await evaluate(`document.querySelector(${JSON.stringify(selector)}).href`); await navigate(href); };
      return { browserContextId, sessionId, evaluate, wait, navigate, submit, choose, attach, click };
    };
    const a = await context(), stale = await context(), b = await context(), guest = await context(), u = await context();
    const login = async (ctx: typeof a, user: typeof userA) => { await ctx.navigate(`${target.origin}/login`); await ctx.submit("login", { email: user.email, password: f.password, next: "/qna" }); await ctx.wait("location.pathname==='/qna'"); };
    await login(a, userA); await login(stale, userA); await login(b, userB); await login(u, userU);
    stage = "question edit/history"; await a.navigate(`${target.origin}/qna/new`); await a.submit("question", { title: `Edge 수정 ${f.tag}`, body: "원문 한글", category: "academic" });
    const qid = await a.evaluate("location.pathname.split('/').pop()");
    await stale.navigate(`${target.origin}/qna/${qid}/edit`); await a.click(`a[href='/qna/${qid}/edit']`);
    const inert = '<script>window.__revision_xss=1</script><img src=x onerror="window.__revision_xss=2"> 한글 👨‍👩‍👧‍👦';
    await a.submit("edit_question", { title: "한글 주제 보완", body: inert, category: "academic" }); await a.wait("location.search.includes('question_updated') && document.body.innerText.includes('수정됨')");
    await stale.submit("edit_question", { title: "오래된 덮어쓰기", body: "금지", category: "academic" }); await stale.wait("location.search.includes('conflict') && document.body.innerText.includes('다른 변경이 먼저')");
    await guest.navigate(`${target.origin}/qna/${qid}/history`); assert.equal(await guest.evaluate("document.querySelectorAll('article').length"), 2);
    assert.equal(await guest.evaluate(`document.body.innerText.includes('원문 한글') && document.body.innerText.includes(${JSON.stringify(inert)}) && document.body.innerText.includes('현재 버전')`), true);
    assert.equal(await guest.evaluate("window.__revision_xss===undefined && !document.querySelector('[onerror],a[href^=\"javascript:\"]')"), true);
    await a.navigate(`${target.origin}/qna/${qid}/edit`); await a.submit("edit_question", { title: "한글 주제 보완", body: inert, category: "academic" });
    await guest.navigate(`${target.origin}/qna/${qid}/history`); assert.equal(await guest.evaluate("document.querySelectorAll('article').length"), 2);
    pass("author native edit, stale-form conflict and normalized no-op; guest initial/current history with edited time, inert stored script/Unicode");

    stage = "ownership and first reply lock";
    for (const ctx of [guest, b, u]) { await ctx.navigate(`${target.origin}/qna/${qid}/edit`); assert.equal(await ctx.evaluate("!!document.querySelector('[name=expected_revision_id]')"), false); }
    await b.navigate(`${target.origin}/qna/${qid}`); await b.submit("answer", { body: "맥락 답변" });
    const aid = await b.evaluate("location.hash.replace('#answer-','')");
    await a.navigate(`${target.origin}/qna/${qid}`); assert.equal(await a.evaluate(`!!document.querySelector('a[href="/qna/${qid}/delete"]')`), false);
    assert.equal(await a.evaluate(`!!document.querySelector('a[href="/qna/${qid}/edit"]')`), false);
    await a.navigate(`${target.origin}/qna/${qid}/edit`); assert.equal(await a.evaluate("!document.querySelector('[name=preserve_topic]') && !document.querySelector('form:has([name=operation][value=edit_question])') && document.body.innerText.includes('수정하거나 삭제할 수 없습니다')"), true);
    await a.navigate(`${target.origin}/qna/${qid}/delete`); assert.equal(await a.evaluate("!!document.querySelector('[name=operation][value=delete_question]')"), false);
    pass("guest/other-author/unverified screens have no edit form; first answer locks ordinary question editing/deletion and removes the attestation bypass");

    stage = "allowed deletion"; await clearRate(); await a.navigate(`${target.origin}/qna/new`); await a.submit("question", { title: `삭제 ${f.tag}`, body: "답변 없는 질문", category: "other" });
    const deleted = await a.evaluate("location.pathname.split('/').pop()"); await a.click(`a[href='/qna/${deleted}/delete']`);
    await a.submit("delete_question"); await a.wait("location.pathname==='/qna' && location.search.includes('question_deleted')");
    await guest.navigate(`${target.origin}/qna/${deleted}/history`); assert.equal(await guest.evaluate("document.body.innerText.includes('404')"), true);
    pass("author navigates unanswered delete confirmation and submits; public deleted history returns 404");

    stage = "typed edits and historical evidence"; await b.navigate(`${target.origin}/qna/${qid}/answers/${aid}/edit`); await b.choose("official"); await b.wait("!!document.querySelector('[name=evidence]')");
    await b.attach(invalidImages[0].bytes, "image/png"); await b.submit("edit_answer", { body: "손상 이미지", source_description: "합성 자료" }); await b.wait("location.search.includes('invalid_evidence') && document.body.innerText.includes('유효한 PNG 또는 JPEG')");
    await b.choose("official"); await b.wait("!!document.querySelector('[name=evidence]')"); await b.attach(png, "image/png");
    await b.wait("document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]').naturalWidth>0");
    await b.submit("edit_answer", { body: "공식 PNG", source_description: "학사공지" }); await b.wait("location.search.includes('answer_updated')");
    await b.navigate(`${target.origin}/qna/${qid}/answers/${aid}/edit`); assert.equal(await b.evaluate("document.querySelector('[name=evidence]').required"), false);
    await b.submit("edit_answer", { body: "기존 근거 유지", source_description: "설명 보완" });
    await b.navigate(`${target.origin}/qna/${qid}/answers/${aid}/edit`); await b.attach(jpeg, "image/jpeg"); await b.wait("document.querySelector('img[alt=\"등록 전 근거 이미지 미리보기\"]').naturalWidth>0");
    await b.submit("edit_answer", { body: "공식 JPEG", source_description: "교체 출처" });
    await b.navigate(`${target.origin}/qna/${qid}/answers/${aid}/edit`); await b.choose("experience"); await b.wait("!!document.querySelector('[name=experience_period]')"); await b.submit("edit_answer", { body: "경험으로 보완", experience_period: "2026-2학기" });
    await guest.navigate(`${target.origin}/qna/${qid}/answers/${aid}/history`);
    await guest.wait("document.querySelectorAll('article img').length===3");
    // Historical images load lazily; visit each image as a reader would, even
    // when per-revision evaluation summaries place them below the viewport.
    for (let imageIndex = 0; imageIndex < 3; imageIndex++) {
      await guest.evaluate(`[...document.querySelectorAll('article img')][${imageIndex}].scrollIntoView({block:'center'})`);
      await guest.wait(`[...document.querySelectorAll('article img')][${imageIndex}].naturalWidth>0`);
    }
    await guest.wait("document.querySelectorAll('article img').length===3 && [...document.querySelectorAll('article img')].every(i=>i.naturalWidth>0)");
    assert.equal(await guest.evaluate("(async()=>{const images=[...document.querySelectorAll('article img')];await Promise.all(images.map(i=>i.decode()));return images.every(i=>i.naturalWidth>0&&i.naturalHeight>0);})()"), true);
    assert.equal(await guest.evaluate("document.body.innerText.includes('맥락 답변') && document.body.innerText.includes('직접 경험') && document.body.innerText.includes('공식 PNG') && document.body.innerText.includes('공식 JPEG')"), true);
    pass("corrupt edit image rejected; native opinion/official/retain/PNG-to-JPEG/experience edits preserve historical images with real decode() and original text");

    stage = "history/answer paging"; for (let n = 0; n < 42; n++) await sql`update qna_private.questions set body=${`이력 페이지 ${n}`} where question_id=${qid}`;
    await guest.navigate(`${target.origin}/qna/${qid}/history`); assert.equal(await guest.evaluate("document.querySelectorAll('article').length"), 20); await guest.click('nav[aria-label="페이지 이동"] a');
    assert.equal(await guest.evaluate("document.querySelectorAll('article').length"), 20);
    await guest.click('nav[aria-label="페이지 이동"] a:last-child'); assert.equal(await guest.evaluate("document.querySelectorAll('article').length"), 4);
    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${userB.account_id},${userB.nickname},26,'새 답변 '||n,'opinion' from generate_series(1,21)n`;
    await clearRate(); await b.navigate(`${target.origin}/qna/${qid}/answers/${aid}/edit`); await b.submit("edit_answer", { body: "오래된 답변 수정", experience_period: "2026-2학기" });
    assert.equal(await b.evaluate(`location.search.includes('answers=2') && !!document.getElementById('answer-${aid}')`), true);
    await guest.navigate(`${target.origin}/qna/${qid}/answers/${aid}/history`); await guest.click('a[href*="?answers=2#answer-"]'); assert.equal(await guest.evaluate(`!!document.getElementById('answer-${aid}')`), true);
    pass("public 20/20/4 revision paging under question lock; edited older answer returns to actual page 2 and history current-answer link reaches content");

    stage = "mobile history and privacy"; await guest.navigate(`${target.origin}/qna/${qid}/answers/${aid}/history`);
    await connection.call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, guest.sessionId);
    assert.equal(await guest.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), true);
    for (const user of f.users) assert.equal(await guest.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(user.email)}) || document.documentElement.innerHTML.includes(${JSON.stringify(user.account_id)}) || document.documentElement.innerHTML.includes(${JSON.stringify(user.id)})`), false);
    const output = path.resolve(".recon/issue17-edge-history.png"); await mkdir(path.dirname(output), { recursive: true });
    const screenshot = await connection.call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, guest.sessionId); await writeFile(output, Buffer.from(screenshot.data, "base64"));
    pass("390px history has no horizontal overflow or private identity; synthetic public-history screenshot captured for visual inspection");
    console.log(`PASS actual production Q&A revision Edge suite: ${groups} groups`);
  } finally {
    if (rpc) { await rpc.call("Browser.close").catch(() => undefined); rpc.socket.close(); }
    if (child.exitCode === null) child.kill(); await delay(500); await f.cleanup();
    const resolved = await realpath(profile), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue17-browser-"));
    await rm(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual revision Edge", errorClass: e.name, code: e.code, source: e.stack?.match(/revisions-browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
