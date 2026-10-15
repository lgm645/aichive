import assert from "node:assert/strict";
import { freshAdminRPC } from "../../auth/admin-form-fixture";
import { createHash } from "node:crypto";
import { qnaFixtures, png } from "./fixture";
import { convertQnaEvidenceVault } from "../../../src/platform/qna/evidence-vault-conversion";

// Generated rows and an actual isolated Storage object model a pre035 image
// whose conversion stopped. Never bypass Storage's permanent path reservation.
// HTTP and Edge need this state to verify that waiting is visibly incomplete.
export async function pendingConversionFixture(f: Awaited<ReturnType<typeof qnaFixtures>>) {
  const { sql, admin, users: [a, b, , m] } = f;
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown>) => {
    const result = await freshAdminRPC(client, name, args); assert.equal(result.error?.code ?? null, null, name); return result.data;
  };
  assert.equal((await sql`select count(*)::int n from qna_private.evidence_conversion_journal where state<>'closed'`)[0].n, 0,
    "Do not run the conversion operator against unrelated pending work");
  const questionId = await rpc(a.client, "create_qna_question", { p_title: `처리 중 검증 ${f.tag}`, p_body: "합성 질문", p_category: "academic" });
  const answerId = await rpc(b.client, "create_qna_answer", { p_question_id: questionId, p_body: "처리 중인 합성 이미지 답변", p_answer_type: "opinion", p_source_description: null, p_experience_period: null, p_evidence_upload_id: null });
  const evidenceId = await rpc(b.client, "begin_qna_evidence", { p_question_id: questionId, p_mime_type: "image/png", p_byte_size: png.length });
  assert.equal((await admin.storage.from("qna-evidence").upload(evidenceId, png, { contentType: "image/png", upsert: false })).error, null);
  const signed = await admin.storage.from("qna-evidence").createSignedUrl(evidenceId, 3600); assert.ok(!signed.error && signed.data?.signedUrl);
  await sql.begin(async tx => {
    await tx`update qna_private.evidence_uploads set state='attached' where upload_id=${evidenceId}`;
    await tx`update qna_private.answers set answer_type='official',source_description='합성 출처',evidence_upload_id=${evidenceId} where answer_id=${answerId}`;
    await tx`insert into qna_private.evidence_object_map(evidence_id,state) values(${evidenceId},'legacy')`;
    await tx`insert into qna_private.evidence_conversion_journal(evidence_id,source_path,state,last_error_code,attempts) values(${evidenceId},${evidenceId},'blocked','retire_failed',1)`;
    await tx`insert into qna_private.retired_evidence_paths(bucket_id,object_name) values('qna-evidence',${evidenceId})`;
  });
  const receipt = await rpc(a.client, "submit_qna_report", { p_target_kind: "answer", p_context_kind: "answer", p_context_id: answerId, p_reason_code: "privacy", p_explanation: "미완료 변환의 합성 신고" });
  const c = (await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
  await rpc(m.client, "moderate_qna_report", { p_case_id: c.case_id, p_expected_version: c.version, p_operation: "review", p_safe_reason: null, p_internal_reason: "미완료 변환 화면 검증" });
  const originalHash = createHash("sha256").update(png).digest("hex");
  const freshSource = async (closed: boolean) => {
    const response = await fetch(signed.data!.signedUrl, { cache: "no-store", headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }, signal: AbortSignal.timeout(10000) });
    const bytes = new Uint8Array(await response.arrayBuffer()), hash = createHash("sha256").update(bytes).digest("hex");
    if (closed) { assert.ok([400, 401, 403, 404, 410].includes(response.status)); assert.notEqual(hash, originalHash); }
    else { assert.equal(response.status, 200); assert.equal(hash, originalHash); }
  };
  const recover = async () => {
    assert.deepEqual((await sql`select evidence_id from qna_private.evidence_conversion_journal where state<>'closed'`).map(r => r.evidence_id), [evidenceId]);
    assert.deepEqual(await convertQnaEvidenceVault(f.env), { converted: 1, blocked: 0, failures: [] });
    await freshSource(true);
  };
  const state = async () => (await sql`select c.status,c.version,c.pending_hide_id,v.state visibility from qna_private.report_cases c
    join qna_private.content_visibility v on v.kind='answer' and v.target_id=c.target_id where c.case_id=${c.case_id}`)[0];
  return { questionId, answerId, evidenceId, caseId: c.case_id as string, freshSource, recover, state };
}
