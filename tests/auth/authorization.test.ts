import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "./database-fixture";

test("Memory non-owner access matrix protects all private tables/functions and privileged fields", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const user of [userA, userB]) { await asUser(user, tx => tx.query("select public.ensure_my_account()")); await asUser(user, tx => tx.query("select public.set_my_nickname($1)", [user === userA ? "OwnerA" : "OwnerB"])); }
    await db.query("update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)", [userB]);
    const privateTables = ["accounts", "member_verifications", "operational_restrictions", "account_capabilities", "archive_identity", "nickname_claims", "cleanup_jobs", "password_recoveries"];
    for (const user of [null, userA, userB]) {
      for (const table of privateTables) await assert.rejects(asUser(user, tx => tx.query(`select * from auth_private.${table}`)), /permission denied/);
      for (const sql of ["update auth_private.member_verifications set state='verified',verified_cohort=26", "update auth_private.operational_restrictions set restricted=false", "insert into auth_private.account_capabilities values (gen_random_uuid(),'admin')", "update auth_private.archive_identity set public_attribution='none'", "select public.pending_account_cleanups()", "select public.finish_account_cleanup(gen_random_uuid())"]) await assert.rejects(asUser(user, tx => tx.query(sql)), /permission denied/);
    }
    await assert.rejects(asUser(userA, tx => tx.query("select public.withdraw_my_account($1)", [userB])), /does not exist/);
    await assert.rejects(asUser(userA, tx => tx.query("select public.set_my_nickname('Forged',$1)", [userB])), /does not exist/);
    const bId = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userB])).rows[0].account_id;
    const other = await asUser(userA, tx => tx.query("select * from public.account_profiles where account_id=$1", [bId])); assert.equal(other.rows.length, 0);
    assert.equal((await asUser(userB, tx => tx.query<{ role: string }>("select current_user as role"))).rows[0].role, "authenticated");
    for (const table of privateTables) {
      await db.exec(`grant select on auth_private.${table} to authenticated`);
      assert.equal((await asUser(userA, tx => tx.query(`select * from auth_private.${table}`))).rows.length, 0);
    }
  } finally { await db.close(); }
});

test("Memory RLS continues denying direct insert/update/delete even with accidental table grants", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const user of [userA, userB]) { await asUser(user, tx => tx.query("select public.ensure_my_account()")); await asUser(user, tx => tx.query("select public.set_my_nickname($1)", [user === userA ? "OwnerA" : "OwnerB"])); }
    const id = (await asUser(userA, tx => tx.query<{ id: string }>("select auth_private.active_account_id() as id"))).rows[0].id;
    await db.exec("grant insert,update,delete on public.account_profiles to authenticated");
    await assert.rejects(asUser(userA, tx => tx.query("insert into public.account_profiles values ($1,'Forged')", [id])), /row-level security/);
    assert.equal((await asUser(userA, tx => tx.query("update public.account_profiles set nickname='Forged' returning *"))).rows.length, 0);
    assert.equal((await asUser(userA, tx => tx.query("delete from public.account_profiles returning *"))).rows.length, 0);
    assert.equal((await asUser(userA, tx => tx.query<{ nickname: string }>("select nickname from public.account_profiles"))).rows[0].nickname, "OwnerA");
  } finally { await db.close(); }
});

test("Memory DB rechecks email ownership and agrees with Unicode edge trimming", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    assert.equal((await asUser(userA, tx => tx.query<{ value: string }>("select public.set_my_nickname($1) as value", ["\u3000\tＮａｍｅ\u00a0"])) ).rows[0].value, "Name");
    await db.query("update auth.users set email_confirmed_at=null where id=$1", [userA]);
    assert.equal((await asUser(userA, tx => tx.query("select * from public.account_profiles"))).rows.length, 0);
    for (const sql of ["select public.ensure_my_account()", "select public.set_my_nickname('Changed')", "select public.withdraw_my_account()"]) await assert.rejects(asUser(userA, tx => tx.query(sql)), /Authentication required/);
  } finally { await db.close(); }
});
