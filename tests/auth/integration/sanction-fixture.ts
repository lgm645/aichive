import assert from "node:assert/strict";
import { qnaFixtures } from "../../qna/integration/fixture";
import { freshAdminArgs } from "../admin-form-fixture";

export async function sanctionFixture() {
  const f = await qnaFixtures(), { sql, users: [owner, peer, manager, moderator] } = f;
  const rpc = async (client: typeof owner.client, name: string, args?: Record<string, unknown>) => { const r = await client.rpc(name, args); assert.equal(r.error, null, `RPC ${name}`); return r.data; };
  const cleanup = async () => {
    const ids = f.users.map(u => u.account_id);
    await sql.begin(async tx => {
      assert.equal((await tx`select action_id from auth_private.account_sanction_actions where subject_account_id=any(${ids}::uuid[]) and actor_account_id is not null and not actor_account_id=any(${ids}::uuid[])`).length, 0, "Preserve foreign audit actors");
      assert.equal((await tx`select action_id from auth_private.account_sanction_actions where actor_account_id=any(${ids}::uuid[]) and not subject_account_id=any(${ids}::uuid[])`).length, 0, "Preserve foreign subjects");
      assert.equal((await tx`select e.event_id from auth_private.account_sanction_appeal_events e join auth_private.account_sanction_appeals a using(appeal_id) where a.subject_account_id=any(${ids}::uuid[]) and not e.actor_account_id=any(${ids}::uuid[])`).length, 0, "Preserve foreign appeal reviewers");
      for (const table of ["account_sanction_appeal_events", "account_sanction_appeals", "account_sanction_actions"]) await tx.unsafe(`alter table auth_private.${table} disable trigger ${table}_immutable`);
      await tx`delete from auth_private.account_sanction_appeal_events where appeal_id in (select appeal_id from auth_private.account_sanction_appeals where subject_account_id=any(${ids}::uuid[]))`;
      await tx`delete from auth_private.account_sanction_appeal_state where appeal_id in (select appeal_id from auth_private.account_sanction_appeals where subject_account_id=any(${ids}::uuid[]))`;
      await tx`delete from auth_private.account_sanction_appeals where subject_account_id=any(${ids}::uuid[])`;
      await tx`delete from auth_private.account_sanction_state where account_id=any(${ids}::uuid[])`;
      await tx`delete from auth_private.account_sanction_actions where subject_account_id=any(${ids}::uuid[])`;
      for (const table of ["account_sanction_appeal_events", "account_sanction_appeals", "account_sanction_actions"]) await tx.unsafe(`alter table auth_private.${table} enable trigger ${table}_immutable`);
    });
    await f.cleanup();
  };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[owner.account_id, peer.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},'account_sanction_manager'),(${moderator.account_id},'qna_moderator')`;
    const question = await rpc(owner.client, "create_qna_question", { p_title: "격리 제재 검증", p_body: "공개 질문 원본", p_category: "academic" });
    const answer = await rpc(peer.client, "create_qna_answer", { p_question_id: question, p_body: "공개 답변 원본", p_answer_type: "opinion" });
    const receipt = await rpc(peer.client, "submit_qna_report", { p_target_kind: "user", p_context_kind: "question", p_context_id: question, p_reason_code: "other", p_explanation: "신고자만의 비공개 주장" });
    const c = (await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
    await rpc(moderator.client, "moderate_qna_report", { ...await freshAdminArgs(moderator.client, "moderate_qna_report"), p_case_id: c.case_id, p_expected_version: c.version, p_operation: "escalate", p_safe_reason: null, p_expected_visibility_version: null, p_hide_action_id: null, p_internal_reason: "모더레이터만의 비공개 근거" });
    const input = async (op: string, reference = c.case_id, client = manager.client) => {
      const d = await rpc(client, "get_account_sanction_case", { p_referral_id: c.case_id }), a = await rpc(client, "my_account_sanction_access");
      return { p_reference_id: reference, p_expected_version: d.version, p_expected_grant_version: a.grant_version, p_expected_actor_version: a.restriction_version, p_operation: op,
        p_safe_reason: "회원용 안전 사유 <script>window.sanctionXss=1</script>", p_internal_reason: "제재 전용 내부 근거", p_expected_referral_version: ["warn", "restrict"].includes(op) ? d.referral_version : null };
    };
    return { ...f, owner, peer, manager, moderator, question, answer, caseId: c.case_id, rpc, input, cleanup };
  } catch (error) { await cleanup(); throw error; }
}
