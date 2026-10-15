import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, realpath, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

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

// Installed Edge, a generated profile and isolated contexts. No personal tabs,
// cookies or credentials; only bounded public screenshots enter ignored .recon.
export async function disposableEdge(issue: 21 | 23 | 25 | 28 = 21) {
  const executable = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
  if (!executable) throw new Error("Installed Edge required");
  const profile = await mkdtemp(path.join(tmpdir(), "aichive-issue21-browser-"));
  const child = spawn(executable, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: "ignore", windowsHide: true });
  let rpc: Awaited<ReturnType<typeof protocol>> | undefined;
  const close = async () => {
    if (rpc) { await rpc.call("Browser.close").catch(() => undefined); rpc.socket.close(); }
    if (child.exitCode === null) child.kill(); await delay(500);
    const resolved = await realpath(profile), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue21-browser-"));
    await rm(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  try {
    let active = ""; for (let n = 0; n < 100; n++) { try { active = await readFile(path.join(profile, "DevToolsActivePort"), "utf8"); break; } catch { await delay(100); } }
    const [port, endpoint] = active.trim().split(/\r?\n/); assert.match(port, /^\d+$/); assert.match(endpoint, /^\/devtools\/browser\//);
    rpc = await protocol(`ws://127.0.0.1:${port}${endpoint}`); const connection = rpc;
    console.log("Installed disposable Edge: " + (await connection.call("Browser.getVersion")).product);
    const context = async () => {
      const { browserContextId } = await connection.call("Target.createBrowserContext", { disposeOnDetach: true });
      const { targetId } = await connection.call("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await connection.call("Target.attachToTarget", { targetId, flatten: true }); await connection.call("Page.enable", {}, sessionId);
      const evaluate = async (expression: string) => {
        const r = await connection.call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
        if (r.exceptionDetails) throw new Error("Helpfulness DOM action failed"); return r.result.value;
      };
      const wait = async (expression: string) => { for (let n = 0; n < 160; n++) { try { if (await evaluate(expression)) return; } catch {} await delay(100); } throw new Error("Browser assertion timeout"); };
      const loaded = async (before: number) => { for (let n = 0; n < 160; n++) { if ((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before) break; await delay(100); }
        assert.ok((connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0) > before, "Native navigation timed out"); await wait("document.readyState==='complete'"); };
      const navigate = async (url: string) => { const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0; await connection.call("Page.navigate", { url }, sessionId); await loaded(before); };
      const submitSelector = async (selector: string, fields: Record<string, string> = {}, buttonValue?: string) => {
        await wait(`!!document.querySelector(${JSON.stringify(selector)})`); const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0;
        await evaluate(`(() => {const form=document.querySelector(${JSON.stringify(selector)}); for(const [name,value] of Object.entries(${JSON.stringify(fields)})){const input=form.querySelector('[name="'+name+'"]');if(!input)throw Error('Missing fixture field'); if(input.type==='checkbox')input.checked=true;else input.value=value;}
          const value=${JSON.stringify(buttonValue ?? null)};const button=value===null?undefined:[...form.querySelectorAll('button[name=value]')].find(b=>b.value===value);if(value!==null&&!button)throw Error('Missing submitter');form.requestSubmit(button);return true;})()`);
        await loaded(before);
      };
      const submit = (operation: string, fields: Record<string, string> = {}, scope = "", buttonValue?: string) => submitSelector(`${scope} form:has([name=operation][value=${operation}])`, fields, buttonValue);
      const vote = (answer: string, value: string) => submit("set_helpfulness", {}, `#answer-${answer}`, value);
      const click = async (selector: string) => { const href = await evaluate(`document.querySelector(${JSON.stringify(selector)}).href`); await navigate(href); };
      const keyboard = async (selector: string) => {
        await connection.call("Target.activateTarget", { targetId }); await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`);
        assert.equal(await evaluate(`document.activeElement===document.querySelector(${JSON.stringify(selector)})`), true);
        const before = connection.events.get(`${sessionId}:Page.loadEventFired`) ?? 0;
        await connection.call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }, sessionId);
        await connection.call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }, sessionId); await loaded(before);
      };
      const viewport = (width: number) => connection.call("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true }, sessionId);
      const screenshot = async (kind: string, width: number, receipt?: string) => {
        assert.match(kind, /^(member|guest|history|report|moderation|owner)$/); if (receipt) assert.match(receipt,/^[a-z0-9_-]+$/);
        const output = path.resolve(`.recon/issue${issue}-edge-${receipt ?? kind}-${width}.png`); await mkdir(path.dirname(output), { recursive: true });
        const result = await connection.call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, sessionId); await writeFile(output, Buffer.from(result.data, "base64"));
      };
      return { evaluate, wait, navigate, submit, submitSelector, vote, click, keyboard, viewport, screenshot };
    };
    return { context, close };
  } catch (error) { await close(); throw error; }
}
