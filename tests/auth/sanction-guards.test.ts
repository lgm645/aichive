import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "./database-fixture";

test("Restricted capability holders lose each private administrator gate while retaining self service", async () => {
  const f = await databaseFixture();
  try {
    for (const id of [userA, userB]) await f.asUser(id, tx => tx.query("select public.ensure_my_account()"));
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    await f.db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,'verification_reviewer'),($1,'notice_source_manager'),($1,'qna_moderator')", [account]);
    const value = async (sql: string) => (await f.asUser(userA, tx => tx.query<{ value: unknown }>(sql))).rows[0].value;
    assert.equal(await value("select public.has_verification_reviewer() value"), true);
    assert.equal((await value("select public.my_notice_access() value") as { can_manage: boolean }).can_manage, true);
    assert.equal((await value("select public.get_my_qna_reporting_access() value") as { is_moderator: boolean }).is_moderator, true);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    assert.equal(await value("select public.has_verification_reviewer() value"), false);
    assert.equal((await value("select public.my_notice_access() value") as { can_manage: boolean }).can_manage, false);
    assert.deepEqual(await value("select public.get_my_qna_reporting_access() value"), { can_report: false, is_moderator: false });
    for (const sql of ["select public.reviewer_verifications() value", "select public.get_notice_default_sources() value", "select public.get_qna_moderation_queue() value"])
      await assert.rejects(value(sql), /Reviewer required|Capability required|Q&A moderator required/);
    assert.equal((await value("select public.ensure_my_account() value") as { lifecycle: string }).lifecycle, "active");
    assert.equal(await value("select public.set_my_nickname('제한자기프로필') value"), "제한자기프로필");
    assert.deepEqual(await value("select public.get_my_qna_moderation_actions() value"), []);
    assert.equal((await f.db.query("select * from auth_private.account_capabilities where account_id=$1", [account])).rows.length, 3);
    await value("select public.withdraw_my_account() value");
    assert.equal(await value("select public.has_verification_reviewer() value"), false);
  } finally { await f.db.close(); }
});

test("Capability regrant and restriction ABA rotate database-owned incarnations; no private helper grant", async () => {
  const f = await databaseFixture();
  try {
    await f.asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    const token = async () => (await f.db.query<{ grant_version: string }>("select grant_version from auth_private.account_capabilities where account_id=$1", [account])).rows[0].grant_version;
    await f.db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,'account_sanction_manager')", [account]);
    const first = await token();
    await f.db.query("delete from auth_private.account_capabilities where account_id=$1", [account]);
    await f.db.query("insert into auth_private.account_capabilities(account_id,capability,grant_version) values($1,'account_sanction_manager',$2)", [account, first]);
    assert.notEqual(await token(), first, "Even operator-supplied old token cannot reuse a grant incarnation");
    const before = (await f.db.query<{ sanction_version: string }>("select sanction_version from auth_private.operational_restrictions where account_id=$1", [account])).rows[0].sanction_version;
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [account]);
    const after = (await f.db.query<{ sanction_version: string }>("select sanction_version from auth_private.operational_restrictions where account_id=$1", [account])).rows[0].sanction_version;
    assert.notEqual(before, after);
    await assert.rejects(f.asUser(userA, tx => tx.query("select auth_private.unrestricted_capability_id('account_sanction_manager')")), /permission denied/);
  } finally { await f.db.close(); }
});
