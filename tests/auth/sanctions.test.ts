import { freshAdminSQL } from "./admin-form-fixture";
import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "./database-fixture";

const manager = "44444444-4444-4444-8444-444444444444";
const moderator = "55555555-5555-4555-8555-555555555555";
type Action = { action_id: string; operation: string; version: string };
type Detail = { referral_id: string; referral_version: string; version: string; restricted: boolean; active_action_id: string | null; eligible: boolean; can_apply: boolean; actions: Record<string, unknown>[] };
async function fixture() {
  const f = await databaseFixture();
  await f.db.query("insert into auth.users values($1,now()),($2,now())", [manager, moderator]);
  const query = async <T>(who: string | null, sql: string, values: unknown[] = []) =>
    (await f.asUser(who, tx => tx.query<{ value: T }>(sql, values))).rows[0].value;
  for (const id of [userA, userB, manager, moderator]) await query(id, "select public.ensure_my_account() value");
  const account = async (id: string) => (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [id])).rows[0].account_id;
  const owner = await account(userA), admin = await account(manager), mod = await account(moderator);
  await query(userA, "select public.set_my_nickname('제재검증작성자') value");
  await f.db.query("update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=$1", [owner]);
  await f.db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,'account_sanction_manager'),($2,'qna_moderator')", [admin, mod]);
  const qid = await query<string>(userA, "select public.create_qna_question('검토할 공개 맥락','공개 질문 본문','academic') value");
  await query(userB, "select public.submit_qna_report('user','question',$1,'other','신고자만의비공개주장') value", [qid]);
  const c = (await f.db.query<{ case_id: string; version: string }>("select case_id,version from qna_private.report_cases")).rows[0];
  await query(moderator, freshAdminSQL("select public.moderate_qna_report($1,$2,'escalate',null,'기존모더레이터비공개메모') value"), [c.case_id, c.version]);
  const detail = () => query<Detail>(manager, "select public.get_account_sanction_case($1) value", [c.case_id]);
  const access = () => query<{ can_manage: boolean; grant_version: string; restriction_version: string }>(manager, "select public.my_account_sanction_access() value");
  const invoke = (args: unknown[], who: string | null = manager) => query<Action>(who, "select public.manage_account_sanction($1,$2,$3,$4,$5,$6,$7,$8) value", args);
  const args = async (op: string, reference?: string) => {
    const d = await detail(), a = await access();
    return [reference ?? c.case_id, d.version, a.grant_version, a.restriction_version, op, "회원에게 보이는 안전한 사유", "제재담당자만의내부사유", ["warn", "restrict"].includes(op) ? d.referral_version : null];
  };
  const own = () => query<{ restricted: boolean; current_action: Record<string, unknown> | null; actions: Record<string, unknown>[] }>(userA, "select public.my_account_sanctions() value");
  const appeal = (id: string, text = "본인 이의제기 설명", who: string | null = userA) =>
    query<{ appeal_id: string; status: string }>(who, "select public.appeal_my_account_sanction($1,$2) value", [id, text]);
  return { ...f, query, account, owner, admin, mod, qid, caseId: c.case_id, detail, access, args, invoke, own, appeal };
}

