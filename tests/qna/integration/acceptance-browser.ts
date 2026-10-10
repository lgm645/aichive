import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { qnaFixtures, png } from "./fixture";

// Repository integration convention: installed headless Edge with generated
// disposable contexts, local synthetic accounts only, no personal browser data.
const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
let stage = "startup";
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
  if (!executable) { console.log("BLOCKED acceptance browser: installed Edge required"); process.exitCode = 2; return; }
  const f = await qnaFixtures(), { sql, target, users: [userA, userB, userU, userD] } = f;
  const profile = await mkdtemp(path.join(tmpdir(), "aichive-issue19-browser-"));
  const child = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: "ignore", windowsHide: true });
  let rpc: Awaited<ReturnType<typeof protocol>> | undefined, groups = 0;
  const pass = (name: string) => { groups++; console.log("PASS production acceptance Edge: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(u => u.account_id)}::uuid[])`;
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id, userD.account_id]}::uuid[])`;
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
        if (r.exceptionDetails) throw new Error("Acceptance browser DOM action failed"); return r.result.value;
      };
      const wait = async (expression: string) => { for (let n = 0; n < 160; n++) { try { if (await evaluate(expression)) return; } catch {} await delay(100); } throw new Error("Browser assertion timeout: " + stage); };
      const loaded = async (before: number) => { for (let n = 0; n < 160; n++) { if ((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before) break; await delay(100); } assert.ok((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before, "Native navigation timed out: " + stage); await wait("document.readyState==='complete'"); };
      const navigate = async (url: string) => { const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0; await connection.call("Page.navigate", { url }, sessionId); await loaded(before); };
      const submit = async (operation: string, fields: Record<string, string> = {}, scope = "") => {
        const selector = `${scope} form:has([name=operation][value=${operation}])`; await wait(`!!document.querySelector(${JSON.stringify(selector)})`);
        const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0;
        await evaluate(`(() => {const form=document.querySelector(${JSON.stringify(selector)}); for(const [name,value] of Object.entries(${JSON.stringify(fields)})){const input=form.querySelector('[name="'+name+'"]');if(!input)throw Error('Missing fixture field'); input.value=value;} form.requestSubmit();return true;})()`);
        await loaded(before);
      };
      const choose = async (value: string) => { await evaluate(`(() => {const x=document.querySelector('[name=answer_type]'); x.value=${JSON.stringify(value)}; x.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`); };
      const attach = (bytes: Uint8Array, mime: string) => evaluate(`(() => {const bytes=Uint8Array.from(atob(${JSON.stringify(Buffer.from(bytes).toString("base64"))}),c=>c.charCodeAt(0)); const dt=new DataTransfer(); dt.items.add(new File([bytes],'synthetic-evidence',{type:${JSON.stringify(mime)}})); const input=document.querySelector('[name=evidence]'); input.files=dt.files; input.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);
      const click = async (selector: string) => { const href = await evaluate(`document.querySelector(${JSON.stringify(selector)}).href`); await navigate(href); };
      return { targetId, sessionId, evaluate, wait, navigate, submit, choose, attach, click, loaded };
    };
    const a = await context(), stale = await context(), b = await context(), guest = await context(), u = await context(), d = await context();
    const login = async (ctx: typeof a, user: typeof userA) => { stage = "login navigation"; await ctx.navigate(`${target.origin}/login`); stage = "login submission"; await ctx.submit("login", { email: user.email, password: f.password, next: "/qna" }); await ctx.wait("location.pathname==='/qna'"); };
    await login(a, userA); await login(stale, userA); await login(b, userB); await login(u, userU); await login(d, userD);
    stage = "owner selection"; await a.navigate(`${target.origin}/qna/new`); await a.submit("question", { title: `Edge 채택 ${f.tag}`, body: "질문 원문 한글", category: "academic" });
    const qid = await a.evaluate("location.pathname.split('/').pop()"), detailUrl = `${target.origin}/qna/${qid}`;
    assert.equal(await a.evaluate("document.querySelectorAll('article[id^=answer-]').length"), 0);
    await b.navigate(detailUrl); await b.choose("official"); await b.wait("!!document.querySelector('[name=evidence]')"); await b.attach(png, "image/png");
    const inert = '<script>window.__acceptance_xss=1</script><img src=x onerror="window.__acceptance_xss=2"> 채택 원문 한글';
    await b.submit("answer", { body: inert, source_description: "합성 공식자료" }); await b.wait("location.search.includes('answer_created')");
    const aid = await b.evaluate("location.hash.replace('#answer-','')");
    await a.navigate(detailUrl); await a.submit("answer", { body: "질문자의 자기 답변" }); const self = await a.evaluate("location.hash.replace('#answer-','')");
    for (const ctx of [guest, b, u, d]) { await ctx.navigate(detailUrl); assert.equal(await ctx.evaluate("!!document.querySelector('[name=operation][value=accept_answer]')"), false); }
    await stale.navigate(detailUrl); await a.navigate(detailUrl);
    // Keyboard activation verifies a native accessible button, beyond JS form submission.
    const before = connection.events.get(`${a.sessionId}:Page.loadEventFired`) ?? 0;
    stage = "keyboard selection";
    await connection.call("Target.activateTarget", { targetId: a.targetId });
    await a.evaluate(`document.querySelector('#answer-${aid} button[aria-label="이 답변을 질문자 채택"]').focus()`);
    assert.equal(await a.evaluate("document.activeElement.getAttribute('aria-label')"), "이 답변을 질문자 채택");
    await connection.call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }, a.sessionId);
    await connection.call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }, a.sessionId); await a.loaded(before);
    await a.wait("location.search.includes('acceptance_updated') && document.querySelector('[role=status]')?.innerText.includes('질문자 채택')");
    const selected = (await userA.client.rpc("get_public_qna", { p_question_id: qid })).data;
    assert.equal(selected.accepted_answer.answer_id, aid); const initialRevision = selected.accepted_answer.accepted_revision_id;
    assert.deepEqual(await a.evaluate("[...document.querySelectorAll('article[id^=answer-]')].map(x=>x.id)"), [`answer-${aid}`, `answer-${self}`]);
    await stale.submit("accept_answer", {}, `#answer-${self}`); await stale.wait("location.search.includes('conflict') && !!document.querySelector('[role=alert]')");
    assert.equal((await userA.client.rpc("get_public_qna", { p_question_id: qid })).data.acceptance_token, selected.acceptance_token);
    pass("guest/answer-author/other-owner/unverified controls absent; eligible owner keyboard selection, accessible success/stale conflict, DB/UI pin agree, no duplicate");

    stage = "self change/cancel"; await a.navigate(detailUrl); await a.submit("accept_answer", {}, `#answer-${self}`);
    assert.equal(await a.evaluate(`document.querySelector('article[data-accepted=true]').id==='answer-${self}'`), true);
    await a.submit("cancel_acceptance"); await a.wait("location.search.includes('acceptance_cancelled') && !!document.querySelector('[role=status]')");
    assert.equal(await a.evaluate("document.querySelectorAll('article[data-accepted=true]').length"), 0);
    await a.submit("accept_answer", {}, `#answer-${aid}`); assert.equal((await sql`select count(*)::int n from qna_private.acceptance_events where question_id=${qid}`)[0].n, 4);
    pass("native self-authored change, cancellation and reselection match four immutable DB transitions; question stays open");

    stage = "snapshot after edit"; await b.navigate(`${detailUrl}/answers/${aid}/edit`); await b.choose("experience"); await b.wait("!!document.querySelector('[name=experience_period]')");
    await b.submit("edit_answer", { body: "채택 이후 경험 내용", experience_period: "2026-2학기" });
    await guest.navigate(detailUrl); assert.equal(await guest.evaluate("document.body.innerText.includes('채택 이후 내용이 변경되었습니다.') && document.body.innerText.includes('채택 이후 경험 내용')"), true);
    await guest.click(`a[href='${`/qna/${qid}/answers/${aid}/revisions/${initialRevision}`}']`);
    await guest.wait("document.querySelector('article img')?.naturalWidth>0");
    assert.equal(await guest.evaluate("(async()=>{const image=document.querySelector('article img');await image.decode();return image.naturalWidth>0&&image.naturalHeight>0;})()"), true);
    assert.equal(await guest.evaluate(`document.body.innerText.includes(${JSON.stringify(inert)}) && document.body.innerText.includes('합성 공식자료') && window.__acceptance_xss===undefined && !document.querySelector('[onerror]')`), true);
    assert.equal((await userA.client.rpc("get_public_qna", { p_question_id: qid })).data.accepted_answer.accepted_revision_id, initialRevision);
    await clearRate(); await b.navigate(detailUrl); await b.submit("answer", { body: "채택 뒤 추가 답변" });
    pass("accepted answer edited to experience remains accepted/changed; exact old snapshot, historical PNG decode(), inert stored text, new answer after acceptance");

    stage = "41 answer pagination";
    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${userB.account_id},${userB.nickname},26,'페이지 답변 '||n,'opinion' from generate_series(1,38)n`;
    const ids: string[][] = [];
    for (const page of [1, 2, 3]) {
      await guest.navigate(`${detailUrl}?answers=${page}`); ids.push(await guest.evaluate("[...document.querySelectorAll('article[id^=answer-]')].map(x=>x.id)"));
      assert.equal(await guest.evaluate("document.body.innerText.includes('답변 41개')"), true);
    }
    assert.deepEqual(ids.map(p => p.length), [21, 21, 1]); assert.ok(ids.every(p => p[0] === `answer-${aid}`));
    assert.equal(new Set(ids.flatMap(p => p.slice(1))).size, 40);
    await guest.navigate(`${detailUrl}/answers/${self}/history`); await guest.click(`a[href*='#answer-${self}']`);
    assert.equal(await guest.evaluate(`location.search.includes('answers=2') && !!document.getElementById('answer-${self}')`), true);
    await a.navigate(`${detailUrl}?answers=2`); await a.submit("accept_answer", {}, `#answer-${self}`);
    assert.equal(await a.evaluate(`location.hash==='#answer-${self}' && document.querySelector('article[data-accepted=true]').id==='answer-${self}'`), true);
    pass("41 answers compose pinned plus 20/20/0 regular, unique regular IDs, exact counts, later-page history navigation and selection reach pinned answer");

    stage = "mobile and privacy";
    for (const width of [390, 320]) {
      await connection.call("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, a.sessionId);
      await a.navigate(detailUrl); assert.equal(await a.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), true);
      assert.equal(await a.evaluate("[...document.querySelectorAll('article button')].every(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.width<=innerWidth&&r.height>=40&&(b.textContent.trim()||b.getAttribute('aria-label'));})"), true);
      await a.evaluate("document.querySelector('article[data-accepted=true]').scrollIntoView({block:'start'})");
      const output = path.resolve(`.recon/issue19-edge-${width}.png`); await mkdir(path.dirname(output), { recursive: true });
      const screenshot = await connection.call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, a.sessionId); await writeFile(output, Buffer.from(screenshot.data, "base64"));
      await a.submit("cancel_acceptance"); await a.wait("location.search.includes('acceptance_cancelled')");
      // Cancellation restores creation-order paging; this old answer is now on
      // page two, rather than still being a pinned card on page one.
      await a.click('nav[aria-label="페이지 이동"] a:last-child');
      await a.submit("accept_answer", {}, `#answer-${self}`);
      await guest.navigate(`${detailUrl}/answers/${aid}/revisions/${initialRevision}`);
      await connection.call("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, guest.sessionId);
      assert.equal(await guest.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), true);
    }
    await guest.navigate(detailUrl);
    for (const user of f.users) for (const value of [user.email, user.account_id, user.id]) assert.equal(await guest.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(value)})`), false);
    pass("390px/320px detail and snapshot no horizontal overflow, visible accessible controls/native actions work, synthetic screenshots captured, guest private identity absent");

    stage = "withdrawal and eligibility";
    for (const state of ["revoked", "unverified"]) { await sql`update auth_private.member_verifications set state=${state},verified_cohort=null where account_id=${userA.account_id}`; await a.navigate(detailUrl); assert.equal(await a.evaluate("!!document.querySelector('[value=cancel_acceptance]')"), false); }
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${userA.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${userA.account_id}`; await a.navigate(detailUrl); assert.equal(await a.evaluate("!!document.querySelector('[value=cancel_acceptance]')"), false);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${userA.account_id}`;
    await a.navigate(`${detailUrl}?answers=2`); await a.submit("accept_answer", {}, `#answer-${aid}`);
    assert.equal((await userA.client.rpc("withdraw_my_account")).error, null); assert.equal((await userB.client.rpc("withdraw_my_account")).error, null);
    await a.navigate(detailUrl); assert.equal(await a.evaluate("!!document.querySelector('[value=cancel_acceptance]')"), false);
    await guest.navigate(detailUrl); assert.equal(await guest.evaluate("document.querySelector('article[data-accepted=true]').innerText.includes('탈퇴됨') && document.body.innerText.includes('질문자 채택')"), true);
    await guest.navigate(`${detailUrl}/answers/${aid}/revisions/${initialRevision}`); assert.equal(await guest.evaluate("document.body.innerText.includes('탈퇴됨')"), true);
    pass("revoked/unverified/restricted/withdrawn controls absent; question/answer withdrawal preserves accepted selection, snapshot and public attribution");
    console.log(`PASS production acceptance Edge suite: ${groups} groups`);
  } finally {
    if (rpc) { await rpc.call("Browser.close").catch(() => undefined); rpc.socket.close(); }
    if (child.exitCode === null) child.kill(); await delay(500); await f.cleanup();
    const resolved = await realpath(profile), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue19-browser-"));
    await rm(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL production acceptance Edge", stage, errorClass: e.name, code: e.code, source: e.stack?.match(/acceptance-browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
