import {freshAdminRPC} from '../../auth/admin-form-fixture';
import assert from "node:assert/strict";
import { qnaFixtures, png } from "./fixture";
import { createAnswer } from "../../../src/qna/write";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

function latch() { let release!: () => void; const promise = new Promise<void>(r => { release = r; }); return { promise, release }; }
let stage = "setup";
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, m1, m2] } = f;
  const releases: (() => void)[] = [];
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown>) => { const r = await freshAdminRPC(client,name,args); assert.equal(r.error, null); return r.data; };
  const prepare = async (c: any, op: string) => {
    const d = await rpc(m1.client, "get_qna_moderation_case", { p_case_id: c.case_id });
    return { p_case_id: c.case_id, p_expected_version: c.version, p_operation: op, p_safe_reason: "동시성 합성 안전 사유", p_internal_reason: null,
      p_expected_visibility_version: d.target_visibility_version, p_hide_action_id: op === "restore" ? d.restore_action_id : null };
  };
  const heldTarget = async (qid: string) => {
    const ready = latch(), release = latch(); releases.push(release.release);
    const job = sql.begin(async tx => { await tx`select question_id from qna_private.questions where question_id=${qid} for update`; ready.release(); await release.promise; });
    await Promise.race([ready.promise, job]); return async () => { release.release(); await job; };
  };
  const twoBlocked = async () => {
    for (let n = 0; n < 100; n++) {
      if ((await sql`select count(*)::int n from pg_stat_activity where wait_event_type='Lock' and query like '%moderate_qna_report%' and pid<>pg_backend_pid()`)[0].n >= 2) return;
      await new Promise(r => setTimeout(r, 25));
    }
    assert.fail("Two independent moderator connections must actually contend");
  };
  const hiddenImage = async (aid: string) => { const r = await fetch(`${f.target.origin}/qna/evidence/${aid}`, { cache: "no-store" }); assert.equal(r.status, 404); const bytes = new Uint8Array(await r.arrayBuffer()); assert.notDeepEqual(bytes, png); };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${a.account_id}`;
    await sql`insert into auth_private.account_capabilities values(${m1.account_id},'qna_moderator'),(${m2.account_id},'qna_moderator')`;
    const qid = await rpc(a.client, "create_qna_question", { p_title: "동시 조치", p_body: "최신 숨김 보존", p_category: "academic" });
    const aid = await createAnswer(a.client, { question_id: qid, body: "동시성 원본 이미지", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const cases = [];
    for (const u of [a, b]) {
      const receipt = await rpc(u.client, "submit_qna_report", { p_target_kind: "question", p_context_kind: "question", p_context_id: qid, p_reason_code: "privacy", p_explanation: "독립 사건" });
      const c = (await sql`select * from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
      cases.push(await rpc(m1.client, "moderate_qna_report", { p_case_id: c.case_id, p_expected_version: c.version, p_operation: "review", p_safe_reason: null, p_internal_reason: null }));
    }
    stage = "two moderators hide through different cases";
    const hide = await Promise.all(cases.map(c => prepare(c, "hide")));
    assert.equal(hide[0].p_expected_visibility_version, hide[1].p_expected_visibility_version);
    const releaseHide = await heldTarget(qid);
    const hiding = [m1, m2].map((m, i) => Promise.resolve(freshAdminRPC(m.client,"moderate_qna_report",hide[i])));
    try { await twoBlocked(); } finally { await releaseHide(); }
    const results = await Promise.all(hiding), winner = results.findIndex(r => !r.error), loser = 1 - winner;
    assert.ok(winner >= 0); assert.equal(results[loser].error?.code, "40001");
    let c = results[winner].data; assert.equal(c.completion, "complete"); await hiddenImage(aid);
    assert.equal((await sql`select count(*)::int n from qna_private.moderation_actions where target_id=${qid}`)[0].n, 1);
    console.log("PASS actual040: two cases/two moderator PostgreSQL hide contention yields one action and one40001; fresh guest image404");

    stage = "two moderators restore the same current hide";
    const restore = await prepare(c, "restore"), releaseRestore = await heldTarget(qid);
    const restoring = [m1, m2].map(m => Promise.resolve(freshAdminRPC(m.client,"moderate_qna_report",restore)));
    try { await twoBlocked(); } finally { await releaseRestore(); }
    const restored = await Promise.all(restoring), restorer = restored.findIndex(r => !r.error);
    assert.ok(restorer >= 0); assert.equal(restored[1 - restorer].error?.code, "40001"); c = restored[restorer].data;
    assert.deepEqual(await rpc([m1,m2][restorer].client, "moderate_qna_report", restore), c);
    assert.equal((await sql`select count(*)::int n from qna_private.moderation_actions where target_id=${qid}`)[0].n, 2);
    assert.equal((await sql`select restores_action_id from qna_private.moderation_actions where action_id=${c.action_id}`)[0].restores_action_id, restore.p_hide_action_id);
    // The losing case version has never changed, and the target is visible
    // again. Its old visible observation still cannot survive global ABA.
    assert.equal((await freshAdminRPC([m1,m2][loser].client,"moderate_qna_report",hide[loser])).error?.code, "40001");
    console.log("PASS actual040: two-moderator restore contention, same-actor receipt retry, case-stable global visible-hidden-visible ABA and explicit audit identity");

    stage = "case ABA and capability revocation";
    const hideAgain = await prepare(c, "hide"); c = await rpc(m1.client, "moderate_qna_report", hideAgain);
    assert.equal((await freshAdminRPC([m1,m2][restorer].client,"moderate_qna_report",restore)).error?.code, "40001");
    const currentRestore = await prepare(c, "restore");
    await sql`delete from auth_private.account_capabilities where account_id=${m1.account_id} and capability='qna_moderator'`;
    assert.equal((await freshAdminRPC(m1.client,"moderate_qna_report",currentRestore)).error?.code, "42501"); await hiddenImage(aid);
    await rpc(m2.client, "moderate_qna_report", currentRestore);
    console.log("PASS actual040: action_taken-hidden/restored case ABA rejects old tokens; revoked moderator cannot expose latest hidden image");
  } finally { for (const release of releases) release(); await f.cleanup(); }
}
run().catch(e => { console.error(`FAIL actual040 race at ${stage}: ${e?.code ?? e?.name}; sensitive diagnostics suppressed`); process.exitCode = 1; });