test("Warnings, compensated retraction, manual restriction/release and per-action appeals preserve independent axes", async () => {
  const f = await fixture();
  try {
    const originalVerification = (await f.db.query<{ state: string }>("select * from auth_private.member_verifications where account_id=$1", [f.owner])).rows;
    const originalQna = (await f.db.query("select * from qna_private.questions where question_id=$1", [f.qid])).rows;
    const initial = await f.args("warn"), warning = await f.invoke(initial);
    assert.deepEqual(await f.invoke(initial), warning);
    assert.equal((await f.own()).restricted, false);
    assert.equal(await f.query(userA, "select public.my_qna_access() value"), "eligible");
    await f.invoke(await f.args("retract", warning.action_id));
    assert.equal((await f.own()).actions.find(a => a.action_id === warning.action_id)?.reversed, true);
    await assert.rejects(f.invoke(initial), /Sanction conflict/);
    const restrictArgs = await f.args("restrict"), restriction = await f.invoke(restrictArgs);
    assert.deepEqual(await f.invoke(restrictArgs), restriction);
    assert.equal((await f.own()).restricted, true);
    assert.equal((await f.own()).current_action?.action_id, restriction.action_id);
    assert.equal(await f.query(userA, "select public.my_qna_access() value"), "restricted");
    await assert.rejects(f.query(userA, "select public.create_qna_question('불가 질문','불가 내용','academic') value"), /Writing restricted/);
    const firstAppeal = await f.appeal(restriction.action_id);
    assert.deepEqual(await f.appeal(restriction.action_id), firstAppeal);
    await assert.rejects(f.appeal(restriction.action_id, "변경 재전송"), /Appeal conflict/);
    await assert.rejects(f.appeal(restriction.action_id, "남의 조치", userB), /Own restriction unavailable/);
    await assert.rejects(f.appeal(warning.action_id), /Own restriction unavailable/);
    await f.db.query("update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=$1", [f.owner]);
    assert.deepEqual(await f.appeal(restriction.action_id), firstAppeal, "Revoked member keeps remedy");
    const access = await f.access();
    const review = async (op: string) => {
      const version = (await f.db.query<{ version: string }>("select version from auth_private.account_sanction_appeal_state where appeal_id=$1", [firstAppeal.appeal_id])).rows[0].version;
      const input = [firstAppeal.appeal_id, version, access.grant_version, access.restriction_version, op, "안전한 검토 결과", "비공개검토내용"];
      const sql = "select public.review_account_sanction_appeal($1,$2,$3,$4,$5,$6,$7) value";
      const result = await f.query(manager, sql, input); assert.deepEqual(await f.query(manager, sql, input), result);
    };
    await review("review"); await review("close");
    assert.equal((await f.own()).restricted, true, "Appeal closure cannot release a restriction");
    assert.equal((await f.appeal(restriction.action_id)).appeal_id, firstAppeal.appeal_id, "Closed receipt remains idempotent");
    const releaseArgs = await f.args("release", restriction.action_id), released = await f.invoke(releaseArgs);
    assert.deepEqual(await f.invoke(releaseArgs), released);
    assert.equal((await f.own()).restricted, false);
    const nextRestriction = await f.invoke(await f.args("restrict"));
    const nextAppeal = await f.appeal(nextRestriction.action_id);
    assert.notEqual(nextAppeal.appeal_id, firstAppeal.appeal_id);
    await assert.rejects(f.invoke(releaseArgs), /Sanction conflict/);
    await assert.rejects(f.invoke(await f.args("release", restriction.action_id)), /Sanction conflict/);
    assert.equal((await f.own()).current_action?.action_id, nextRestriction.action_id);
    assert.deepEqual((await f.db.query("select * from qna_private.questions where question_id=$1", [f.qid])).rows, originalQna);
    assert.equal(originalVerification[0].state, "verified");
    assert.equal((await f.db.query<{ state: string }>("select state from auth_private.member_verifications where account_id=$1", [f.owner])).rows[0].state, "revoked", "Sanctions never restore/change verification");
    const privateOwner = JSON.stringify(await f.own());
    for (const text of ["제재담당자만의내부사유", "비공개검토내용", "신고자만의비공개주장", "기존모더레이터비공개메모", f.admin, f.owner]) assert.ok(!privateOwner.includes(text));
  } finally { await f.db.close(); }
});

test("Only explicit current authority and trusted ordinary referral targets; stale grant/referral and all privileged targets deny", async () => {
  const f = await fixture();
  try {
    const saved = await f.args("restrict");
    for (const who of [null, unconfirmed, userA, userB, moderator]) await assert.rejects(f.invoke(saved, who), /permission denied|action denied/);
    await assert.rejects(f.invoke([f.owner, ...saved.slice(1)]), /action denied/);
    for (const capability of ["verification_reviewer", "notice_source_manager", "qna_moderator", "account_sanction_manager", "admin", "unknown_future_capability"]) {
      await f.db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,$2)", [f.owner, capability]);
      assert.equal((await f.detail()).eligible, false);
      await assert.rejects(f.invoke(saved), /action denied/);
      await f.db.query("delete from auth_private.account_capabilities where account_id=$1", [f.owner]);
    }
    await f.db.query("delete from auth_private.account_capabilities where account_id=$1", [f.admin]);
    await assert.rejects(f.invoke(saved), /action denied/);
    await f.db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,'account_sanction_manager')", [f.admin]);
    await assert.rejects(f.invoke(saved), /action denied/);
    const current = await f.args("warn");
    await f.query(userB, "select public.submit_qna_report('user','question',$1,'other','새 보충 주장') value", [f.qid]);
    await assert.rejects(f.invoke(current), /Sanction conflict/);
    const updated = await f.args("restrict");
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [f.admin]);
    await assert.rejects(f.invoke(updated), /action denied/);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [f.admin]);
    await f.query(userA, "select public.withdraw_my_account() value");
    await assert.rejects(f.invoke(updated), /action denied/);
    await assert.rejects(f.own(), /Active sanction owner required/);
    assert.equal((await f.db.query("select * from auth_private.account_sanction_actions")).rows.length, 0);
  } finally { await f.db.close(); }
});

