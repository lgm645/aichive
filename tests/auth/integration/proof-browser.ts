import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes, randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { createClient } from '@supabase/supabase-js';
import { localIntegrationTarget } from './target';
import { syntheticPdf, syntheticPng } from './proof-fixtures';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
let phase = 'local opt-in';
async function protocol(url: string) {
  const socket = new WebSocket(url), pending = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>();
  const contexts = new Map<string, any[]>();
  let sequence = 0;
  await new Promise<void>((resolve, reject) => { socket.onopen = () => resolve(); socket.onerror = () => reject(Error('Browser unavailable')); });
  socket.onmessage = event => {
    const message = JSON.parse(String(event.data));
    if (!message.id) {
      if(message.method==='Runtime.executionContextCreated'&&message.params.context.auxData?.isDefault){
        const list=contexts.get(message.sessionId)??[];list.push(message.params.context);contexts.set(message.sessionId,list);
      }
      return;
    }
    const callback = pending.get(message.id); if (!callback) return; pending.delete(message.id);
    if (message.error) callback.reject(Error('Browser command failed')); else callback.resolve(message.result);
  };
  socket.onclose = () => { for (const callback of pending.values()) callback.reject(Error('Browser closed')); pending.clear(); };
  return { socket, contexts, call(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<any> {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(Error('Browser command timeout')); }, 15000);
      pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  } };
}

