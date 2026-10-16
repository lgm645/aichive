import {freshAdminRPC} from '../../auth/admin-form-fixture';
import { canonicalLocalMigrationVersions } from "../../auth/integration/local-stack";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { load } from "cheerio";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

let stage = "setup";
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, m1, m2] } = f;
  const baseline = process.argv.includes("--baseline039");
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown>) => {
    const r = await freshAdminRPC(client,name,args); assert.equal(r.error, null); return r.data;
  };
  const detail = (c: any, client = m1.client) => rpc(client, "get_qna_moderation_case", { p_case_id: c.case_id });
  const args = async (c: any, op: string, client = m1.client) => {
    const d = await detail(c, client);
    const p: Record<string, unknown> = { p_case_id: c.case_id, p_expected_version: c.version, p_operation: op, p_safe_reason: "안전한 합성 조치 사유", p_internal_reason: "합성 회귀 검증" };
    if (!baseline && ["hide", "restore"].includes(op)) Object.assign(p, { p_expected_visibility_version: d.target_visibility_version, p_hide_action_id: op === "restore" ? d.restore_action_id : null });
    return p;
  };
  const act = async (c: any, op: string, client = m1.client) => rpc(client, "moderate_qna_report", await args(c, op, client));
  const jar = new Map<string, string>();
  const request = async (path: string, body?: URLSearchParams) => {
    const r = await fetch(new URL(path, f.target.origin), { method: body ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(20000),
      headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body ? { Origin: f.target.origin } : {}) }, body });
    for (const raw of r.headers.getSetCookie()) { const first = raw.split(";")[0], n = first.indexOf("="); jar.set(first.slice(0, n), first.slice(n + 1)); }
    return r;
  };
  const formFrom = async (c: any) => {
    const $ = load(await (await request(`/qna/moderation/${c.case_id}`)).text());
    const form = $("form").filter((_, el) => $(el).find("[name=operation]").val() === "restore").first();
    if (!form.length) return null;
    const payload = new URLSearchParams();
    form.find("input").each((_, el) => { const input = $(el); payload.set(input.attr("name")!, String(input.val())); });
    payload.set("safe_reason", "오래된 실제 복구 폼"); payload.set("internal_reason", "합성 HTTP 재현"); return payload;
  };
  const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
  const images = async (paths: string[], status: number) => {
    for (const path of paths) {
      const response = await fetch(new URL(path, f.target.origin), { cache: "no-store" }), bytes = new Uint8Array(await response.arrayBuffer());
      assert.equal(response.status, status, `Fresh guest image must remain ${status}`);
      if (status === 404) { assert.notEqual(digest(bytes), digest(png)); assert.notEqual(digest(bytes), digest(jpeg)); }
    }
  };
  try {
    const ledger = await sql`select version from supabase_migrations.schema_migrations order by version`;
    if (baseline) assert.equal(ledger.length, 39); else assert.deepEqual(ledger.map(r=>r.version), canonicalLocalMigrationVersions());
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id,b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m1.account_id},'qna_moderator'),(${m2.account_id},'qna_moderator')`;
    const qid = await rpc(a.client, "create_qna_question", { p_title: "다중 사건 원본", p_body: "새 숨김 이후 공개 금지", p_category: "academic" });
    const aid = await createAnswer(a.client, { question_id: qid, body: "과거 PNG 근거", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const original = (await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    await editAnswer(a.client, { question_id: qid, answer_id: aid, expected_revision_id: original, body: "현재 JPEG 근거", answer_type: "official", source_description: "합성 수정 출처" }, { bytes: jpeg, mimeType: "image/jpeg" }, evidenceStorage(f.env));
    const current = (await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    const sibling = await createAnswer(b.client, { question_id: qid, body: "독립 하위 답변", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const revisionsBefore = await sql`select * from qna_private.answer_revisions where answer_id=${aid} order by revision_number`;
    assert.equal((await request("/auth/actions", new URLSearchParams({ operation: "login", email: m1.email, password: f.password, next: "/qna" }))).status, 303);
    const paths = [`/qna/evidence/${aid}`, `/qna/evidence/${aid}?revision=${original}`, `/qna/evidence/${aid}?revision=${current}`];

    for (const kind of ["question", "answer"]) {
      stage = `${kind}: original cross-case stale restore`;
      const target = kind === "question" ? qid : aid;
      const cases = [];
      for (const reporter of [a, b]) {
        const receipt = await rpc(reporter.client, "submit_qna_report", { p_target_kind: kind, p_context_kind: kind, p_context_id: target, p_reason_code: "privacy", p_explanation: "합성 두 사건 검증" });
        cases.push((await sql`select * from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0]);
      }
      let first = await act(cases[0], "review"), second = await act(cases[1], "review", m2.client);
      first = await act(first, "hide");
      const hiddenA = { ...first }, realHiddenForm = await formFrom(first); assert.ok(realHiddenForm);
      first = await act(first, "restore");
      const visibleA = await detail(first), historicalVisibleForm = await formFrom(first);
      if (!baseline) assert.equal(historicalVisibleForm, null, "No restore form may claim an obsolete hide is current");
      // Exact pre-040 native form reproduction. New UI suppresses it; submit
      // the same legacy fields as an already-open pre-upgrade page would.
      const stale = historicalVisibleForm ?? new URLSearchParams({ operation: "restore", case_id: first.case_id, expected_version: first.version, safe_reason: "오래된 실제 복구 폼", internal_reason: "합성 HTTP 재현" });
      second = await act(second, "hide", m2.client);
      const hiddenPaths = kind === "question" ? [...paths, `/qna/evidence/${sibling}`] : paths;
      await images(hiddenPaths, 404);
      const before = (await sql`select * from qna_private.content_visibility where kind=${kind} and target_id=${target}`)[0];
      const response = await request("/qna/moderation/actions", stale);
      const after = (await sql`select * from qna_private.content_visibility where kind=${kind} and target_id=${target}`)[0];
      const media = await fetch(`${f.target.origin}/qna/evidence/${aid}`, { cache: "no-store" });
      const bytes = new Uint8Array(await media.arrayBuffer());
      console.log(JSON.stringify({ probe: "cross-case native HTTP regression", baseline, kind, before: before.state, after: after.state,
        message: new URL(response.headers.get("location")!).searchParams.get("message"), imageStatus: media.status, originalBytes: digest(bytes) === digest(jpeg) }));
      assert.equal(media.status, 404, "F1 FAIL: stale case restored a newer hide and returned fresh image bytes");
      assert.deepEqual(after, before);
      assert.equal(new URL(response.headers.get("location")!).searchParams.get("message"), "invalid_input");
      await images(hiddenPaths, 404);
      const publicRead = kind === "question"
        ? await rpc(f.anon, "get_public_qna", { p_question_id: qid, p_answer_page: 1, p_limit: 20, p_sort: "newest" })
        : await rpc(f.anon, "get_public_qna_answer", { p_answer_id: aid });
      assert.equal(publicRead.hidden, true);
      for (const path of [`/qna/${qid}`, `/qna/${qid}/answers/${aid}/history`, ...[original,current].map(id => `/qna/${qid}/answers/${aid}/revisions/${id}`)]) {
        const html = await (await fetch(new URL(path, f.target.origin), { cache: "no-store" })).text();
        assert.ok(!html.includes("현재 JPEG 근거") && !html.includes("과거 PNG 근거"), "Stale restore must not expose current/historical bodies through HTTP");
        if (kind === "question") assert.ok(!html.includes("새 숨김 이후 공개 금지"));
      }
      // Current A case version is valid: only global visibility/action binding
      // distinguishes this from the already-covered same-case version conflict.
      const staleArgs = { p_case_id: first.case_id, p_expected_version: first.version, p_operation: "restore", p_safe_reason: "과거 사건 재복구", p_internal_reason: null,
        p_expected_visibility_version: visibleA.target_visibility_version, p_hide_action_id: hiddenA.action_id };
      assert.equal((await freshAdminRPC(m1.client,"moderate_qna_report",staleArgs)).error?.code, "40001");
      assert.equal((await freshAdminRPC(m1.client,"moderate_qna_report",{ ...staleArgs, p_expected_visibility_version: before.version, p_hide_action_id: second.action_id })).error?.code, "40001", "Forged fresh B action/version cannot authorize A");
      const oldNative = await request("/qna/moderation/actions", realHiddenForm);
      assert.equal(new URL(oldNative.headers.get("location")!).searchParams.get("message"), "conflict");
      assert.equal((await freshAdminRPC(m1.client,"finalize_qna_hide",{ p_action_id: hiddenA.action_id, p_expected_version: hiddenA.version })).error?.code, "40001");
      await images(hiddenPaths, 404);
      if (kind === "answer") await images([`/qna/evidence/${sibling}`], 200);
      const restore = await args(second, "restore", m2.client);
      const restored = await rpc(m2.client, "moderate_qna_report", restore);
      assert.deepEqual(await rpc(m2.client, "moderate_qna_report", restore), restored, "Exact same-moderator retry is a receipt, not another action");
      assert.equal((await sql`select restores_action_id from qna_private.moderation_actions where action_id=${restored.action_id}`)[0].restores_action_id, second.action_id);
      second = await act(restored, "hide", m2.client);
      assert.equal((await freshAdminRPC(m2.client,"moderate_qna_report",restore)).error?.code, "40001", "Restore replay cannot undo hide-visible-hide ABA");
      const latest = await args(second, "restore", m2.client);
      assert.equal((await freshAdminRPC(m2.client,"moderate_qna_report",{ ...latest, p_hide_action_id: randomUUID() })).error?.code, "40001");
      await images(hiddenPaths, 404);
      await act(second, "restore", m2.client);
      await images(paths, 200);
      console.log(`PASS actual cross-case ${kind}: legacy/native stale forms, global ownership/version, history/child media, replay/ABA and restore audit`);
    }
    assert.deepEqual(await sql`select * from qna_private.answer_revisions where answer_id=${aid} order by revision_number`, revisionsBefore);
  } finally {
    for (let i = 0; i < 80; i++) { if (!(await sql`select 1 from qna_private.evidence_serving_permits p join qna_private.answers a using(answer_id) where a.author_account_id=any(${[a.account_id,b.account_id]}::uuid[]) and p.finished_at is null`).length) break; await new Promise(r => setTimeout(r, 25)); }
    await f.cleanup();
  }
}
run().catch(error => { console.error(`FAIL cross-case restore at ${stage}: ${error?.code ?? error?.name}; ${error?.message?.startsWith("F1 FAIL") ? error.message : "sensitive diagnostics suppressed"}`); process.exitCode = 1; });
