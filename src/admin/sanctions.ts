import { appealReceipt, sanctionAction, sanctionId, sanctionPage, sanctionRPC, sanctionText, sanctionValue as v, type SanctionClient } from "../auth/sanctions";

export async function sanctionAccess(client: SanctionClient) {
  const r = v.row(await sanctionRPC(client, "my_account_sanction_access"));
  return { can_manage: v.boolean(r.can_manage), grant_version: v.id(r.grant_version), restriction_version: v.id(r.restriction_version) };
}
export function managerAction(value: unknown) { const r = v.row(value); return { ...sanctionAction(r), internal_reason: v.nullable(r.internal_reason) }; }
export async function sanctionDetail(client: SanctionClient, id: unknown, kind: "case" | "action", page?: unknown) {
  const r = v.row(await sanctionRPC(client, kind === "case" ? "get_account_sanction_case" : "get_account_sanction_action", { [kind === "case" ? "p_referral_id" : "p_action_id"]: sanctionId(id), p_page: sanctionPage(page) }));
  const c = r.context === null ? null : v.row(r.context);
  return { referral_id: v.id(r.referral_id), referral_version: v.id(r.referral_version), version: sanctionId(r.version), restricted: v.boolean(r.restricted),
    active_action_id: v.id(r.active_action_id), eligible: v.boolean(r.eligible), can_apply: v.boolean(r.can_apply),
    context: c ? { kind: v.choice(c.kind, ["question", "answer"] as const), id: sanctionId(c.id), question_id: sanctionId(c.question_id), nickname: v.text(c.nickname, 100) } : null,
    current_action: r.current_action === null ? null : managerAction(r.current_action), selected_action: r.action === undefined ? null : managerAction(r.action),
    actions: v.array(r.actions, managerAction), page: sanctionPage(r.page), has_more: v.boolean(r.has_more) };
}
export async function sanctionQueue(client: SanctionClient, page?: unknown) {
  const r = v.row(await sanctionRPC(client, "get_account_sanction_queue", { p_page: sanctionPage(page) }));
  return { page: sanctionPage(r.page), referrals: v.array(r.referrals, x => ({ referral_id: sanctionId(v.row(x).referral_id) })),
    appeals: v.array(r.appeals, x => { const a = v.row(x); return { ...appealReceipt(a), action_id: sanctionId(a.action_id), explanation: v.text(a.explanation), version: sanctionId(a.version), same_reviewer: v.boolean(a.same_reviewer ?? false), referral_id: v.id(a.referral_id) }; }) };
}
export async function manageSanction(client: SanctionClient, form: URLSearchParams) {
  const operation = v.choice(form.get("operation"), ["warn", "restrict", "retract", "release"] as const);
  const r = v.row(await sanctionRPC(client, "manage_account_sanction", { p_reference_id: sanctionId(form.get("reference_id")), p_expected_version: sanctionId(form.get("expected_version")),
    p_expected_grant_version: sanctionId(form.get("expected_grant_version")), p_expected_actor_version: sanctionId(form.get("expected_actor_version")),
    p_operation: operation, p_safe_reason: sanctionText(form.get("safe_reason"), 500), p_internal_reason: sanctionText(form.get("internal_reason"), 2000),
    p_expected_referral_version: operation === "warn" || operation === "restrict" ? sanctionId(form.get("expected_referral_version")) : null }));
  return { action_id: sanctionId(r.action_id), version: sanctionId(r.version) };
}
export async function reviewSanctionAppeal(client: SanctionClient, form: URLSearchParams) {
  return appealReceipt(await sanctionRPC(client, "review_account_sanction_appeal", { p_appeal_id: sanctionId(form.get("appeal_id")), p_expected_version: sanctionId(form.get("expected_version")),
    p_expected_grant_version: sanctionId(form.get("expected_grant_version")), p_expected_actor_version: sanctionId(form.get("expected_actor_version")),
    p_operation: v.choice(form.get("operation"), ["review", "close"] as const), p_safe_reason: sanctionText(form.get("safe_reason"), 500), p_internal_reason: sanctionText(form.get("internal_reason"), 2000) }));
}
