import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { databaseFixture, userA, userB } from "./database-fixture";

test("Canonical migration files match reviewed checksums; schema failure is atomic and retryable", async () => {
  const { db, migrations, asUser } = await databaseFixture({ applyMigrations: false });
  try {
    const expected = JSON.parse(await readFile("tests/auth/migration-hashes.json", "utf8"));
    assert.deepEqual(Object.keys(expected).sort(), migrations.map(m => m.name));
    for (const m of migrations) assert.equal(createHash("sha256").update(m.sql.replace(/\r\n/g, "\n")).digest("hex"), expected[m.name]);
    await db.exec("insert into notices(id,source_id,source_name,category,title,url,external_id,first_seen_at) values ('synthetic:1','synthetic','Synthetic','test','Synthetic','https://example.invalid/1','1','2026-01-01Z')");
    const notice = (await db.query("select * from notices")).rows;
    await assert.rejects(db.exec(migrations[0].sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
    await db.exec("rollback");
    assert.equal((await db.query("select * from pg_namespace where nspname='auth_private'")).rows.length, 0);
    assert.deepEqual((await db.query("select * from notices")).rows, notice);
    for (const entry of migrations) await db.exec(entry.sql);
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    await assert.rejects(db.exec(migrations[0].sql), /already exists/); await db.exec("rollback");
    // Raw reapplication must refuse, not silently overwrite populated schema.
    // The real Supabase CLI skips recorded versions; it is separately BLOCKED.
    assert.equal((await db.query("select * from auth_private.accounts")).rows.length, 1);
    assert.deepEqual((await db.query("select * from notices")).rows, notice);
    assert.equal((await db.query("select * from app_meta where key='last_refresh'")).rows.length, 1);
  } finally { await db.close(); }
});

test("Memory isolated backup/restore preserves stable account/nickname and existing notices", async () => {
  const { db, asUser } = await databaseFixture(); let restored: PGlite | undefined;
  try {
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    await asUser(userA, tx => tx.query("select public.set_my_nickname('RestoredName')"));
    const before = (await db.query("select account_id,auth_user_id,lifecycle from auth_private.accounts")).rows;
    const backup = await db.dumpDataDir();
    restored = new PGlite({ loadDataDir: backup }); await restored.waitReady;
    assert.deepEqual((await restored.query("select account_id,auth_user_id,lifecycle from auth_private.accounts")).rows, before);
    assert.equal((await restored.query<{ nickname: string }>("select nickname from public.account_profiles")).rows[0].nickname, "RestoredName");
    assert.equal((await restored.query("select * from app_meta where key='last_refresh'")).rows.length, 1);
    const ddl = await restored.query<{ relrowsecurity: boolean }>("select relrowsecurity from pg_class where relname='account_profiles'"); assert.equal(ddl.rows[0].relrowsecurity, true);
  } finally { await restored?.close(); await db.close(); }
});

test("Forward Unicode-key migration refuses a populated collision without deleting or renaming either owner", async () => {
  const { db, asUser, migrations } = await databaseFixture({ applyMigrations: false });
  try {
    for (const m of migrations.slice(0, -1)) await db.exec(m.sql);
    for (const [user, name] of [[userA, "Straße"], [userB, "STRASSE"]]) {
      await asUser(user, tx => tx.query("select public.ensure_my_account()"));
      await asUser(user, tx => tx.query("select public.set_my_nickname($1)", [name]));
    }
    const before = (await db.query("select * from auth_private.nickname_claims order by account_id")).rows;
    await assert.rejects(db.exec(migrations.at(-1)!.sql), /duplicate key/); await db.exec("rollback");
    assert.deepEqual((await db.query("select * from auth_private.nickname_claims order by account_id")).rows, before);
    assert.equal((await db.query("select * from auth_private.accounts")).rows.length, 2);
    assert.equal((await db.query("select * from public.account_profiles")).rows.length, 2);
  } finally { await db.close(); }
});
