import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";

test("Notice foundation preserves complete legacy rows and accounts, backfills history and rolls back failure", async () => {
  const { db, asUser, migrations } = await databaseFixture({ applyMigrations: false });
  try {
    const forward = migrations.findIndex(m => m.name.includes("018_notice"));
    assert.ok(forward > 0);
    for (const m of migrations.slice(0, forward)) await db.exec(m.sql);
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    await db.exec("insert into notices(id,source_id,source_name,category,title,url,external_id,first_seen_at) values ('history:1','history','과거 출처','학사','보존할 공지','https://example.invalid/1','1','2026-01-01Z')");
    const notices = (await db.query("select * from notices")).rows, accounts = (await db.query("select * from auth_private.accounts")).rows;
    await assert.rejects(db.exec(migrations[forward].sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
    await db.exec("rollback");
    assert.deepEqual((await db.query("select * from notices")).rows, notices);
    assert.equal((await db.query("select * from pg_namespace where nspname='notice_private'")).rows.length, 0);
    for (const m of migrations.slice(forward)) await db.exec(m.sql);
    assert.deepEqual((await db.query("select * from notices")).rows, notices);
    assert.deepEqual((await db.query("select * from auth_private.accounts")).rows, accounts);
    assert.equal((await db.query<{ state: string }>("select state from notice_sources where source_id='history'")).rows[0].state, "retired");
    const existing = accounts[0] as { account_id: string };
    assert.equal((await db.query("select * from notice_private.subscriptions where account_id=$1", [existing.account_id])).rows.length, 0);
    await assert.rejects(db.query("delete from notice_sources where source_id='history'"), /foreign key/);
  } finally { await db.close(); }
});

test("Defaults initialize exactly once and withdrawal removes preferences without affecting public archive", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    const ensure = () => asUser(userA, tx => tx.query<{ value: { account_id: string } }>("select public.ensure_my_account() value"));
    const account = (await ensure()).rows[0].value.account_id;
    assert.deepEqual((await db.query<{ source_id: string }>("select source_id from notice_private.subscriptions where account_id=$1 order by source_id", [account])).rows.map(r => r.source_id), ["knu-haksa", "knu-main", "see", "seeai"]);
    await db.query("delete from notice_private.subscriptions where account_id=$1", [account]);
    await ensure();
    await asUser(userA, tx => tx.query("select public.set_my_nickname('공지회원')"));
    assert.equal((await db.query("select * from notice_private.subscriptions where account_id=$1", [account])).rows.length, 0);
    await db.exec("delete from notice_private.default_sources; insert into notice_private.default_sources values('cse')");
    await ensure(); await asUser(userB, tx => tx.query("select public.ensure_my_account()"));
    assert.equal((await db.query("select * from notice_private.subscriptions where account_id=$1", [account])).rows.length, 0);
    assert.deepEqual((await db.query<{ source_id: string }>("select source_id from notice_private.subscriptions")).rows.map(r => r.source_id), ["cse"]);
    await db.query("insert into notice_private.subscriptions(account_id,source_id) values ($1,'see')", [account]);
    await db.query("insert into notice_private.write_windows(account_id,operation,used) values ($1,'subscription',1)", [account]);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    for (const table of ["subscriptions", "subscription_initializations", "write_windows"]) assert.equal((await db.query(`select * from notice_private.${table} where account_id=$1`, [account])).rows.length, 0);
    assert.equal((await db.query("select * from auth_private.accounts where account_id=$1", [account])).rows.length, 1);
  } finally { await db.close(); }
});

test("Notice raw tables/helpers are protected by RLS and minimal grants, even after accidental table grants", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const table of ["public.notice_sources", "public.notices", "public.app_meta", "notice_private.collectors", "notice_private.settings", "notice_private.default_sources", "notice_private.subscriptions", "notice_private.subscription_initializations", "notice_private.write_windows"]) {
      for (const role of ["anon", "authenticated"]) {
        const flags = (await db.query<{ rls: boolean; access: boolean }>("select relrowsecurity rls,has_table_privilege($1,oid,'SELECT,INSERT,UPDATE,DELETE') access from pg_class where oid=$2::regclass", [role, table])).rows[0];
        assert.equal(flags.rls, true); assert.equal(flags.access, false);
      }
    }
    for (const who of [null, userA]) {
      await assert.rejects(asUser(who, tx => tx.query("select * from notice_private.subscriptions")), /permission denied/);
      await assert.rejects(asUser(who, tx => tx.query("select notice_private.require_account()")), /permission denied/);
    }
    await db.exec("grant usage on schema notice_private to authenticated; grant select,insert,update,delete on notice_private.subscriptions to authenticated");
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    assert.equal((await asUser(userA, tx => tx.query("select * from notice_private.subscriptions"))).rows.length, 0);
    assert.equal((await asUser(userA, tx => tx.query("delete from notice_private.subscriptions returning *"))).rows.length, 0);
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts")).rows[0].account_id;
    await assert.rejects(asUser(userA, tx => tx.query("insert into notice_private.subscriptions(account_id,source_id) values ($1,'cse')", [account])), /row-level security/);
    const routines = (await db.query<{ proconfig: string[] }>("select proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='notice_private' and prosecdef")).rows;
    assert.ok(routines.length >= 4); for (const r of routines) assert.ok(r.proconfig.some(v => v === 'search_path=""'));
  } finally { await db.close(); }
});
