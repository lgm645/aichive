import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createServer } from "node:http";
import { noticeFixtures } from "./fixture";

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
async function protocol(url: string) {
  const socket = new WebSocket(url), pending = new Map<number, { resolve: (r: any) => void; reject: (e: Error) => void }>(), events = new Map<string, number>(); let sequence = 0;
  await new Promise<void>((resolve, reject) => { socket.onopen = () => resolve(); socket.onerror = () => reject(new Error("Browser unavailable")); });
  socket.onmessage = event => {
    const reply = JSON.parse(String(event.data));
    if (!reply.id) { if (reply.method) { const key = `${reply.sessionId}:${reply.method}`; events.set(key, (events.get(key) ?? 0) + 1); } return; }
    const waiter = pending.get(reply.id); if (!waiter) return; pending.delete(reply.id);
    if (reply.error) waiter.reject(new Error("Browser command failed")); else waiter.resolve(reply.result);
  };
  return { socket, events, call: (method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<any> => {
    const id = ++sequence; return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  } };
}
async function run() {
  const executable = process.env.AUTH_TEST_BROWSER_EXECUTABLE ?? ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(existsSync);
  if (!executable || !existsSync(executable)) { console.log("BLOCKED notice browser: installed Edge/Chromium required"); process.exitCode = 2; return; }
  const f = await noticeFixtures(), { sql, target, users: [userA, userB, userU], tag } = f;
  let touches = 0; const sentinel = createServer((_, r) => { touches++; r.end("unexpected"); }); await new Promise<void>(resolve => sentinel.listen(0, "127.0.0.1", resolve));
  const address = sentinel.address(); assert.ok(address && typeof address !== "string"); const candidate = `http://127.0.0.1:${address.port}/candidate-${tag}`;
  const profile = await mkdtemp(path.join(tmpdir(), "aichive-issue15-browser-"));
  const child = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: "ignore", windowsHide: true });
  let rpc: Awaited<ReturnType<typeof protocol>> | undefined, groups = 0, stage = "startup";
  const pass = (name: string) => { groups++; console.log("PASS actual notice browser: " + name); };
  try {
    await f.seed();
    await sql`update notice_sources set display_name=${'한국어 전자 <img src=x onerror="window.__notice_xss=3">'},description=${'<script>window.__notice_xss=4</script> & <broken <b'},public_url=${candidate + '/metadata'} where source_id='see'`;
    const unsafe = `cse:unsafe-${tag}`, internal = `knu-main:internal-${tag}`; f.noticeIds.add(unsafe); f.noticeIds.add(internal);
    await sql`insert into notices(id,source_id,source_name,category,title,url,external_id) values(${unsafe},'cse','fixture','학사','위험 링크 fixture','javascript:window.__notice_xss=5',${'unsafe-' + tag}),(${internal},'knu-main','fixture','학사','내부 이동 fixture','/go/knu-main?doc_no=1101&note_div=row',${'internal-' + tag})`;
    let active = ""; for (let n = 0; n < 100; n++) { try { active = await readFile(path.join(profile, "DevToolsActivePort"), "utf8"); break; } catch { await delay(100); } }
    const [port, endpoint] = active.trim().split(/\r?\n/); assert.match(port, /^\d+$/); assert.match(endpoint, /^\/devtools\/browser\//);
    rpc = await protocol(`ws://127.0.0.1:${port}${endpoint}`); const connection = rpc;
    console.log("Actual notice browser: " + (await connection.call("Browser.getVersion")).product);
    const context = async () => {
      const { browserContextId } = await connection.call("Target.createBrowserContext", { disposeOnDetach: true });
      const { targetId } = await connection.call("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await connection.call("Target.attachToTarget", { targetId, flatten: true }); await connection.call("Page.enable", {}, sessionId);
      const evaluate = async (expression: string) => { const r = await connection.call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId); if (r.exceptionDetails) throw new Error("Notice DOM action failed"); return r.result.value; };
      const wait = async (expression: string) => {
        for (let n = 0; n < 150; n++) { try { if (await evaluate(expression)) return; } catch { /* Navigation retires the prior context. */ } await delay(100); }
        const state = await evaluate("({path:location.pathname,message:new URLSearchParams(location.search).get('message'),operations:[...document.querySelectorAll('[name=operation]')].map(x=>x.value)})").catch(() => null);
        console.error(JSON.stringify({ stage, expectedStateUnavailable: true, safeState: state })); throw new Error("Notice browser state timed out");
      };
      const loaded = async (before: number) => { for (let n = 0; n < 200 && (connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) <= before; n++) await delay(100); assert.ok((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before); await wait("document.readyState==='complete'"); };
      const navigate = async (url: string) => { const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0; await connection.call("Page.navigate", { url }, sessionId); await loaded(before); };
      const selectDefaults = async (ids: string[]) => {
        await wait("!!document.querySelector('select[data-default-catalog]')");
        await evaluate(`(()=>{const select=document.querySelector('select[data-default-catalog]'),ids=${JSON.stringify(ids)};for(const option of select.options)option.selected=ids.includes(option.value);if(select.selectedOptions.length!==ids.length)throw Error('Missing catalog choice');select.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
      };
      const submitForm = async (selector: string, fields: Record<string, string | string[]>) => {
        if (Array.isArray(fields.source_ids)) {
          // A fixture's exact replacement must use the same removable list as
          // a manager; the catalog intentionally retains off-page selections.
          await evaluate(`(()=>{const ids=${JSON.stringify(fields.source_ids)};for(const button of document.querySelectorAll('[data-default-remove]'))if(!ids.includes(button.dataset.defaultRemove))button.click();return true;})()`);
          await selectDefaults(fields.source_ids);
          await wait(`JSON.stringify([...document.querySelectorAll('input[type=hidden][name=source_ids]')].map(x=>x.value).sort())===${JSON.stringify(JSON.stringify([...fields.source_ids].sort()))}`);
        }
        await wait(`!!document.querySelector(${JSON.stringify(selector)})`); const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0;
        await evaluate(`(() => {const form=document.querySelector(${JSON.stringify(selector)}); for(const [name,value] of Object.entries(${JSON.stringify(fields)})){if(Array.isArray(value))continue;const input=form.querySelector('[name="'+name+'"]');if(!input)throw Error('Missing fixture field');if(input.type==='checkbox')input.checked=true;else input.value=value;}form.requestSubmit();return true;})()`); await loaded(before);
      };
      const submit = (operation: string, fields: Record<string, string | string[]>) => submitForm(`form:has([name=operation][value=${operation}])`, fields);
      return { browserContextId, sessionId, evaluate, wait, navigate, submit, submitForm, selectDefaults };
    };
    const a = await context(), b = await context(), manager = await context(), guest = await context();
    const login = async (ctx: typeof a, user: typeof userA) => { await ctx.navigate(target.origin + "/login?next=%2Fnotices"); await ctx.submit("login", { email: user.email, password: f.password, next: "/notices" }); await ctx.wait("location.pathname==='/notices'"); };
    const count = (ctx: typeof a) => ctx.evaluate("document.querySelectorAll('[data-notice]').length");
    const sources = (ctx: typeof a) => ctx.evaluate("[...new Set([...document.querySelectorAll('[data-notice]')].map(x=>x.dataset.notice.split(':')[0]))].sort()");
    const subscribe = async (ctx: typeof a, source: string, flag: boolean) => { await ctx.navigate(target.origin + "/notices/sources/" + encodeURIComponent(source)); await ctx.submit(flag ? "subscribe" : "unsubscribe", {}); await ctx.wait(`location.search.includes(${JSON.stringify(flag ? "subscribed" : "unsubscribed")})`); };
    const xss = async (ctx: typeof a) => { assert.equal(await ctx.evaluate("window.__notice_xss===undefined"), true); assert.equal(await ctx.evaluate("!!document.querySelector('[onerror],a[href^=\"javascript:\"],a[href^=\"data:\"],a[href^=\"file:\"],a[href^=\"ftp:\"]')"), false); };

    stage = "guest"; await guest.navigate(target.origin + "/notices/all"); assert.equal(await count(guest), 20); await xss(guest);
    assert.equal(await guest.evaluate("[...document.querySelectorAll('a[target=\"_blank\"]')].every(a=>a.rel.includes('noopener')&&a.rel.includes('noreferrer'))"), true);
    await guest.navigate(target.origin + "/notices/sources"); assert.equal(await guest.evaluate("document.querySelectorAll('form[action=\"/notices/actions\"]').length"), 0); assert.equal(await guest.evaluate("document.body.innerText.includes('로그인하고 구독하기')"), true); await xss(guest);
    await guest.navigate(target.origin + "/notices"); assert.equal(await count(guest), 0); assert.equal(await guest.evaluate("document.body.innerText.includes('전체 공지 보기')"), true);
    await guest.navigate(target.origin + "/notices/detail/" + encodeURIComponent(unsafe)); assert.equal(await guest.evaluate("document.body.innerText.includes('원문 링크를 표시할 수 없습니다')"), true); await xss(guest);
    await guest.navigate(target.origin + "/notices/detail/" + encodeURIComponent(internal)); assert.equal(await guest.evaluate("!!document.querySelector('a[href=\"/go/knu-main?doc_no=1101&note_div=row\"]')"), true);
    pass("guest public/all/source/detail and login CTA, no private feed/mutation controls; safe external rel/scheme omission and exact KNU internal link preserved");

    stage = "A unverified subscriptions"; await login(a, userA);
    for (const source of ["knu-main", "knu-haksa", "see", "seeai"]) await subscribe(a, source, false);
    await a.navigate(target.origin + "/notices"); assert.equal(await a.evaluate("document.body.innerText.includes('구독한 출처가 없습니다')"), true);
    await subscribe(a, "see", true); await subscribe(a, "seeai", true); await a.navigate(target.origin + "/notices"); assert.equal(await count(a), 20);
    await a.submitForm('form[aria-label="공지 표시 개수"]', { limit: "50" });
    await a.wait("location.search.includes('limit=50') && document.querySelectorAll('[data-notice]').length===50");
    assert.deepEqual(await sources(a), ["see", "seeai"]); await xss(a);
    await a.evaluate("document.querySelector('nav[aria-label=\"공지 페이지 이동\"] a[rel=next]').click()");
    await a.wait("location.search.includes('page=2') && location.search.includes('limit=50') && document.querySelectorAll('[data-notice]').length===12");
    await a.evaluate("document.querySelector('nav[aria-label=\"공지 페이지 이동\"] a[rel=prev]').click()");
    await a.wait("location.search.includes('page=1') && document.querySelectorAll('[data-notice]').length===50");
    await a.submitForm('form[aria-label="공지 검색"]', { q: `한국어 장학 ${tag}`.normalize("NFD"), source: "see", category: "학사" }); await a.wait("document.querySelectorAll('[data-notice]').length===30"); assert.deepEqual(await sources(a), ["see"]);
    await a.submitForm('form[aria-label="공지 검색"]', { q: "없는조건 " + tag, source: "see", category: "학사" }); assert.equal(await a.evaluate("document.body.innerText.includes('조건에 맞는 공지가 없습니다')"), true);
    pass("unverified A native subscriptions, empty state, only A/C 50+12 pages, actual next-link/reload persistence and Korean NFC literal search/source/category/no-match");

    stage = "B and preference changes"; await login(b, userB); for (const source of ["knu-main", "knu-haksa", "see", "seeai"]) await subscribe(b, source, false);
    await subscribe(b, "cse", true); await b.navigate(target.origin + "/notices?limit=50"); assert.deepEqual(await sources(b), ["cse"]); assert.equal(await count(b), 32); await xss(b);
    await subscribe(a, "see", false); await a.navigate(target.origin + "/notices?limit=50"); assert.deepEqual(await sources(a), ["seeai"]); assert.equal(await count(a), 31);
    await subscribe(a, "cse", true); await a.navigate(target.origin + "/notices?limit=50"); assert.deepEqual(await sources(a), ["cse", "seeai"]);
    await subscribe(a, "cse", false); await subscribe(a, "seeai", false); await a.navigate(target.origin + "/notices"); assert.equal(await count(a), 0); assert.equal(await a.evaluate("!!document.querySelector('a[href=\"/notices/sources\"]')"), true);
    await b.navigate(target.origin + "/notices"); assert.deepEqual(await sources(b), ["cse"]);
    pass("unverified B sees B only including inert unsafe-link row; A unsubscribe A/subscribe B yields B/C, zero subscriptions stays empty, B preferences unaffected");

    stage = "requests and management"; await a.navigate(target.origin + "/notices/requests"); assert.equal(await a.evaluate("!!document.querySelector('form[aria-label=\"새 출처 요청\"]')"), false);
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${userU.account_id},'notice_source_manager')`;
    stage = "request creation"; await a.navigate(target.origin + "/notices/requests"); await a.submit("request", { name: `한국어 요청 <img onerror="window.__notice_xss=8"> ${tag}`, url: candidate, reason: "필요한 공지\n한국어", notes: "참고" }); await a.wait("location.search.includes('request_created')"); await xss(a);
    const r = (await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id}`)[0]; f.requestIds.add(r.request_id);
    await b.navigate(target.origin + "/notices/requests"); assert.equal(await b.evaluate("document.body.innerText.includes('내 요청')"), false);
    for (const user of f.users) for (const value of [user.id, user.account_id, user.email, user.nickname]) assert.equal(await b.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(value)})`), false);
    stage = "manager login"; await login(manager, userU);
    stage = "manager planned review"; await manager.navigate(target.origin + "/notices/manage"); await manager.submit("review_request", { request_id: r.request_id, state: "planned", public_reason: "검토 예정 " + tag, source_id: "" }); await manager.wait("location.search.includes('saved')");
    await a.navigate(target.origin + "/notices/requests"); await a.submit("cancel_request", { request_id: r.request_id }); assert.equal(await a.evaluate("document.body.innerText.includes('지원 예정') && document.body.innerText.includes('요청자 취소')"), true);
    await manager.navigate(target.origin + "/notices/manage"); await manager.submit("review_request", { request_id: r.request_id, state: "supported", public_reason: "등록 확인 " + tag, source_id: "cse" });
    assert.equal((await sql`select count(*)::int n from notice_private.subscriptions where account_id=${userA.account_id}`)[0].n, 0);
    stage = "manager native exact default replacement";
    await manager.submit("defaults", { source_ids: ["cse"], reason: "신규 세트 " + tag }); await manager.wait("location.search.includes('saved')");
    await subscribe(a, "see", true); await subscribe(a, "seeai", true);
    await manager.navigate(target.origin + "/notices/sources/see"); await manager.submit("source", { display_name: '한국어 전자 <img src=x onerror="window.__notice_xss=3">', public_url: candidate, description: '<script>window.__notice_xss=4</script>', category: "학사", state: "paused", reason: "정비 " + tag });
    await a.navigate(target.origin + "/notices"); assert.deepEqual(await sources(a), ["see", "seeai"]); assert.equal(await a.evaluate("document.body.innerText.includes('일시 중단')"), true); await xss(a);
    await b.navigate(target.origin + "/notices/sources/see"); assert.equal(await b.evaluate("!!document.querySelector('[name=operation][value=subscribe]')"), false);
    assert.equal(touches, 0);
    pass("verified request/native capability review/default/metadata forms, status and requester cancellation, identity absent to other member, no auto-subscribe, paused subscribed history/new-subscribe denial and zero candidate fetches; stored scraped/source/request XSS inert");

    stage = "opaque source identities";
    const ids = await f.seedIdentifiers(), pair = [ids.nfc, ids.nfd];
    const ownedPair = async () => (await sql`select source_id from notice_private.subscriptions where account_id=${userA.account_id} and source_id=any(${pair}::text[]) order by source_id`).map(r => r.source_id).sort();
    for (const entry of ids.entries) for (const ctx of [guest, a]) {
      await ctx.navigate(target.origin + "/notices/sources/" + encodeURIComponent(entry.id));
      assert.equal(await ctx.evaluate("document.querySelector('h1').textContent"), entry.name);
      await ctx.navigate(target.origin + "/notices/detail/" + encodeURIComponent(entry.noticeId));
      assert.equal(await ctx.evaluate("document.querySelector('h1').textContent"), entry.title);
    }
    for (const id of pair) { await subscribe(a, id, true); assert.deepEqual(await ownedPair(), [id]); await subscribe(a, id, false); assert.deepEqual(await ownedPair(), []); }
    for (const id of pair) await subscribe(a, id, true);
    assert.deepEqual(await ownedPair(), [...pair].sort());
    for (const id of pair) {
      await a.navigate(target.origin + "/notices?source=" + encodeURIComponent(id));
      assert.deepEqual(await a.evaluate("[...document.querySelectorAll('[data-notice]')].map(x=>x.dataset.notice)"), [`${id}:fixture`]);
    }
    await b.navigate(target.origin + "/notices?source=" + encodeURIComponent(ids.nfd)); assert.equal(await count(b), 0);
    await subscribe(a, ids.nfd, false); assert.deepEqual(await ownedPair(), [ids.nfc]); await subscribe(a, ids.nfc, false);
    const nfcBefore = (await sql`select * from notice_sources where source_id=${ids.nfc}`)[0];
    await manager.navigate(target.origin + "/notices/sources/" + encodeURIComponent(ids.nfd));
    await manager.submit("source", { display_name: "NFD Edge source", public_url: "", description: "", category: "학사", state: "paused", reason: "exact Edge " + tag }); await manager.wait("location.search.includes('saved')");
    assert.equal((await sql`select state from notice_sources where source_id=${ids.nfd}`)[0].state, "paused");
    assert.deepEqual((await sql`select * from notice_sources where source_id=${ids.nfc}`)[0], nfcBefore);
    await manager.submit("source", { state: "active", reason: "exact Edge " + tag }); await manager.wait("location.search.includes('saved')");
    await manager.navigate(target.origin + "/notices/manage"); await manager.submit("defaults", { source_ids: pair, reason: "exact Edge " + tag }); await manager.wait("location.search.includes('saved')");
    assert.deepEqual((await sql`select source_id from notice_private.default_sources order by source_id`).map(r => r.source_id).sort(), [...pair].sort());
    await a.navigate(target.origin + "/notices/requests"); await a.submit("request", { name: "Exact Edge source " + tag, url: candidate + "/exact", reason: "exact", notes: "" }); await a.wait("location.search.includes('request_created')");
    const exact = (await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id} and candidate_url=${candidate + "/exact"}`)[0]; f.requestIds.add(exact.request_id);
    await manager.navigate(target.origin + "/notices/manage"); await manager.submit("review_request", { request_id: exact.request_id, state: "planned", public_reason: "exact Edge " + tag, source_id: "" }); await manager.wait("location.search.includes('saved')");
    await manager.submit("review_request", { request_id: exact.request_id, state: "supported", public_reason: "exact Edge " + tag, source_id: ids.nfd }); await manager.wait("location.search.includes('saved')");
    assert.equal((await sql`select source_id from notice_private.source_requests where request_id=${exact.request_id}`)[0].source_id, ids.nfd);
    assert.equal(touches, 0);
    pass("actual guest/member opaque source+notice routes and native NFC/NFD subscription coexistence/unsubscribe/SQL-filtered feeds; B isolated, NFD manager state/defaults/request link leave NFC unchanged");

    stage = "N1 N2 native defaults round trips"; await mkdir(path.resolve(".recon"), { recursive: true });
    const special = await f.seedDefaults();
    const defaults = async () => (await sql`select source_id from notice_private.default_sources order by source_id`).map(r => r.source_id).sort();
    const selectedDefaults = async () => {
      assert.equal(await manager.evaluate("!!document.querySelector('form[aria-label=\"신규 회원 기본 구독 변경\"] select[data-default-catalog][multiple]')"), true);
      return (await manager.evaluate("[...document.querySelectorAll('input[type=hidden][name=source_ids]')].map(x=>x.value)")).sort();
    };
    const existingAccounts = f.users.map(user => user.account_id);
    const beforeDefaults = await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${existingAccounts}::uuid[]) order by account_id,source_id`;
    for (const selected of [[special.comma], [special.ascii, special.comma], [special.astral], [special.ascii], pair, [special.percent], []]) {
      const expected = [...selected].sort(); await manager.navigate(target.origin + "/notices/manage");
      await manager.submit("defaults", { source_ids: selected, reason: "native selections " + tag }); await manager.wait("location.search.includes('saved')");
      await manager.navigate(target.origin + "/notices/manage"); assert.deepEqual(await selectedDefaults(), expected); assert.deepEqual(await defaults(), expected);
      await manager.submit("defaults", { reason: "native reason-only " + tag }); await manager.wait("location.search.includes('saved')");
      await manager.navigate(target.origin + "/notices/manage"); assert.deepEqual(await selectedDefaults(), expected); assert.deepEqual(await defaults(), expected);
      assert.equal(await manager.evaluate("document.body.innerText.includes('잠시 후 다시')"), false);
      assert.deepEqual(await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${existingAccounts}::uuid[]) order by account_id,source_id`, beforeDefaults);
      if (selected.length === 1 && (selected[0] === special.comma || selected[0] === special.astral)) {
        const shot = await connection.call("Page.captureScreenshot", { format: "png" }, manager.sessionId);
        await writeFile(path.resolve(`.recon/issue15-n1n2-default-${selected[0] === special.comma ? "comma" : "astral"}.png`), Buffer.from(shot.data, "base64"));
      }
    }
    pass("N1/N2 actual native multiple-select save/reload/reason-only save/reload retain comma-only and ASCII+comma, emoji 78 points/143 units, ASCII, NFC/NFD, literal-percent and empty selections; form remains present and existing subscriptions unchanged");

    stage = "390px and 320px source headings";
    const longName = ids.entries.find(e => e.id === ids.long)!.name, layouts: Record<string, unknown>[] = [];
    for (const width of [390, 320]) for (const [label, ctx] of [["guest", guest], ["member", a], ["manager", manager]] as const) {
      await connection.call("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, ctx.sessionId);
      await ctx.navigate(target.origin + "/notices/sources/" + encodeURIComponent(ids.long));
      const layout = await ctx.evaluate("(()=>{const h=document.querySelector('h1'),r=document.documentElement,s=getComputedStyle(h);return {clientWidth:r.clientWidth,scrollWidth:r.scrollWidth,text:h.textContent,wrapped:h.getBoundingClientRect().height>parseFloat(s.lineHeight)*1.5,headingFits:h.scrollWidth<=h.clientWidth};})()");
      assert.equal(layout.text, longName); assert.equal(layout.clientWidth, width); assert.ok(layout.scrollWidth <= layout.clientWidth); assert.equal(layout.wrapped, true); assert.equal(layout.headingFits, true);
      assert.equal(await ctx.evaluate("!!document.querySelector('[name=operation][value=source]')"), label === "manager");
      layouts.push({ role: label, clientWidth: layout.clientWidth, scrollWidth: layout.scrollWidth, fullTitleWrapped: layout.wrapped });
      const shot = await connection.call("Page.captureScreenshot", { format: "png" }, ctx.sessionId); await writeFile(path.resolve(`.recon/issue15-n1n2-source-${label}-${width}.png`), Buffer.from(shot.data, "base64"));
      for (const source of ["cse", ids.nfc, ids.nfd]) {
        await ctx.navigate(target.origin + "/notices/sources/" + encodeURIComponent(source));
        assert.equal(await ctx.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), true);
        if (source === "cse") assert.equal(await ctx.evaluate("document.querySelector('h1').textContent"), "경북대학교 컴퓨터학부");
      }
    }
    await sql`update notice_private.source_requests set name=${longName} where request_id=${exact.request_id}`;
    for (const width of [390, 320]) {
      await connection.call("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, manager.sessionId);
      await manager.navigate(target.origin + "/notices/manage"); assert.equal(await manager.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), true);
      assert.equal(await manager.evaluate(`[...document.querySelectorAll('h2')].some(h=>h.textContent===${JSON.stringify(longName)})`), true);
      assert.equal(await manager.evaluate("!!document.querySelector('select[data-default-catalog][multiple]')"), true);
    }
    console.log(JSON.stringify({ actualProductionSourceLayouts: layouts, widths: [390, 320], asciiAndNfcNfdRoutesFit: true, managementHeadingAndDefaultsFit: true }));
    for (const ctx of [guest, a, manager]) await connection.call("Emulation.clearDeviceMetricsOverride", {}, ctx.sessionId);
    pass("390px/320px guest/member/manager complete long source h1 wraps with scrollWidth<=clientWidth; ASCII/NFC-NFD source routes and management h2/defaults form fit; CSS unchanged");

    stage = "N3 paged default selection";
    const catalog = await f.seedCatalog(), firstId = catalog.entries[0].id, outsideId = catalog.entries[50].id;
    const catalogAccounts = f.users.map(user => user.account_id);
    const beforeCatalog = await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${catalogAccounts}::uuid[]) order by account_id,source_id`;
    const expectSelection = async (ids: string[]) => {
      await manager.wait(`JSON.stringify([...document.querySelectorAll('input[type=hidden][name=source_ids]')].map(x=>x.value).sort())===${JSON.stringify(JSON.stringify([...ids].sort()))}`);
      assert.deepEqual(await selectedDefaults(), [...ids].sort());
    };
    const turnPage = async (next: boolean, page: number) => {
      const selector = next ? "[data-catalog-next]" : "[data-catalog-previous]";
      assert.equal(await manager.evaluate(`!!document.querySelector(${JSON.stringify(selector)}) && !document.querySelector(${JSON.stringify(selector)}).disabled`), true, "N3 regression: catalog navigation must reach a new choice outside first50");
      await manager.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
      await manager.wait(`document.querySelector('[data-catalog-page]').dataset.catalogPage==='${page}' && document.querySelector('[data-catalog-page]').getAttribute('aria-busy')==='false'`);
    };
    const searchCatalog = async (value: string) => {
      await manager.evaluate(`(()=>{const input=document.querySelector('input[type=search]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(value)});input.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
    };
    const removeDefault = async (id: string, retained: string[]) => {
      await manager.evaluate(`[...document.querySelectorAll('[data-default-remove]')].find(x=>x.dataset.defaultRemove===${JSON.stringify(id)}).click()`); await expectSelection(retained);
    };
    const saveDefaults = async (expected: string[], reason: string) => {
      await manager.submit("defaults", { reason: `${reason} ${tag}` }); await manager.wait("location.search.includes('saved')");
      assert.deepEqual(await defaults(), [...expected].sort());
      await manager.navigate(target.origin + "/notices/manage"); await expectSelection(expected);
      assert.equal(await manager.evaluate("document.querySelectorAll('[data-default-remove]').length"), expected.length);
    };
    await manager.navigate(target.origin + "/notices/manage"); await expectSelection([]);
    assert.equal(await manager.evaluate("document.querySelectorAll('select[data-default-catalog] option').length"), 50);
    assert.equal(await manager.evaluate(`[...document.querySelector('select[data-default-catalog]').options].some(x=>x.value===${JSON.stringify(outsideId)})`), false);
    await turnPage(true, 2);
    assert.equal(await manager.evaluate(`[...document.querySelector('select[data-default-catalog]').options].some(x=>x.value===${JSON.stringify(outsideId)}&&x.textContent.includes('한국어 장학 출처'))`), true);
    await manager.selectDefaults([outsideId]); await expectSelection([outsideId]);
    await searchCatalog("없는조건"); await manager.wait("document.querySelector('select[data-default-catalog]').options.length===0");
    assert.equal(await manager.evaluate("document.body.innerText.includes('현재 페이지에 검색 결과가 없습니다')"), true); await expectSelection([outsideId]);
    await turnPage(false, 1); await expectSelection([outsideId]);
    await searchCatalog(""); await manager.wait("document.querySelector('select[data-default-catalog]').options.length===50");
    await manager.selectDefaults([firstId]); await expectSelection([firstId, outsideId]);
    await turnPage(true, 2); await expectSelection([firstId, outsideId]);
    await saveDefaults([firstId, outsideId], "N3 native two pages");
    await saveDefaults([firstId, outsideId], "N3 native reason-only");
    await turnPage(true, 2); await removeDefault(firstId, [outsideId]); await saveDefaults([outsideId], "N3 remove page one on page two");
    await manager.selectDefaults([firstId]); await expectSelection([firstId, outsideId]);
    await removeDefault(outsideId, [firstId]); await saveDefaults([firstId], "N3 remove page two on page one");
    pass("N3 actual native page-two Korean/comma choice, no-result search and return to page one retain selections; two-page save/reload/reason-only exact DB PASS, both off-page selective removals preserve the other and selected entries remain removable");

    stage = "N3 fifty selection cap";
    const fifty = catalog.entries.slice(0, 50).map(s => s.id);
    await manager.selectDefaults(fifty); await expectSelection(fifty);
    await turnPage(true, 2); await manager.selectDefaults([outsideId]);
    await manager.wait("[...document.querySelectorAll('[role=alert]')].some(x=>x.textContent.includes('최대 50개'))"); await expectSelection(fifty);
    assert.equal(await manager.evaluate("document.querySelector('select[data-default-catalog]').selectedOptions.length"), 0);
    await saveDefaults(fifty, "N3 native fifty retained");
    const denial = await manager.evaluate(`(async()=>{const form=new URLSearchParams([['operation','defaults'],...${JSON.stringify([...fifty, outsideId])}.map(id=>['source_ids',id]),['reason','N3 direct51 ${tag}']]);const response=await fetch('/notices/actions',{method:'POST',body:form});return new URL(response.url).searchParams.get('message');})()`);
    assert.equal(denial, "invalid_input"); assert.deepEqual(await defaults(), [...fifty].sort());
    pass("N3 actual native 50 choices remain intact after page-two 51st attempt with understandable feedback and no silent truncation; save retains exactly50 and direct HTTP51 rejects without DB changes");

    stage = "N3 responsive catalog controls and final initialization";
    // Clear through the global removable list; no hidden-field test bypass.
    for (const id of fifty) await removeDefault(id, fifty.slice(fifty.indexOf(id) + 1));
    await turnPage(true, 2);
    const finalDefaults = [outsideId, catalog.entries[51].id, catalog.entries[53].id, catalog.entries[54].id];
    await manager.selectDefaults(finalDefaults); await expectSelection(finalDefaults); await xss(manager);
    await saveDefaults(finalDefaults, "N3 final exact comma emoji NFC NFD"); await saveDefaults(finalDefaults, "N3 final reason-only");
    const finalAccount = await f.newDefaultAccount();
    assert.deepEqual((await sql`select source_id from notice_private.subscriptions where account_id=${finalAccount.account_id}`).map(r => r.source_id).sort(), [...finalDefaults].sort());
    assert.equal((await sql`select count(*)::int n from notice_private.subscription_initializations where account_id=${finalAccount.account_id}`)[0].n, 1);
    assert.deepEqual(await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${catalogAccounts}::uuid[]) order by account_id,source_id`, beforeCatalog);
    const catalogLayouts: Record<string, unknown>[] = [];
    for (const width of [390, 320]) {
      await connection.call("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, manager.sessionId);
      await manager.navigate(target.origin + "/notices/manage"); await expectSelection(finalDefaults);
      await turnPage(true, 2); await searchCatalog("한국어"); await manager.wait("document.querySelector('select[data-default-catalog]').options.length===1"); await expectSelection(finalDefaults);
      assert.equal(await manager.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), true);
      await searchCatalog(""); await manager.wait("document.querySelector('select[data-default-catalog]').options.length===50");
      await turnPage(true, 3); const lastSize = await manager.evaluate("document.querySelector('select[data-default-catalog]').options.length"); assert.ok(lastSize > 0 && lastSize < 50);
      assert.equal(await manager.evaluate("document.querySelector('[data-catalog-next]').disabled"), true);
      await turnPage(false, 2); await expectSelection(finalDefaults); await xss(manager);
      const layout = await manager.evaluate("({clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth})"); assert.ok(layout.scrollWidth <= layout.clientWidth);
      catalogLayouts.push({ width, ...layout, searchAndPagingOperable: true, lastPartialPage: lastSize });
      await manager.evaluate("document.querySelector('[data-catalog-page]').scrollIntoView()");
      const shot = await connection.call("Page.captureScreenshot", { format: "png" }, manager.sessionId); await writeFile(path.resolve(`.recon/issue15-n3-management-${width}.png`), Buffer.from(shot.data, "base64"));
    }
    const catalogStates = await sql`select source_id,state from notice_sources`;
    try {
      await sql`update notice_sources set state='paused'`;
      await manager.navigate(target.origin + "/notices/manage"); await expectSelection(finalDefaults);
      assert.equal(await manager.evaluate("document.querySelector('select[data-default-catalog]').options.length"), 0);
      assert.equal(await manager.evaluate("document.body.innerText.includes('이 페이지에 활성 출처가 없습니다') && document.querySelector('[data-catalog-next]').disabled && document.querySelector('[data-catalog-previous]').disabled"), true);
    } finally { for (const source of catalogStates) await sql`update notice_sources set state=${source.state} where source_id=${source.source_id}`; }
    await connection.call("Emulation.clearDeviceMetricsOverride", {}, manager.sessionId);
    console.log(JSON.stringify({ actualN3ManagementLayouts: catalogLayouts, finalDefaultCount: finalDefaults.length, exactNewAccount: true, existingNoBackfill: true, emptyCatalogRetainsRemovableDefaults: true }));
    pass("N3 390/320 production management search/previous/next/partial-page controls operate without overflow; source-name XSS inert, empty catalog keeps removable defaults, comma/78-point astral/NFC-NFD final native reason-only/reload DB exact and new-account once/no existing backfill PASS");

    stage = "screens and withdrawal"; await mkdir(path.resolve(".recon"), { recursive: true });
    await a.navigate(target.origin + "/notices"); const desktop = await connection.call("Page.captureScreenshot", { format: "png" }, a.sessionId); await writeFile(path.resolve(".recon/issue15-my-feed.png"), Buffer.from(desktop.data, "base64"));
    await connection.call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, guest.sessionId); await guest.navigate(target.origin + "/notices/sources?view=all"); assert.equal(await guest.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"), true);
    const mobile = await connection.call("Page.captureScreenshot", { format: "png" }, guest.sessionId); await writeFile(path.resolve(".recon/issue15-sources-mobile.png"), Buffer.from(mobile.data, "base64"));
    const stale = await context(), cookies = (await connection.call("Storage.getCookies", { browserContextId: a.browserContextId })).cookies; await connection.call("Storage.setCookies", { browserContextId: stale.browserContextId, cookies });
    await a.navigate(target.origin + "/account/withdraw"); await a.submit("withdraw", { confirm: "withdraw" }); await a.wait("location.search.includes('withdrawn_done')");
    await stale.navigate(target.origin + "/notices"); assert.equal(await count(stale), 0); assert.equal(await stale.evaluate("document.body.innerText.includes('탈퇴한 계정') || document.body.innerText.includes('로그인하면')"), true);
    const denied = await stale.evaluate("(async()=>{const r=await fetch('/notices/actions',{method:'POST',body:new URLSearchParams({operation:'subscribe',source_id:'cse'})});return new URL(r.url).searchParams.get('message');})()"); assert.ok(["withdrawn", "unauthenticated"].includes(denied));
    assert.equal((await sql`select count(*)::int n from notice_private.subscriptions where account_id=${userA.account_id}`)[0].n, 0);
    assert.equal((await sql`select requester_id from notice_private.source_requests where request_id=${r.request_id}`)[0].requester_id, null);
    await guest.navigate(target.origin + "/notices/all"); assert.equal(await count(guest), 20); await xss(guest);
    pass("desktop/mobile screenshots captured, 390px no overflow; native withdrawal and stale-cookie UI/POST denial delete preferences/unlink requests while public notices remain");
    console.log(`PASS actual production notice browser suite: ${groups} groups`);
  } finally {
    if (rpc) { await rpc.call("Browser.close").catch(() => undefined); rpc.socket.close(); }
    if (child.exitCode === null) child.kill(); await delay(500);
    await new Promise<void>(resolve => sentinel.close(() => resolve())); await f.cleanup();
    const resolved = await realpath(profile), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue15-browser-")); await rm(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual notice browser", errorClass: e.name, code: e.code, source: e.stack?.match(/browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
