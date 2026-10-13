import { moderationRPC } from "./moderation-preconditions";
// New 2026-10-12 HTTP policy B. The original strict probe remains unchanged.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { qnaFixtures, png } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
let stage = "startup";
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u, m], target } = f;
  const children: ChildProcess[] = [], receivers: ChildProcess[] = [], unlocks: (() => void)[] = [];
  let permissionRevoked = false, groups = 0;
  const pass = (name: string) => { groups++; console.log("PASS actual HTTP policy B evidence concurrency: " + name); };
  const poll = async <T>(check: () => Promise<T>, ready: (value: T) => boolean, limit = 12000) => {
    const deadline = Date.now() + limit;
    do { const value = await check(); if (ready(value)) return value; await delay(40); } while (Date.now() < deadline);
    assert.fail("Bounded concurrency observation timed out at " + stage);
  };
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown>) => {
    const r = await moderationRPC(client, name, args);
    if (r.error) console.error(JSON.stringify({check:"policy B probe RPC",name,code:r.error.code,detailsSuppressed:true}));
    assert.equal(r.error?.code ?? null, null, name); return r.data;
  };
  const permits = (answer: string) => sql`select permit_id,worker_id,created_at from qna_private.evidence_serving_permits where answer_id=${answer} and finished_at is null`;
  const reviewed = async (answer: string) => {
    const receipt = await rpc(u.client, "submit_qna_report", { p_target_kind: "answer", p_context_kind: "answer", p_context_id: answer, p_reason_code: "privacy", p_explanation: "검증용 합성 신고" });
    const c = (await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
    return rpc(m.client, "moderate_qna_report", { p_case_id: c.case_id, p_expected_version: c.version, p_operation: "review", p_safe_reason: null, p_internal_reason: "합성 동시성 검토" });
  };
  const hide = (c: Record<string, string>) => rpc(m.client, "moderate_qna_report", { p_case_id: c.case_id, p_expected_version: c.version, p_operation: "hide", p_safe_reason: "안전한 운영 사유", p_internal_reason: "동시성 증거" });
  const finalize = (c: Record<string, string>) => rpc(m.client, "finalize_qna_hide", { p_action_id: c.action_id, p_expected_version: c.version });
  const restore = (c: Record<string, string>) => rpc(m.client, "moderate_qna_report", { p_case_id: c.case_id, p_expected_version: c.version, p_operation: "restore", p_safe_reason: "검증 후 복구", p_internal_reason: null });
  const url = (answer: string, origin = target.origin) => `${origin}/qna/evidence/${answer}`;
  async function ownWorker() {
    const origin = "http://localhost:33101";
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", "33101"],
      { env: { ...f.env, APP_ORIGIN: origin, DB_DRIVER: "postgres", DATABASE_URL: target.database }, stdio: "ignore", windowsHide: true });
    children.push(child);
    await poll(async () => { assert.equal(child.exitCode, null); try { return await fetch(url(a.id, origin), { signal: AbortSignal.timeout(500) }); } catch { return null; } }, r => r !== null);
    return { child, origin };
  }
  async function stopWorker(child: ChildProcess) {
    await delay(0); // Deliver an already-exited child event before deciding to signal.
    if (child.exitCode !== null || child.signalCode !== null) return;
    const ended = once(child, "exit"); child.kill(); await ended;
    assert.ok(child.exitCode !== null || child.signalCode !== null, "Owned worker exit is observed before orphan release");
  }
  async function heldStorage() {
    const ready = latch(), unlock = latch(); unlocks.push(unlock.release);
    const job = sql.begin(async tx => { await tx.unsafe("lock table storage.objects in access exclusive mode"); ready.release(); await unlock.promise; });
    await ready.promise; return { release: async () => { unlock.release(); await job; } };
  }
  const socketTo = async (answer: string, origin = target.origin) => {
    const child = spawn("python", ["-u", "tests/qna/integration/bounded-receiver-policy-b.py", url(answer, origin)], { stdio: ["pipe", "pipe", "ignore"], windowsHide: true }); receivers.push(child);
    const lines = createInterface({ input: child.stdout! })[Symbol.asyncIterator]();
    const read = async () => { const line = await lines.next(); assert.equal(line.done, false, "Bounded receiver ended unexpectedly"); return JSON.parse(line.value!); };
    const ready = await read(); assert.equal(ready.ready, true); assert.ok(ready.receiveBuffer <= 8192);
    return { command: async (command: "peek" | "drain") => { child.stdin!.write(command + "\n"); return read(); },
      abort: async () => { const ended = once(child, "exit"); child.stdin!.write("abort\n"); await ended; } };
  };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id,b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    const qid = await createQuestion(a.client, { title: `이미지 동시성 ${f.tag}`, body: "합성 동시성 원본", category: "academic" });
    const image = await createAnswer(b.client, { question_id: qid, body: "대기 중인 합성 이미지", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    stage = "actual Storage fetch paused after durable admission";
    const lock = await heldStorage();
    const read = fetch(url(image), { signal: AbortSignal.timeout(18000), cache: "no-store" });
    await poll(() => permits(image), rows => rows.length === 1);
    await poll(async () => (await sql`select count(*)::int n from pg_locks where relation='storage.objects'::regclass and not granted`)[0].n, n => n > 0);
    const c = await reviewed(image), pending = await hide(c); assert.equal(pending.completion, "waiting");
    assert.equal((await finalize(pending)).completion, "waiting");
    assert.equal((await fetch(url(image), { cache: "no-store" })).status, 404);
    const tomb = await rpc(f.anon, "get_public_qna_answer", { p_answer_id: image }); assert.deepEqual(tomb, { hidden: true, kind: "answer", answer_id: image });
    await lock.release(); const response = await read;
    assert.equal(response.status, 404); assert.notDeepEqual(new Uint8Array(await response.arrayBuffer()), png);
    assert.deepEqual(response.headers.get("cache-control")?.split(",").map(v => v.trim()).sort(), ["max-age=0", "no-store", "private"]);
    assert.equal(response.headers.get("pragma"), "no-cache"); assert.equal(response.headers.get("expires"), "0"); assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    await poll(() => permits(image), rows => rows.length === 0);
    const completed = await finalize(pending); assert.equal(completed.completion, "complete");
    assert.equal((await fetch(url(image), { cache: "no-store" })).status, 404); await restore(completed);
    pass("B/C/D: admitted-only Storage fetch stays waiting; post-fetch revalidation denies any body; closing/hidden fresh requests deny");

    stage = "near-limit valid raster and HTTP backpressure";
    const raster = Buffer.alloc(1250 * 1250 * 3); let seed = 1;
    for (let i = 0; i < raster.length; i++) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; raster[i] = seed & 255; }
    const large = new Uint8Array(await sharp(raster, { raw: { width: 1250, height: 1250, channels: 3 } }).png({ compressionLevel: 0 }).toBuffer());
    assert.ok(large.byteLength > 4 * 1024 * 1024 && large.byteLength <= 5 * 1024 * 1024);
    const big = await createAnswer(b.client, { question_id: qid, body: "흐름 제어 합성 이미지", answer_type: "official", source_description: "합성 출처" }, { bytes: large, mimeType: "image/png" }, evidenceStorage(f.env));
    const paused = await socketTo(big);
    // Explicit SO_RCVBUF before connect bounds the OS window; Socket.pause()
    // alone does not constrain Windows loopback auto-tuning.
    const prefix = await poll(() => paused.command("peek"), value => value.imagePrefixBytes > 0); assert.equal(prefix.hasHTTP200, true);
    await delay(200); const bc = await reviewed(big);
    const beforeHide = await paused.command("peek");
    console.log(JSON.stringify({ check: "bounded receiver before hide", bodyBytes: large.length, peekedBytes: prefix.receivedPrefixBytes, receiveAvailableBytes: beforeHide.receivedAvailableBytes, activePermits: (await permits(big)).length }));
    const bp = await hide(bc);
    assert.ok(["waiting", "complete"].includes(bp.completion));
    // A conservative sender may wait longer, but completion before client drain
    // is explicitly permitted once actual image bytes were observed before hide.
    await poll(() => permits(big), rows => rows.length === 0);
    const bh = bp.completion === "complete" ? bp : await finalize(bp);
    assert.equal(bh.completion, "complete");
    assert.equal((await fetch(url(big), { cache: "no-store" })).status, 404);
    const afterHide = await paused.command("peek"), drained = await paused.command("drain");
    assert.equal(drained.hasHTTP200, true); assert.equal(drained.bodyBytes, large.length);
    assert.equal(drained.sha256, createHash("sha256").update(large).digest("hex"));
    console.log(JSON.stringify({check:"policy B started transfer", imagePrefixBeforeHide:prefix.imagePrefixBytes,
      receiveAvailableBeforeHide:beforeHide.receivedAvailableBytes, receiveAvailableAfterHide:afterHide.receivedAvailableBytes,
      completion:bh.completion, fullBodyBytes:drained.bodyBytes, originalByteMatch:true, freshRequestStatus:404, deviceCacheUsed:false}));
    await restore(bh);
    pass("A: actual image bytes received before hide; complete may precede full receiver drain; old transfer exact bytes, new request denied");

    stage = "HTTP abort and sender closure";
    const aborting = await socketTo(big);
    assert.equal((await poll(() => aborting.command("peek"), value => value.imagePrefixBytes > 0)).hasHTTP200, true);
    const ac = await reviewed(big), ap = await hide(ac); assert.ok(["waiting", "complete"].includes(ap.completion));
    await aborting.abort();
    await poll(() => permits(big), rows => rows.length === 0);
    const ah = ap.completion === "complete" ? ap : await finalize(ap); assert.equal(ah.completion, "complete"); assert.equal((await fetch(url(big))).status, 404);
    pass("aborted receiver has observed socket close before permit completion; hidden content never admits a replacement response");

    stage = "disconnect before any body handoff";
    const abortLock = await heldStorage(), controller = new AbortController();
    const abortedRead = fetch(url(image), { signal: controller.signal, cache: "no-store" });
    const abortedResult = abortedRead.catch(error => error);
    await poll(() => permits(image), rows => rows.length === 1);
    controller.abort(); await abortedResult;
    await poll(() => permits(image), rows => rows.length === 0);
    // The closure predicate itself reads storage.objects. Release the test's
    // artificial global lock after observing abort; do not deadlock that check.
    await abortLock.release();
    const beforeStartCase = await reviewed(image), beforeStartHide = await hide(beforeStartCase);
    assert.equal(beforeStartHide.completion, "complete");
    assert.equal((await fetch(url(image))).status, 404);
    pass("E: abort during private fetch closes the sender and cancels late continuation before permit release");

    stage = "lost finish callback and proven owned-worker stop";
    const crash = await createAnswer(b.client, { question_id: qid, body: "작업자 복구 합성 이미지", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const isolated = await ownWorker();
    await sql.unsafe("revoke execute on function public.finish_qna_evidence_delivery(uuid,uuid) from service_role"); permissionRevoked = true;
    const delivered = await fetch(url(crash, isolated.origin)); assert.equal(delivered.status, 200); assert.deepEqual(new Uint8Array(await delivered.arrayBuffer()), png);
    const orphan = await poll(() => permits(crash), rows => rows.length === 1); await delay(150);
    await sql.unsafe("grant execute on function public.finish_qna_evidence_delivery(uuid,uuid) to service_role"); permissionRevoked = false;
    const cc = await reviewed(crash), cp = await hide(cc); assert.equal(cp.completion, "waiting");
    await sql`update qna_private.evidence_serving_permits set created_at=clock_timestamp()-interval '10 years' where permit_id=${orphan[0].permit_id}`;
    assert.equal((await finalize(cp)).completion, "waiting", "Age is never proof of sender closure");
    await stopWorker(isolated.child);
    await rpc(f.admin, "finish_qna_evidence_delivery", { p_permit_id: orphan[0].permit_id, p_worker_id: orphan[0].worker_id });
    const ch = await finalize(cp); assert.equal(ch.completion, "complete"); assert.equal((await fetch(url(crash))).status, 404);
    pass("failed finish persists indefinitely; no TTL completes hide; owned worker exit is proved before narrowly scoped orphan recovery");
    console.log(`PASS actual HTTP policy B evidence concurrency suite: ${groups} groups`);
  } finally {
    for (const unlock of unlocks) unlock();
    try {
      for (const receiver of receivers) await stopWorker(receiver);
      if (permissionRevoked) await sql.unsafe("grant execute on function public.finish_qna_evidence_delivery(uuid,uuid) to service_role");
      for (const child of children) await stopWorker(child);
    } finally { await f.cleanup(); }
  }
}
run().catch((e: { name?: string; code?: string; stack?: string }) => { console.error(JSON.stringify({ result: "FAIL HTTP policy B evidence concurrency", stage, errorClass: e.name, code: e.code, source: e.stack?.match(/evidence-concurrency-policy-b\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
