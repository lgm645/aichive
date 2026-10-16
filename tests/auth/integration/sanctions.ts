import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type postgres from "postgres";
import { sanctionFixture } from "./sanction-fixture";

function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function run() {
  const f = await sanctionFixture(), { sql, owner, peer, manager, moderator, rpc, input } = f;
  let stage = "authority";
  const apply = async (args: Record<string, unknown>, client = manager.client) => client.rpc("manage_account_sanction", args);
  const asUser = <T>(id: string, action: (tx: postgres.TransactionSql) => Promise<T>) => sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`; return action(tx); });
  const blocked = async (fragment: string) => { for (let n = 0; n < 100; n++) { if ((await sql`select exists(select 1 from pg_stat_activity where wait_event_type='Lock' and query like ${"%" + fragment + "%"} and pid<>pg_backend_pid()) value`)[0].value) return; await delay(30); } assert.fail("Expected actual independent PostgreSQL lock waiter"); };
  try {
    const saved = await input("warn");
    for (const client of [f.anon, f.admin, owner.client, peer.client, moderator.client]) assert.ok((await apply(saved, client)).error);
    for (const field of ["p_account_id", "p_actor_account_id", "p_capability"]) assert.ok((await apply({ ...saved, [field]: owner.account_id })).error);
    assert.ok((await apply({ ...saved, p_reference_id: owner.account_id })).error);
    for (const role of ["anon", "authenticated", "service_role"]) for (const table of ["account_sanction_actions", "account_sanction_state", "account_sanction_appeals", "account_sanction_appeal_state", "account_sanction_appeal_events"]) {
      await assert.rejects(sql.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx.unsafe(`select * from auth_private.${table}`); }), (e: any) => e.code === "42501");
    }
    const detail = JSON.stringify(await rpc(manager.client, "get_account_sanction_case", { p_referral_id: f.caseId }));
    for (const text of ["신고자만의 비공개 주장", "모더레이터만의 비공개 근거", "subject_account_id", owner.email, peer.email]) assert.ok(!detail.includes(text));
    console.log("PASS actual sanctions: PostgREST roles/forged authority/raw grants and scoped private DTOs");

    stage = "warnings and concurrent restriction";
    const warning = await apply(saved); assert.equal(warning.error, null); assert.deepEqual((await apply(saved)).data, warning.data);
    assert.equal((await rpc(owner.client, "my_account_sanctions")).restricted, false);
    const retract = await input("retract", warning.data.action_id); assert.equal((await apply(retract)).error, null); assert.ok((await apply(saved)).error);
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${moderator.account_id},'account_sanction_manager')`;
    const first = await input("restrict"), second = await input("restrict", f.caseId, moderator.client);
    const before = (await sql`select count(*)::int n from auth_private.account_sanction_actions where subject_account_id=${owner.account_id}`)[0].n;
    const race = await Promise.all([apply(first), apply(second, moderator.client)]);
    assert.equal(race.filter(r => !r.error).length, 1); assert.equal(race.filter(r => r.error?.code === "40001").length, 1);
    const restriction = race.find(r => !r.error)!.data;
    assert.equal((await sql`select count(*)::int n from auth_private.account_sanction_actions where subject_account_id=${owner.account_id}`)[0].n, before + 1);
    const appeals = await Promise.all([1, 2].map(() => owner.client.rpc("appeal_my_account_sanction", { p_action_id: restriction.action_id, p_explanation: "첫 이의제기" })));
    assert.ok(appeals.every(r => !r.error)); assert.deepEqual(appeals[0].data, appeals[1].data);
    assert.equal((await owner.client.rpc("appeal_my_account_sanction", { p_action_id: restriction.action_id, p_explanation: "변경 재전송" })).error?.code, "40001");
    assert.ok((await peer.client.rpc("appeal_my_account_sanction", { p_action_id: restriction.action_id, p_explanation: "첫 이의제기" })).error);
    console.log("PASS actual sanctions: warning/retraction receipts, competing managers exactly one restriction, concurrent unique first appeal");

    stage = "restricted community matrix";
    const revision = (await sql`select revision_id from qna_private.answers where answer_id=${f.answer}`)[0].revision_id;
    const questionRevision = (await sql`select revision_id from qna_private.questions where question_id=${f.question}`)[0].revision_id;
    const denials: [string, Record<string, unknown>][] = [
      ["create_qna_question", { p_title: "차단", p_body: "차단", p_category: "academic" }],
      ["create_qna_answer", { p_question_id: f.question, p_body: "차단", p_answer_type: "opinion" }],
      ["edit_qna_question", { p_question_id: f.question, p_expected_revision_id: questionRevision, p_title: "차단", p_body: "차단", p_category: "academic" }],
      ["delete_qna_question", { p_question_id: f.question, p_expected_revision_id: questionRevision }],
      ["set_qna_acceptance", { p_question_id: f.question, p_answer_id: f.answer, p_expected_event_id: null }],
      ["set_qna_helpfulness", { p_answer_id: f.answer, p_expected_revision_id: revision, p_value: "helpful", p_expected_event_id: null }],
      ["set_qna_currentness", { p_answer_id: f.answer, p_expected_revision_id: revision, p_value: "valid", p_expected_token: null }],
      ["submit_qna_report", { p_target_kind: "answer", p_context_kind: "answer", p_context_id: f.answer, p_reason_code: "other", p_explanation: "차단 신고" }],
    ];
    for (const [name, args] of denials) assert.equal((await owner.client.rpc(name, args)).error?.code, "42501", name);
    assert.equal(await rpc(owner.client, "my_qna_access"), "restricted"); await rpc(owner.client, "ensure_my_account"); await rpc(owner.client, "set_my_nickname", { p_nickname: "수정" + f.tag });
    await sql`update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=${owner.account_id}`;
    assert.equal((await rpc(owner.client, "appeal_my_account_sanction", { p_action_id: restriction.action_id, p_explanation: "첫 이의제기" })).appeal_id, appeals[0].data.appeal_id);
    const ownerText = JSON.stringify(await rpc(owner.client, "my_account_sanctions")); assert.ok(!ownerText.includes("제재 전용 내부 근거")); assert.ok(!ownerText.includes(manager.account_id));
    console.log("PASS actual sanctions: restricted Q&A/acceptance/D09/D11/report RPC denials, profile and revoked owner appeal retained");

    stage = "appeal processing and concurrent release";
    for (const op of ["review", "close"]) {
      const a = (await rpc(manager.client, "get_account_sanction_queue")).appeals.find((a: any) => a.appeal_id === appeals[0].data.appeal_id), access = await rpc(manager.client, "my_account_sanction_access");
      const args = { p_appeal_id: a.appeal_id, p_expected_version: a.version, p_expected_grant_version: access.grant_version, p_expected_actor_version: access.restriction_version, p_operation: op, p_safe_reason: "재검토 안내", p_internal_reason: "비공개 검토 근거" };
      const results = await Promise.all([1, 2].map(() => manager.client.rpc("review_account_sanction_appeal", args))); assert.ok(results.every(r => !r.error)); assert.deepEqual(results[0].data, results[1].data);
    }
    assert.equal((await rpc(owner.client, "my_account_sanctions")).restricted, true);
    const release1 = await input("release", restriction.action_id), release2 = await input("release", restriction.action_id, moderator.client);
    const releases = await Promise.all([apply(release1), apply(release2, moderator.client)]); assert.equal(releases.filter(r => !r.error).length, 1); assert.equal(releases.filter(r => r.error?.code === "40001").length, 1);
    const next = await apply(await input("restrict")); assert.equal(next.error, null); assert.ok((await apply(release1)).error);
    const nextAppeal = await rpc(owner.client, "appeal_my_account_sanction", { p_action_id: next.data.action_id, p_explanation: "다른 제한 첫 이의제기" }); assert.notEqual(nextAppeal.appeal_id, appeals[0].data.appeal_id);
    assert.equal((await apply(await input("release", next.data.action_id))).error, null);
    console.log("PASS actual sanctions: duplicate review/close receipts, no automatic release, competing releases, stale release ABA and independent new appeal");

    stage = "revocation and ABA";
    const oldGrant = await input("warn"); await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability='account_sanction_manager'`;
    assert.equal((await apply(oldGrant)).error?.code, "42501");
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},'account_sanction_manager')`; assert.equal((await apply(oldGrant)).error?.code, "42501");
    const oldActor = await input("warn"); await sql`update auth_private.operational_restrictions set restricted=true where account_id=${manager.account_id}`; await sql`update auth_private.operational_restrictions set restricted=false where account_id=${manager.account_id}`; assert.equal((await apply(oldActor)).error?.code, "42501");
    const oldTarget = await input("warn"); await sql`insert into auth_private.account_capabilities(account_id,capability) values(${owner.account_id},'unknown_future_capability')`; assert.equal((await apply(oldTarget)).error?.code, "42501");
    await sql`delete from auth_private.account_capabilities where account_id=${owner.account_id}`; assert.equal((await apply(oldTarget)).error?.code, "40001");
    const revokeArgs = await input("warn"), held = latch(), finish = latch();
    const revoker = sql.begin(async tx => { await tx`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability='account_sanction_manager'`; held.release(); await finish.promise; }); await held.promise;
    const pending = apply(revokeArgs); try { await blocked("manage_account_sanction"); } finally { finish.release(); } await revoker; assert.equal((await pending).error?.code, "42501");
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},'account_sanction_manager')`;
    console.log("PASS actual sanctions: existing session revoke/regrant, actor restriction ABA, privileged target ABA, revoke-first real lock wait denies");

    stage = "authorized action before revoke and restricted administrator gates";
    const win = await input("warn"), actionHeld = latch(), finishAction = latch();
    const winning = asUser(manager.id, async tx => {
      const value = await tx`select public.manage_account_sanction(${win.p_reference_id},${win.p_expected_version},${win.p_expected_grant_version},${win.p_expected_actor_version},${win.p_operation},${win.p_safe_reason},${win.p_internal_reason},${win.p_expected_referral_version})`;
      actionHeld.release(); await finishAction.promise; return value;
    }); await actionHeld.promise;
    const losingRevoke = sql`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability='account_sanction_manager'`.execute();
    try { await blocked("delete from auth_private.account_capabilities"); } finally { finishAction.release(); } await winning; await losingRevoke;
    assert.equal((await apply(win)).error?.code, "42501", "Committed action may finish first, but no replay after revoke");
    for (const cap of ["account_sanction_manager", "verification_reviewer", "notice_source_manager", "qna_moderator"]) await sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;
    assert.equal(await rpc(manager.client, "has_verification_reviewer"), true);
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${manager.account_id}`;
    assert.equal(await rpc(manager.client, "has_verification_reviewer"), false);
    assert.equal((await rpc(manager.client, "my_notice_access")).can_manage, false);
    assert.equal((await rpc(manager.client, "get_my_qna_reporting_access")).is_moderator, false);
    assert.equal((await rpc(manager.client, "my_account_sanction_access")).can_manage, false);
    for (const name of ["reviewer_verifications", "get_notice_default_sources", "get_qna_moderation_queue", "get_account_sanction_queue"]) assert.equal((await manager.client.rpc(name)).error?.code, "42501", name);
    assert.equal((await f.admin.rpc("begin_qna_evidence_delivery", { p_answer_id: f.answer, p_revision_id: null, p_auth_user_id: manager.id, p_mode: "moderator", p_worker_id: randomUUID() })).error?.code, "42501");
    assert.equal((await sql`select count(*)::int n from auth_private.account_capabilities where account_id=${manager.account_id}`)[0].n, 4);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${manager.account_id}`;
    console.log("PASS actual sanctions: action-first capability lock holds revoke until commit, replay then denied; all four restricted admin roles and service moderator delivery denied without removing grants");

    stage = "withdrawal race and immutable history";
    const withdrawalArgs = await input("warn"), heldWithdrawal = latch(), finishWithdrawal = latch();
    const withdraw = asUser(owner.id, async tx => { await tx`select public.withdraw_my_account()`; heldWithdrawal.release(); await finishWithdrawal.promise; }); await heldWithdrawal.promise;
    const awaiting = apply(withdrawalArgs); try { await blocked("manage_account_sanction"); } finally { finishWithdrawal.release(); } await withdraw; assert.equal((await awaiting).error?.code, "42501");
    assert.ok((await owner.client.rpc("my_account_sanctions")).error);
    await assert.rejects(sql`update auth_private.account_sanction_actions set safe_reason='변조' where subject_account_id=${owner.account_id}`, (e: any) => e.code === "42501");
    await assert.rejects(sql`delete from auth_private.account_sanction_appeals where subject_account_id=${owner.account_id}`, (e: any) => e.code === "42501");
    await assert.rejects(sql`delete from auth_private.account_sanction_appeal_events where actor_account_id=${manager.account_id}`, (e: any) => e.code === "42501");
    assert.equal((await sql`select count(*)::int n from qna_private.questions where question_id=${f.question}`)[0].n, 1);
    console.log("PASS actual sanctions: withdrawal-first lock race, private withdrawn owner access, immutable actions/appeals/events and retained Q&A");
  } catch (error) { console.error("FAIL actual sanctions stage: " + stage); throw error; }
  finally { await f.cleanup(); }
}
run().catch(error => { console.error(JSON.stringify({ name: error.name, code: error.code, message: String(error.message).replace(/postgres(?:ql)?:\/\/\S+|eyJ\S+|sb_(?:secret|publishable)_\S+/g, "[redacted]") })); process.exitCode = 1; });