async function run() {
  const target = localIntegrationTarget(process.env);
  const executable = process.env.AUTH_TEST_BROWSER_EXECUTABLE ?? [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ].find(existsSync);
  if (!executable || !existsSync(executable)) throw Error('Installed Edge/Chromium required');
  const profile = await mkdtemp(path.join(tmpdir(), 'aichive-proof-browser-'));
  const browser = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`], { stdio: 'ignore', windowsHide: true });
  const sql = postgres(target.database, { max: 1, connect_timeout: 5 });
  const admin = createClient(target.url, target.secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const users: string[] = [], accounts: string[] = [], objects = new Set<string>();
  let connection: Awaited<ReturnType<typeof protocol>> | undefined;
  let checks = 0;
  const pass = (name: string) => { checks++; console.log('PASS actual proof browser: ' + name); };
  try {
    phase = 'browser startup';
    let endpoint = '';
    for (let n = 0; n < 100; n++) { try { endpoint = await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); break; } catch { await delay(100); } }
    const [port, route] = endpoint.trim().split(/\r?\n/);
    assert.match(port, /^\d+$/); assert.match(route, /^\/devtools\/browser\//);
    connection = await protocol(`ws://127.0.0.1:${port}${route}`);
    const rpc = connection;
    console.log('Actual proof browser: ' + (await rpc.call('Browser.getVersion')).product);
    const attach = async (targetId: string, browserContextId: string) => {
      const { sessionId } = await rpc.call('Target.attachToTarget', { targetId, flatten: true });
      await rpc.call('Page.enable', {}, sessionId);
      const evaluate = async (expression: string) => {
        const result = await rpc.call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }, sessionId);
        if (result.exceptionDetails) throw Error('Browser expression failed');
        return result.result.value;
      };
      const wait = async (expression: string) => {
        for (let n = 0; n < 150; n++) { try { if (await evaluate(expression)) return; } catch { /* Navigation replaces contexts. */ } await delay(100); }
        throw Error('Expected browser state missing');
      };
      const navigate = async (url: string) => { await rpc.call('Page.navigate', { url }, sessionId); await wait(`document.readyState==='complete' && location.href===${JSON.stringify(url)}`); };
      const submit = async (operation: string, values: Record<string, string>) => {
        await evaluate(`(() => {const form=document.querySelector('[name=operation][value="${operation}"]').closest('form');for(const [key,value] of Object.entries(${JSON.stringify(values)}))form.querySelector('[name="'+key+'"]').value=value;form.requestSubmit();return true;})()`);
      };
      return { targetId, browserContextId, sessionId, evaluate, wait, navigate, submit };
    };
    const context = async () => {
      const { browserContextId } = await rpc.call('Target.createBrowserContext', { disposeOnDetach: true });
      const { targetId } = await rpc.call('Target.createTarget', { url: 'about:blank', browserContextId });
      return attach(targetId, browserContextId);
    };
    type Page = Awaited<ReturnType<typeof context>>;
    const a = await context(), r = await context(), ordinary = await context(), member = await context(), anonymous = await context();
    const tag = randomBytes(5).toString('hex'), password = randomBytes(24).toString('base64url');
    phase = 'synthetic Auth fixtures';
    for (const [index, page] of [a, r, ordinary, member].entries()) {
      const email = `proof-${tag}-${index}@example.invalid`;
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      assert.ok(created.data.user && !created.error); users.push(created.data.user.id);
      await page.navigate(`${target.origin}/login`); await page.submit('login', { email, password, next: '/account/profile' });
      await page.wait("location.pathname==='/account/profile' && !!document.querySelector('[name=nickname]')");
      accounts.push((await sql`select account_id from auth_private.accounts where auth_user_id=${created.data.user.id}`)[0].account_id);
      await page.submit('profile', { nickname: `proof${index}_${tag}` }); await page.wait("location.search.includes('profile_saved')");
    }
    await sql`insert into auth_private.account_capabilities values(${accounts[1]},'verification_reviewer'),(${accounts[2]},'admin')`;
    const request = async (page: Page, pathname: string, form?: FormData) => {
      const { cookies } = await rpc.call('Storage.getCookies', { browserContextId: page.browserContextId });
      return fetch(new URL(pathname, target.origin), { redirect: 'manual', method: form ? 'POST' : 'GET', headers: { Cookie: cookies.map((c: any) => `${c.name}=${c.value}`).join('; '), ...(form ? { Origin: target.origin } : {}) }, body: form, signal: AbortSignal.timeout(20000) });
    };
    const popup = async (page: Page, selector: string) => {
      const before = new Set((await rpc.call('Target.getTargets')).targetInfos.map((t: any) => t.targetId));
      await page.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
      for (let n = 0; n < 150; n++) {
        const info = (await rpc.call('Target.getTargets')).targetInfos.find((t: any) => t.browserContextId === page.browserContextId && t.type === 'page' && !before.has(t.targetId));
        if (info) return attach(info.targetId, page.browserContextId);
        await delay(100);
      }
      throw Error('Proof popup missing');
    };
    const pdfState = async (page: Page) => {
      const infos = (await rpc.call('Target.getTargets')).targetInfos.filter((t: any) => t.browserContextId === page.browserContextId && ['page', 'iframe'].includes(t.type));
      let errorDocument = false;
      for (const info of infos) {
        const { sessionId } = await rpc.call('Target.attachToTarget', { targetId: info.targetId, flatten: true });
        try {
          const frame = await rpc.call('Page.getFrameTree', {}, sessionId).catch(() => null);
          if (frame && JSON.stringify(frame).includes('chrome-error://')) errorDocument = true;
          // Edge's native PDF UI differs from Chromium's pdf-viewer element.
          // Its accessibility tree exposes text decoded by the actual PDF
          // renderer, so require this fixture's visible content, not HTTP/embeds.
          const accessibility=await rpc.call('Accessibility.getFullAXTree',{},sessionId).catch(()=>null);
          if(accessibility?.nodes.some((node:any)=>String(node.name?.value??'').includes('AICHIVE PDF PROOF TEST')))
            return {rendered:true,errorDocument:false};
          await rpc.call('Runtime.enable',{},sessionId);
          // The built-in viewer can be a same-process extension child frame.
          // Its default world exposes native viewer load state; isolated worlds
          // intentionally lack the extension element's JavaScript properties.
          for(const context of rpc.contexts.get(sessionId)??[]){
            const value=await rpc.call('Runtime.evaluate',{contextId:context.id,returnByValue:true,expression:`(() => {const v=document.querySelector('pdf-viewer');return {viewer:!!v,loaded:typeof v?.getLoadSucceededForTesting==='function'&&v.getLoadSucceededForTesting(),pages:v?.documentDimensions?.pageDimensions?.length??0};})()`},sessionId).catch(()=>null);
            if(value?.result?.value?.loaded&&value.result.value.pages===1)return {rendered:true,errorDocument:false};
          }
        } finally { rpc.contexts.delete(sessionId); await rpc.call('Target.detachFromTarget', { sessionId }); }
      }
      // Edge's alternate native PDF engine may not publish document text in
      // CDP accessibility. Check its actual rendered pixels instead: two large
      // distinct color markers exist only inside our synthetic PDF page. This
      // decodes the browser screenshot in memory, never the uploaded PDF bytes.
      const native=await page.evaluate("document.contentType==='application/pdf' || !!document.querySelector('embed[type=\"application/pdf\"]')");
      if(native&&!errorDocument){
        const screenshot=await rpc.call('Page.captureScreenshot',{format:'png'},page.sessionId);
        const pixels=await page.evaluate(`(async()=>{const data=Uint8Array.from(atob(${JSON.stringify(screenshot.data)}),c=>c.charCodeAt(0)),bitmap=await createImageBitmap(new Blob([data],{type:'image/png'})),canvas=new OffscreenCanvas(bitmap.width,bitmap.height),ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;let green=0,pink=0;for(let i=0;i<bytes.length;i+=4){const [r,g,b]=bytes.subarray(i,i+3);if(r>20&&r<45&&g>170&&g<210&&b>50&&b<90)green++;if(r>235&&g>45&&g<80&&b>110&&b<145)pink++;}return {green,pink};})()`);
        if(pixels.green>1000&&pixels.pink>1000)return {rendered:true,errorDocument:false};
      }
      return { rendered: false, errorDocument };
    };
    const waitPdf = async (page: Page) => {
      let state = { rendered: false, errorDocument: false };
      for (let n = 0; n < 100; n++) { state = await pdfState(page); if (state.rendered) return state; await delay(100); }
      console.error(JSON.stringify({ nativePdfRendered: state.rendered, internalErrorDocument: state.errorDocument, signedUrlsSuppressed: true }));
      if(process.env.AUTH_TEST_PROOF_SCREENSHOT==='1'){
        const screenshot=await rpc.call('Page.captureScreenshot',{format:'png'},page.sessionId);
        await mkdir('.recon',{recursive:true});const file=path.resolve('.recon',`proof-native-${tag}.png`);
        await writeFile(file,Buffer.from(screenshot.data,'base64'),{flag:'wx'});console.error(JSON.stringify({syntheticDiagnosticImage:file}));
      }
      assert.ok(state.rendered, 'Native PDF must load its actual one-page document');
      return state;
    };
    const selectFile = async (bytes: Buffer, mime: string, filename: string) => {
      await a.evaluate(`(() => {const bytes=Uint8Array.from(atob(${JSON.stringify(bytes.toString('base64'))}),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],${JSON.stringify(filename)},{type:${JSON.stringify(mime)}}));const input=document.querySelector('[name=proof]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
    };
    const jpeg = Buffer.from(await a.evaluate("(() => {const c=document.createElement('canvas');c.width=2;c.height=2;const x=c.getContext('2d');x.fillStyle='#2468ac';x.fillRect(0,0,2,2);return c.toDataURL('image/jpeg').split(',')[1];})()"), 'base64');
    let pdfApplication = '', pdfObject = '', signedPdf = '', issuedAt = 0;
    for (const fixture of [{ mime: 'application/pdf', bytes: syntheticPdf(), name: 'synthetic.pdf' }, { mime: 'image/png', bytes: syntheticPng, name: 'synthetic.png' }, { mime: 'image/jpeg', bytes: jpeg, name: 'synthetic.jpg' }]) {
      phase = `${fixture.mime} local preview`;
      await a.navigate(`${target.origin}/account/verification`); await selectFile(fixture.bytes, fixture.mime, fixture.name);
      let previewRendered = false;
      if (fixture.mime === 'application/pdf') {
        await a.wait("!!document.querySelector('a[data-proof-preview]') || !!document.querySelector('iframe[title=\"제출 전 PDF 미리보기\"]')");
        if (await a.evaluate("!!document.querySelector('a[data-proof-preview]')")) {
          assert.equal(await a.evaluate("document.querySelector('a[data-proof-preview]').rel"), 'noopener noreferrer');
          const local = await popup(a, 'a[data-proof-preview]'); await waitPdf(local);
          assert.equal(await local.evaluate('window.opener===null'), true);
          await rpc.call('Target.closeTarget', { targetId: local.targetId }); previewRendered = true;
        }
      } else { await a.wait("document.querySelector('img[alt=\"제출 전 증빙 미리보기\"]')?.naturalWidth>0"); previewRendered = true; }
      phase = `${fixture.mime} native upload/pending`;
      await a.submit('submit', { eligibility: 'incoming_student' }); await a.wait("location.search.includes('submitted') && !!document.querySelector('[value=cancel]')");
      const [application] = await sql`select a.application_id,p.object_name,p.uploaded_at from auth_private.verification_applications a join auth_private.verification_proofs p using(application_id) where a.account_id=${accounts[0]} and a.state='pending'`;
      assert.ok(application?.uploaded_at); objects.add(application.object_name);
      await r.navigate(`${target.origin}/account/verification/reviewer`); await r.wait(`document.body.innerText.includes(${JSON.stringify(`proof0_${tag}`)})`);
      await r.navigate(`${target.origin}/account/verification/reviewer/${application.application_id}`);
      const access = await request(r, '/account/verification/proof/' + application.application_id);
      assert.equal(access.status, 302); assert.match(access.headers.get('cache-control') ?? '', /private.*no-store/);
      assert.equal(access.headers.get('referrer-policy'), 'no-referrer');
      const signed = access.headers.get('location')!, served = await fetch(signed);
      assert.equal(served.status, 200); assert.equal(served.headers.get('content-type')?.split(';')[0], fixture.mime);
      assert.deepEqual(Buffer.from(await served.arrayBuffer()), fixture.bytes);
      phase = `${fixture.mime} reviewer visible rendering`;
      if (fixture.mime === 'application/pdf') {
        if (await r.evaluate("!!document.querySelector('a[data-proof-pdf]')")) {
          const link = await r.evaluate("(() => {const a=document.querySelector('a[data-proof-pdf]');return {href:a.getAttribute('href'),target:a.target,rel:a.rel,frames:document.querySelectorAll('iframe').length};})()");
          assert.equal(link.href, '/account/verification/proof/' + application.application_id);
          assert.equal(link.target, '_blank'); assert.equal(link.rel, 'noopener noreferrer'); assert.equal(link.frames, 0);
          assert.doesNotMatch(await r.evaluate('document.documentElement.outerHTML'),/token=|storage\/v1\/object\/sign|service_role/);
          const native = await popup(r, 'a[data-proof-pdf]'); await waitPdf(native);
          assert.equal(await native.evaluate('window.opener===null'), true);
          await rpc.call('Target.closeTarget', { targetId: native.targetId });
        } else {
          // The reviewed implementation embeds a PDF in sandbox="". Its signed
          // request already returns 200; require actual native document loading.
          assert.equal(await r.evaluate("document.querySelector('iframe').getAttribute('sandbox')"), '');
          await waitPdf(r);
          assert.fail('PDF must use the protected native-view link');
        }
        assert.equal(previewRendered, true, 'Advertised local PDF preview must actually render');
        pdfApplication = application.application_id; pdfObject = application.object_name; signedPdf = signed; issuedAt = Date.now();
      } else {
        assert.equal(await r.evaluate("document.querySelector('iframe').getAttribute('sandbox')"), '');
        let rendered = false;
        for (let n = 0; n < 100; n++) {
          const infos = (await rpc.call('Target.getTargets')).targetInfos;
          const child = infos.find((t: any) => t.browserContextId === r.browserContextId && t.type === 'iframe' && t.url.startsWith(`${target.url}/storage/v1/object/sign/verification-proofs/${application.object_name}?`));
          if (child) {
            const { sessionId } = await rpc.call('Target.attachToTarget', { targetId: child.targetId, flatten: true });
            try { const result = await rpc.call('Runtime.evaluate', { expression: `document.contentType===${JSON.stringify(fixture.mime)} && document.images[0]?.naturalWidth>0`, returnByValue: true }, sessionId); rendered = result.result?.value === true; }
            finally { await rpc.call('Target.detachFromTarget', { sessionId }); }
          }
          if (rendered) break; await delay(100);
        }
        assert.ok(rendered, 'Signed image must actually decode in full sandbox');
      }
      assert.equal(access.headers.get('x-content-type-options'), 'nosniff');
      pass(`${fixture.mime}: local preview, actual upload/pending, queue/detail and decoded reviewer content`);
      if (fixture.mime !== 'application/pdf') { await a.submit('cancel', {}); await a.wait("location.search.includes('cancelled')"); }
      else {
        // Security/deletion cases run while this PDF is still pending. Cancel
        // only after they finish, so subsequent PNG/JPEG exercise real reapply.
        phase = 'PDF authorization matrix';
        for (const page of [a, ordinary, member, anonymous]) {
          const denied=await request(page,'/account/verification/proof/'+pdfApplication);
          assert.equal(denied.status,403);assert.match(denied.headers.get('cache-control')??'',/private.*no-store/);
          assert.equal(denied.headers.get('location'),null);assert.equal(denied.headers.get('x-content-type-options'),'nosniff');
        }
        for (const id of [randomUUID(), pdfObject, 'invalid-application']) assert.equal((await request(r, '/account/verification/proof/' + id)).status, 403);
        // Raw path/capability/request metadata never selects or authorizes proof.
        pass('PDF applicant/member/ordinary admin/anonymous and manipulated application/object identifiers denied');
        await sql`delete from auth_private.account_capabilities where account_id=${accounts[1]} and capability='verification_reviewer'`;
        const denied = await request(r, '/account/verification/proof/' + pdfApplication); assert.equal(denied.status, 403);
        await r.navigate(`${target.origin}/account/verification/proof/${pdfApplication}`);
        await r.wait("document.body.innerText.includes('증빙 접근 권한을 확인할 수 없습니다')");
        pass('capability removed after detail load: actual new browser proof request denied');
        await sql`insert into auth_private.account_capabilities values(${accounts[1]},'verification_reviewer')`;
        phase = 'PDF expired signed access';
        while (Date.now() - issuedAt < 62000) await delay(1000);
        assert.notEqual((await fetch(signedPdf)).status, 200); pass('actual elapsed 60-second PDF signed URL expired');
        phase = 'PDF deleted object';
        assert.equal((await admin.storage.from('verification-proofs').remove([pdfObject])).error, null);
        assert.equal((await request(r, '/account/verification/proof/' + pdfApplication)).status, 403);
        await r.navigate(`${target.origin}/account/verification/proof/${pdfApplication}`); await r.wait("document.body.innerText.includes('증빙 접근 권한을 확인할 수 없습니다')");
        pass('deleted PDF has no new signed/browser access');
        await a.submit('cancel', {}); await a.wait("location.search.includes('cancelled')");
      }
    }
    phase = 'invalid PDF upload contract';
    for (const file of [new File([syntheticPng], 'spoof.pdf', { type: 'application/pdf' }), new File(['<html><script>bad</script></html>'], 'invalid.pdf', { type: 'application/pdf' }), new File([syntheticPdf()], 'mime.pdf', { type: 'text/html' }), new File([Buffer.alloc(10 * 1024 * 1024 + 1)], 'large.pdf', { type: 'application/pdf' })]) {
      const form = new FormData(); form.set('operation', 'submit'); form.set('eligibility', 'incoming_student'); form.set('proof', file);
      assert.match((await request(a, '/account/verification/actions', form)).headers.get('location') ?? '', /invalid_input/);
    }
    assert.equal((await sql`select count(*)::integer total from auth_private.verification_applications where account_id=${accounts[0]} and state='pending'`)[0].total, 0);
    pass('PDF MIME spoof/invalid magic/active MIME/oversize rejected before application creation');
    console.log(JSON.stringify({ result: 'PASS actual PDF/image proof browser', checks }));
  } finally {
    for (const user of users) await admin.auth.admin.deleteUser(user);
    if (objects.size) assert.equal((await admin.storage.from('verification-proofs').remove([...objects])).error, null);
    if (accounts.length) await sql.begin(async tx => {
      await tx`delete from auth_private.verification_events where subject_account_id=any(${accounts}::uuid[]) or actor_account_id=any(${accounts}::uuid[])`;
      await tx`delete from auth_private.verification_proofs where object_name=any(${[...objects]}::text[])`;
      await tx`delete from auth_private.verification_applications where account_id=any(${accounts}::uuid[])`;
      for (const table of ['password_recoveries', 'cleanup_jobs', 'nickname_claims', 'account_profiles', 'archive_identity', 'account_capabilities', 'operational_restrictions', 'member_verifications']) await tx.unsafe(`delete from ${table === 'account_profiles' ? 'public' : 'auth_private'}.${table} where account_id=any($1::uuid[])`, [accounts]);
      await tx`delete from auth_private.accounts where account_id=any(${accounts}::uuid[])`;
    });
    await sql.end();
    if (connection) { await connection.call('Browser.close').catch(() => undefined); connection.socket.close(); }
    browser.kill(); await delay(1000);
    const resolved = await realpath(profile), root = await realpath(tmpdir());
    assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith('aichive-proof-browser-'));
    await rm(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
}
run().catch((error: unknown) => {
  const e = error as { name?: string; stack?: string };
  console.error(JSON.stringify({ result: 'FAIL actual proof browser', phase, errorClass: e.name, source: e.stack?.match(/proof-browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true }));
  process.exitCode = 1;
});