test("Private DTOs, immutable audit and denied raw/service access; retraction survives loss of public context", async () => {
  const f = await fixture();
  try {
    const detailText = JSON.stringify(await f.detail());
    for (const text of ["신고자만의비공개주장", "기존모더레이터비공개메모", "reporter_account_id", "subject_account_id"]) assert.ok(!detailText.includes(text));
    const warning = await f.invoke(await f.args("warn"));
    await assert.rejects(f.db.exec("update auth_private.account_sanction_actions set safe_reason='changed'"), /Immutable account sanction history/);
    await assert.rejects(f.db.exec("delete from auth_private.account_sanction_actions"), /Immutable account sanction history/);
    for (const table of ["account_sanction_actions", "account_sanction_state", "account_sanction_appeals", "account_sanction_appeal_state", "account_sanction_appeal_events"])
      await assert.rejects(f.asUser(manager, tx => tx.query(`select * from auth_private.${table}`)), /permission denied/);
    await assert.rejects(f.db.transaction(async tx => { await tx.exec("set local role service_role"); return tx.query("select public.get_account_sanction_queue()"); }), /permission denied/);
    await assert.rejects(f.asUser(manager, tx => tx.query("select qna_private.account_sanction_referral($1)", [f.caseId])), /permission denied/);
    const saved = await f.args("restrict");
    await f.db.query("update qna_private.content_visibility set state='hidden',version=gen_random_uuid() where kind='question' and target_id=$1", [f.qid]);
    assert.equal((await f.detail()).can_apply, false);
    await assert.rejects(f.invoke(saved), /Sanction context unavailable/);
    const actionView = await f.query<{ can_apply: boolean; action: { action_id: string }; version: string }>(manager, "select public.get_account_sanction_action($1) value", [warning.action_id]);
    assert.equal(actionView.can_apply, false); assert.equal(actionView.action.action_id, warning.action_id);
    await assert.rejects(f.query(manager, "select public.get_account_sanction_action($1) value", [f.owner]), /unavailable/);
    await assert.rejects(f.query(userA, "select public.get_account_sanction_action($1) value", [warning.action_id]), /manager required/);
    await f.invoke(await f.args("retract", warning.action_id));
    assert.equal((await f.own()).restricted, false);
    assert.ok(!(JSON.stringify(await f.own())).includes("internal_reason"));
  } finally { await f.db.close(); }
});

test("Saved sanction forms fail after actor restriction ABA and target capability ABA", async () => {
  const f = await fixture();
  try {
    const oldActor = await f.args("warn");
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [f.admin]);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [f.admin]);
    await assert.rejects(f.invoke(oldActor), /action denied|Sanction conflict/);
    const oldTarget = await f.args("warn");
    await f.db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,'qna_moderator')", [f.owner]);
    await f.db.query("delete from auth_private.account_capabilities where account_id=$1", [f.owner]);
    await assert.rejects(f.invoke(oldTarget), /action denied|Sanction conflict/);
    await f.invoke(await f.args("warn"));
  } finally { await f.db.close(); }
});

test("Populated legacy restriction gets a truthful observation and first appeal; failed forward and repeat preserve baseline", async () => {
  const f = await databaseFixture({ applyMigrations: false });
  try {
    const position = f.migrations.findIndex(m => m.name.includes("0042_")), last = f.migrations[position]; assert.ok(position > 0);
    for (const m of f.migrations.slice(0, position)) await f.db.exec(m.sql);
    await f.asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    await f.db.exec("update auth_private.operational_restrictions set restricted=true");
    const before = (await f.db.query("select * from auth_private.operational_restrictions")).rows;
    await assert.rejects(f.db.exec(last.sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/); await f.db.exec("rollback");
    assert.deepEqual((await f.db.query("select * from auth_private.operational_restrictions")).rows, before);
    assert.equal((await f.db.query<{ missing: boolean }>("select to_regclass('auth_private.account_sanction_actions') is null missing")).rows[0].missing, true);
    await f.db.exec(last.sql);
    const action = (await f.db.query<{ action_id: string; actor_account_id: null; occurred_at: null; safe_reason: null; operation: string }>("select * from auth_private.account_sanction_actions")).rows[0];
    assert.equal(action.operation, "legacy_observation"); assert.equal(action.actor_account_id, null); assert.equal(action.occurred_at, null); assert.equal(action.safe_reason, null);
    await f.asUser(userA, tx => tx.query("select public.appeal_my_account_sanction($1,'기존 제한 재검토 요청')", [action.action_id]));
    await assert.rejects(f.db.exec(last.sql), /already exists/); await f.db.exec("rollback");
    assert.deepEqual((await f.db.query("select * from auth_private.operational_restrictions")).rows, before);
    assert.equal((await f.db.query("select * from auth_private.account_sanction_appeals")).rows.length, 1);
  } finally { await f.db.close(); }
});
