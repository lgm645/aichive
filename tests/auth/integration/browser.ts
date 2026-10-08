import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { localIntegrationTarget } from "./target";

// Real installed Chromium/Edge, fresh disposable profile/contexts, no browser
// dependency/download, personal profile, tracing, screenshots or credential logs.
const delay = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
type Reply = { result?: Record<string, any>; error?: { message: string } };
async function protocol(url: string) {
  const socket = new WebSocket(url), pending = new Map<number, { resolve: (r: any) => void; reject: (e: Error) => void }>(), events = new Map<string, number>();
  let sequence = 0;
  await new Promise<void>((resolve, reject) => { socket.onopen = () => resolve(); socket.onerror = () => reject(new Error("Browser protocol unavailable")); });
  socket.onmessage = event => {
    const reply = JSON.parse(String(event.data)) as Reply & { id?: number; method?: string; sessionId?: string };
    if (!reply.id) { if (reply.method) { const key=`${reply.sessionId}:${reply.method}`; events.set(key,(events.get(key)??0)+1); } return; }
    const waiter = pending.get(reply.id); if (!waiter) return; pending.delete(reply.id);
    if (reply.error) waiter.reject(new Error("Browser protocol command failed")); else waiter.resolve(reply.result);
  };
  socket.onclose = () => { for (const waiter of pending.values()) waiter.reject(new Error("Browser connection closed")); pending.clear(); };
  return { socket, events, call: (method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<any> => {
    const id = ++sequence;
    return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  } };
}

async function run() {
  let target;
  try { target = localIntegrationTarget(process.env); }
  catch { console.log("BLOCKED actual browser: isolated local opt-in/stack/keys unavailable"); process.exitCode = 2; return; }
  const executable = process.env.AUTH_TEST_BROWSER_EXECUTABLE ?? [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ].find(existsSync);
  if (!executable || !existsSync(executable)) { console.log("BLOCKED actual browser: installed Chromium/Edge executable required"); process.exitCode = 2; return; }
  const profile = await mkdtemp(path.join(tmpdir(), "aichive-issue9-browser-"));
  const browser = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: "ignore", windowsHide: true });
  const sql = postgres(target.database, { max: 1, connect_timeout: 5 });
  const admin = createClient(target.url, target.secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const ids: string[] = [], accounts: string[] = [], seenMail = new Set<string>();
  let rpc: Awaited<ReturnType<typeof protocol>> | undefined;
  try {
    let active = "";
    for (let n=0;n<100;n++) { try { active = await readFile(path.join(profile, "DevToolsActivePort"), "utf8"); break; } catch { await delay(100); } }
    const [port, endpoint] = active.trim().split(/\r?\n/); assert.match(port, /^\d+$/); assert.match(endpoint, /^\/devtools\/browser\//);
    rpc = await protocol(`ws://127.0.0.1:${port}${endpoint}`);
    const connection = rpc;
    const version = await connection.call("Browser.getVersion"); console.log(`Actual browser: ${version.product}`);
    const context = async () => {
      const { browserContextId } = await connection.call("Target.createBrowserContext", { disposeOnDetach: true });
      const { targetId } = await connection.call("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await connection.call("Target.attachToTarget", { targetId, flatten: true });
      await connection.call("Page.enable", {}, sessionId);
      const evaluate = async (expression: string) => {
        const r = await connection.call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
        if (r.exceptionDetails) {
          const details = r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? "";
          console.error(JSON.stringify({ browserDomFailure: true, missingElement: /null|Missing fixture field/.test(details), transientContext: /context|navigation|destroyed|collected/i.test(details) }));
          const state = await connection.call("Runtime.evaluate", { expression: "({path:location.pathname,message:new URLSearchParams(location.search).get('message'),forms:[...document.querySelectorAll('[name=operation]')].map(x=>x.value),ready:document.readyState})", returnByValue: true }, sessionId).catch(() => null);
          if (state?.result?.value) console.error(JSON.stringify({ browserState: state.result.value }));
          throw new Error("Browser DOM assertion/action failed");
        }
        return r.result.value;
      };
      const wait = async (expression: string) => {
        for (let n=0;n<120;n++) { if (await evaluate(expression)) return; await delay(100); }
        console.error(JSON.stringify({ browserTimeout: await evaluate("({path:location.pathname,message:new URLSearchParams(location.search).get('message'),forms:[...document.querySelectorAll('[name=operation]')].map(x=>x.value),ready:document.readyState})") }));
        throw new Error("Browser expected state timed out");
      };
      const navigate = async (url: string) => {
        const key=`${sessionId}:Page.loadEventFired`, before=connection.events.get(key)??0;
        await connection.call("Page.navigate", { url }, sessionId);
        for (let n=0;n<200 && (connection.events.get(key)??0)<=before;n++) await delay(100);
        assert.ok((connection.events.get(key)??0)>before);
        await wait("document.readyState === 'complete' && location.href !== 'about:blank'");
      };
      const submit = async (operation: string, fields: Record<string, string>) => {
        await wait(`!!document.querySelector('[name="operation"][value="${operation}"]')`);
        const key=`${sessionId}:Page.loadEventFired`, before=connection.events.get(key)??0;
        await evaluate(`(() => { const form=document.querySelector('[name="operation"][value="${operation}"]').closest('form');
          for(const [name,value] of Object.entries(${JSON.stringify(fields)})){const input=form.querySelector('[name="'+name+'"]');if(!input)throw Error('Missing fixture field');if(input.type==='checkbox')input.checked=true;else input.value=value;}
          form.requestSubmit();return true;})()`);
        // Repeated saves can keep the same ?message=profile_saved URL. Wait for
        // this submission's actual navigation, not a previous page's message.
        for (let n=0;n<200 && (connection.events.get(key)??0)<=before;n++) await delay(100);
        assert.ok((connection.events.get(key)??0)>before);
        await wait("document.readyState === 'complete'");
      };
      return { browserContextId, sessionId, evaluate, wait, navigate, submit };
    };
    const a = await context(), b = await context(), tag = randomBytes(6).toString("hex");
    const email = `issue9-browser-${tag}@example.invalid`, password = randomBytes(24).toString("base64url"), changedPassword = randomBytes(24).toString("base64url");
    const mail = async (subject: string) => {
      for (let n=0;n<80;n++) {
        const r = await fetch(`${target.mail}/view/latest.html?query=${encodeURIComponent(`to:${email} subject:${subject}`)}`, { signal: AbortSignal.timeout(3000) });
        if (r.ok) { const html = await r.text(), link = html.match(/href="([^"]*\/auth\/v1\/verify[^\"]*)"/i)?.[1]?.replace(/&amp;/g, "&");
          if (link && !seenMail.has(link)) { const u = new URL(link); assert.equal(u.origin, target.url); assert.equal(u.pathname, "/auth/v1/verify"); seenMail.add(link); return u.href; }
        }
        await delay(250);
      }
      throw new Error("Local browser test mail unavailable");
    };
    await a.navigate(`${target.origin}/signup`); await a.submit("signup", { email, password });
    await a.wait("location.search.includes('signup_sent')");
    const user = (await sql`select id from auth.users where email=${email}`)[0]; assert.ok(user); ids.push(user.id);
    const confirm = await mail("Confirm"); await a.navigate(confirm);
    await a.navigate(`${target.origin}/account/profile`);
    await a.wait("!!document.querySelector('[name=nickname]')");
    assert.equal((await sql`select state from auth_private.member_verifications m join auth_private.accounts a using(account_id) where a.auth_user_id=${user.id}`)[0].state, "unverified");
    accounts.push((await sql`select account_id from auth_private.accounts where auth_user_id=${user.id}`)[0].account_id);
    const nickname = `brA_${tag}`;
    await a.submit("profile", { nickname }); await a.wait("location.search.includes('profile_saved')");
    await a.navigate(`${target.origin}/account/profile`); await a.wait(`document.body.innerText.includes(${JSON.stringify(nickname)})`);
    console.log("PASS actual browser: form signup, same-context email PKCE confirmation, nickname onboarding and SSR cookie reload; membership remains unverified");
    await a.navigate(confirm); await a.wait("location.search.includes('invalid_recovery')");
    await a.navigate(`${target.origin}/auth/confirm?code=malformed&next=https://evil.invalid`);
    await a.wait("location.pathname==='/login' && location.search.includes('invalid_recovery')");
    assert.equal(await a.evaluate("location.origin"), target.origin);
    await a.navigate(`${target.origin}/account/profile`); await a.submit("logout", {}); await a.wait("location.pathname==='/login'");
    await a.navigate(`${target.origin}/account/profile`); assert.equal(await a.evaluate("!!document.querySelector('[name=nickname]')"), false);
    await a.navigate(`${target.origin}/login`); await a.submit("login", { email, password, next: "/account/profile" });
    await a.wait(`location.pathname==='/account/profile' && document.body.innerText.includes(${JSON.stringify(nickname)})`);
    const bEmail = `issue9-browser-${tag}-b@example.invalid`;
    const bUser = await admin.auth.admin.createUser({ email: bEmail, password, email_confirm: true }); assert.ok(bUser.data.user && !bUser.error); ids.push(bUser.data.user.id);
    await b.navigate(`${target.origin}/login`); await b.submit("login", { email: bEmail, password, next: "/account/profile" }); await b.wait("!!document.querySelector('[name=nickname]')");
    accounts.push((await sql`select account_id from auth_private.accounts where auth_user_id=${bUser.data.user.id}`)[0].account_id);
    const bName = `brB_${tag}`; await b.submit("profile", { nickname: bName }); await b.wait("location.search.includes('profile_saved')");
    assert.equal(await b.evaluate(`document.body.innerText.includes(${JSON.stringify(nickname)})`), false);
    console.log("PASS actual browser: callback replay/malformed redirect denied, logout/login and independent user contexts");

    await b.submit("profile", { nickname: `00${tag}` }); await b.wait("location.search.includes('profile_saved')");
    await a.navigate(`${target.origin}/account/profile`); await a.submit("profile", { nickname: String.fromCodePoint(0x1ccf0).repeat(2)+tag });
    await a.wait("location.search.includes('nickname_taken')");
    await a.navigate(`${target.origin}/account/profile`); await a.wait(`document.body.innerText.includes(${JSON.stringify(nickname)})`);
    await b.submit("profile", { nickname: bName }); await b.wait("location.search.includes('profile_saved')");
    console.log("PASS actual browser: outlined-digit form claim collision rejected; losing owner keeps previous nickname");

    const recover = async () => {
      await delay(1500); await a.navigate(`${target.origin}/forgot-password`); await a.submit("recovery", { email });
      await a.wait("location.search.includes('recovery_sent')"); const link = await mail("Reset"); await a.navigate(link);
      await a.wait("location.pathname==='/account/reset-password' && !!document.querySelector('[name=password]')"); return link;
    };
    await recover();
    const recoveryCookies = (await connection.call("Storage.getCookies", { browserContextId: a.browserContextId })).cookies;
    const nonce = recoveryCookies.find((c: any) => c.name === "aichive-recovery"); assert.ok(nonce?.httpOnly); assert.equal(nonce.sameSite, "Lax");
    // Only this fixture's cookie is expired; no system clock or app policy change.
    await connection.call("Storage.setCookies", { browserContextId: a.browserContextId, cookies: [{ name: nonce.name, value: nonce.value, domain: nonce.domain, path: nonce.path, httpOnly: true, sameSite: "Lax", expires: Date.now()/1000-1 }] });
    await a.submit("password", { password: changedPassword }); await a.wait("location.search.includes('invalid_recovery')");
    console.log("PASS actual browser: HTTP-only recovery cookie expiry prevents password mutation");
    const successfulRecovery = await recover(); await a.submit("password", { password: changedPassword }); await a.wait("location.search.includes('password_updated')");
    await a.submit("login", { email, password, next: "/account/profile" }); await a.wait("location.search.includes('unauthenticated')");
    await a.submit("login", { email, password: changedPassword, next: "/account/profile" }); await a.wait("location.pathname==='/account/profile'");
    await a.navigate(successfulRecovery); await a.wait("location.search.includes('invalid_recovery')");
    console.log("PASS actual browser: recovery mail/reset, old password denied, new password accepted and email replay denied");

    await delay(1500); await a.navigate(`${target.origin}/forgot-password`); await a.submit("recovery", { email }); await a.wait("location.search.includes('recovery_sent')");
    const expiredEmail = await mail("Reset"), sent = Date.now(); console.log("Actual browser expiry: waiting beyond local provider's observed 60-second OTP lifetime");
    while (Date.now()-sent<62000) await delay(1000);
    await a.navigate(expiredEmail); await a.wait("location.pathname==='/login' && location.search.includes('invalid_recovery')");
    console.log("PASS actual browser: elapsed provider email-link expiry safely denied (at least 62 seconds)");
    await a.navigate(`${target.origin}/login`); await a.submit("login", { email, password: changedPassword, next: "/account/profile" }); await a.wait("location.pathname==='/account/profile'");
    // Actual Member Verification UI, local client preview and sandboxed proof
    // viewing. Grant only the explicit fixture reviewer's capability.
    await sql`insert into auth_private.account_capabilities values(${accounts[1]},'verification_reviewer')`;
    await a.navigate(`${target.origin}/account/verification`);
    await a.evaluate(`(() => {const data=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1EAAAAASUVORK5CYII='),c=>c.charCodeAt(0));const dt=new DataTransfer();dt.items.add(new File([data],'synthetic.png',{type:'image/png'}));const input=document.querySelector('input[name=proof]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
    await a.wait("!!document.querySelector('img[alt=\"제출 전 증빙 미리보기\"]') && document.querySelector('img').naturalWidth>0");
    await a.submit('submit',{eligibility:'incoming_student'});await a.wait("location.search.includes('submitted') && !!document.querySelector('[value=cancel]')");
    const application=(await sql`select application_id from auth_private.verification_applications where account_id=${accounts[0]} and state='pending'`)[0].application_id;
    await b.navigate(`${target.origin}/account/verification/reviewer`);await b.wait(`document.body.innerText.includes(${JSON.stringify(nickname)})`);
    await b.navigate(`${target.origin}/account/verification/reviewer/${application}`);
    assert.equal(await b.evaluate("document.querySelector('iframe').getAttribute('sandbox')"),'');
    const proofName=(await sql`select object_name from auth_private.verification_proofs where application_id=${application}`)[0].object_name;
    const expectedProof=(url:string)=>{try{const value=new URL(url);return value.origin===target.url&&value.pathname===`/storage/v1/object/sign/verification-proofs/${proofName}`;}catch{return false;}};
    let rendered=false;
    for(let n=0;n<80;n++){
      const frames=await connection.call('Page.getFrameTree',{},b.sessionId);
      const findFrame=(tree:any):any=>expectedProof(tree.frame.url)?tree.frame:(tree.childFrames??[]).map(findFrame).find(Boolean);
      const frame=findFrame(frames.frameTree);
      let proofSession=b.sessionId,contextId:number|undefined;
      if(frame){
        contextId=(await connection.call('Page.createIsolatedWorld',{frameId:frame.id,worldName:'verification-proof-check'},b.sessionId)).executionContextId;
      }else{
        // Chromium can isolate cross-site frames in their own renderer targets;
        // these are absent from the parent's Page.getFrameTree response.
        const targets=await connection.call('Target.getTargets');
        const child=targets.targetInfos.find((t:any)=>t.browserContextId===b.browserContextId&&t.type==='iframe'&&expectedProof(t.url));
        if(!child){await delay(100);continue;}
        proofSession=(await connection.call('Target.attachToTarget',{targetId:child.targetId,flatten:true})).sessionId;
      }
      const result=await connection.call('Runtime.evaluate',{expression:"document.contentType==='image/png' && document.images.length===1 && document.images[0].naturalWidth>0",returnByValue:true,...(contextId?{contextId}: {})},proofSession);
      if(proofSession!==b.sessionId)await connection.call('Target.detachFromTarget',{sessionId:proofSession});
      if(result.result?.value===true){rendered=true;break;}
      await delay(100);
    }
    assert.ok(rendered,'Signed synthetic proof image must actually render');
    await b.submit('approve',{cohort:'26'});await b.wait("!!document.querySelector('[value=revoke]')");
    await a.navigate(`${target.origin}/account/verification`);await a.wait("document.body.innerText.includes('현재 회원 인증: 인증됨')");
    await b.submit('revoke',{reason:'wrong_approval'});await b.wait("document.body.innerText.includes('현재 회원 인증 취소됨')");
    await a.navigate(`${target.origin}/account/verification`);assert.equal(await a.evaluate("!!document.querySelector('[value=submit]')"),false);await a.wait("document.body.innerText.includes('MVP에서는 다시 인증을 신청할 수 없습니다')");
    console.log('PASS actual browser verification: local image preview/native multipart submission, pending UI, reviewer queue/sandbox signed frame, approve and revoke; revoked reapplication unavailable');
    const stale = await context();
    const oldCookies = (await connection.call("Storage.getCookies", { browserContextId: a.browserContextId })).cookies;
    await connection.call("Storage.setCookies", { browserContextId: stale.browserContextId, cookies: oldCookies });
    await stale.navigate(`${target.origin}/account/profile`); await stale.wait(`document.body.innerText.includes(${JSON.stringify(nickname)})`);
    await a.navigate(`${target.origin}/account/withdraw`); await a.submit("withdraw", { confirm: "withdraw" }); await a.wait("location.search.includes('withdrawn_done')");
    await stale.navigate(`${target.origin}/account/profile`); assert.equal(await stale.evaluate("!!document.querySelector('[name=nickname]')"), false);
    await b.navigate(`${target.origin}/account/profile`); await b.wait(`document.body.innerText.includes(${JSON.stringify(bName)})`);
    console.log("PASS actual browser: withdrawn account denied in stale-cookie context; other user retains independent access");
  } finally {
    if (ids.length) for (const row of await sql`select account_id from auth_private.accounts where auth_user_id=any(${ids}::uuid[])`) if (!accounts.includes(row.account_id)) accounts.push(row.account_id);
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    if (accounts.length) await sql.begin(async tx => {
      const objects=await tx`select p.object_name from auth_private.verification_proofs p join auth_private.verification_applications a using(application_id) where a.account_id=any(${accounts}::uuid[])`;
      if(objects.length){const removed=await admin.storage.from('verification-proofs').remove(objects.map(o=>o.object_name));assert.equal(removed.error,null);}
      await tx`delete from auth_private.verification_events where subject_account_id=any(${accounts}::uuid[]) or actor_account_id=any(${accounts}::uuid[])`;
      await tx`delete from auth_private.verification_proofs where application_id in(select application_id from auth_private.verification_applications where account_id=any(${accounts}::uuid[]))`;
      await tx`delete from auth_private.verification_applications where account_id=any(${accounts}::uuid[])`;
      for (const table of ["password_recoveries", "cleanup_jobs", "nickname_claims", "account_profiles", "archive_identity", "account_capabilities", "operational_restrictions", "member_verifications"]) await tx.unsafe(`delete from ${table === "account_profiles" ? "public" : "auth_private"}.${table} where account_id=any($1::uuid[])`, [accounts]);
      await tx`delete from auth_private.accounts where account_id=any(${accounts}::uuid[])`;
    });
    await sql.end();
    if (rpc) { await rpc.call("Browser.close").catch(() => undefined); rpc.socket.close(); }
    browser.kill(); await delay(1000);
    const resolved = await realpath(profile), root = await realpath(tmpdir());
    assert.ok(resolved.startsWith(root+path.sep) && path.basename(resolved).startsWith("aichive-issue9-browser-"));
    await rm(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
}
run().catch((error: unknown) => {
  const e = error as { name?: string; code?: string; stack?: string };
  console.error(JSON.stringify({ result: "FAIL actual browser", errorClass: e.name, code: e.code, source: e.stack?.match(/browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true }));
  process.exitCode = 1;
});
