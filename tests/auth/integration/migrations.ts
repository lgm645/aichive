import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, mkdir, writeFile, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import postgres from "postgres";
import { localIntegrationTarget } from "./target";

// Real PostgreSQL + Supabase CLI tracking in generated scratch DBs only.
// auth.users here is synthetic: the separate provider suite verifies full Auth.
async function run() {
  let target;
  try { target = localIntegrationTarget(process.env); }
  catch { console.log("BLOCKED real migration recovery: isolated local opt-in/stack/keys unavailable"); process.exitCode = 2; return; }
  const commands = ["supabase", "pg_dump", "pg_restore"];
  for (const command of commands) {
    const result = spawnSync(command, ["--version"], { encoding: "utf8", timeout: 10000, windowsHide: true });
    if (result.status !== 0) { console.log(`BLOCKED real migration recovery: ${command} required on PATH`); process.exitCode = 2; return; }
  }
  const tag = randomBytes(8).toString("hex"), names = [`aichive_issue9_${tag}_apply`, `aichive_issue9_${tag}_restore`];
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue9-"));
  const main = postgres(target.database, { max: 1, connect_timeout: 5 });
  const connections: ReturnType<typeof postgres>[] = [];
  const created: string[] = [];
  const invoke = (command: string, args: string[], success = true) => {
    const result = spawnSync(command, args, { cwd: scratch, encoding: "utf8", timeout: 60000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
    // CLI connection strings/errors may contain secrets: never echo output.
    assert.equal(!result.error && result.status === 0, success, "isolated command result differed");
    if (!success) assert.match(result.stdout + result.stderr, /division by zero|22012/);
  };
  const urlFor = (name: string) => { assert.ok(names.includes(name)); const u = new URL(target.database); u.pathname = `/${name}`; return u.href; };
  const migrate = (name: string, success = true) => invoke("supabase", ["migration", "up", "--db-url", urlFor(name)], success);
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true });
    await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    const forward = "202610070006_fair_cleanup_claims.sql";
    for (const file of files.filter(n => n !== forward)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile(`supabase/migrations/${file}`));
    for (const name of names) {
      // Names are generated identifiers, never a caller-supplied database name.
      assert.match(name, /^aichive_issue9_[a-f0-9]{16}_(apply|restore)$/);
      await main.unsafe(`create database "${name}"`); created.push(name);
    }
    const db = postgres(urlFor(names[0]), { max: 3, connect_timeout: 5 }); connections.push(db);
    await db.unsafe(`create schema auth;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated,service_role;`);
    await db.unsafe(await readFile("db/schema.sql", "utf8"));
    await db`insert into notices(id,source_id,source_name,category,title,url,author,published_at,published_date,has_attachment,is_fixed,views,summary,external_id,scraped_at,first_seen_at)
      values ('synthetic:issue9-restore','synthetic','Synthetic source','academic','Preserved notice','https://example.invalid/restore','Synthetic author','2026-01-02T00:00:00+09:00','2026-01-02',true,true,19,'Synthetic summary','issue9-restore','2026-01-04T03:00:00Z','2026-01-03T02:00:00Z')`;
    const noticeBefore = await db`select * from notices`;
    migrate(names[0]);
    await db`insert into auth.users values ('11111111-1111-4111-8111-111111111111',now())`;
    await db.begin(async tx => {
      await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true)`;
      await tx`select public.ensure_my_account()`; await tx`select public.set_my_nickname('RestoreName')`; await tx`select public.withdraw_my_account()`;
    });
    const accountsBefore = await db`select account_id,auth_user_id,lifecycle from auth_private.accounts order by account_id`;
    const claimsBefore = await db`select * from auth_private.nickname_claims order by account_id`;
    const versionsBefore = await db`select version from supabase_migrations.schema_migrations order by version`;
    const backup = path.join(scratch, "fixture.dump");
    invoke("pg_dump", ["--dbname", urlFor(names[0]), "--format=custom", "--file", backup]);

    const source = await readFile(`supabase/migrations/${forward}`, "utf8");
    await writeFile(path.join(scratch, "supabase", "migrations", forward), source.replace(/commit;\s*$/, "select 1/0; commit;"));
    migrate(names[0], false);
    assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versionsBefore);
    assert.equal((await db`select column_name from information_schema.columns where table_schema='auth_private' and table_name='cleanup_jobs' and column_name='last_attempted_at'`).length, 0);
    assert.deepEqual(await db`select * from notices`, noticeBefore);
    assert.deepEqual(await db`select * from auth_private.nickname_claims order by account_id`, claimsBefore);
    await writeFile(path.join(scratch, "supabase", "migrations", forward), source);
    migrate(names[0]);
    const versionsAfter = await db`select version from supabase_migrations.schema_migrations order by version`;
    assert.equal(versionsAfter.length, files.length); migrate(names[0]);
    assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versionsAfter);
    console.log("PASS real migration: Supabase CLI initial apply, transactional failure, retry and repeated apply tracking");

    const restored = postgres(urlFor(names[1]), { max: 1, connect_timeout: 5 }); connections.push(restored);
    // Only the freshly generated empty target. No CASCADE or populated reset.
    await restored.unsafe("drop schema public");
    invoke("pg_restore", ["--dbname", urlFor(names[1]), "--no-owner", "--exit-on-error", backup]);
    assert.deepEqual(await restored`select * from notices`, noticeBefore);
    assert.deepEqual(await restored`select account_id,auth_user_id,lifecycle from auth_private.accounts order by account_id`, accountsBefore);
    assert.deepEqual(await restored`select * from auth_private.nickname_claims order by account_id`, claimsBefore);
    assert.equal((await restored`select relrowsecurity from pg_class where oid='public.account_profiles'::regclass`)[0].relrowsecurity, true);
    migrate(names[1]);
    assert.deepEqual(await restored`select * from notices`, noticeBefore);
    console.log("PASS real migration: pg_dump/pg_restore and forward recovery preserve every notice field, stable identity, reservation and RLS");

    await db`insert into auth_private.accounts(account_id,lifecycle,withdrawn_at) select md5('queue-'||n)::uuid,'withdrawn',now() from generate_series(1,205) n`;
    await db`insert into auth_private.archive_identity(account_id) select md5('queue-'||n)::uuid from generate_series(1,205) n`;
    await db`insert into auth_private.cleanup_jobs(account_id,created_at) select md5('queue-'||n)::uuid,'2026-01-01Z'::timestamptz+n*interval '1 second' from generate_series(1,205) n`;
    const claim = () => db.begin(async tx => { await tx.unsafe("set local role service_role"); return tx`select * from public.pending_account_cleanups()`; });
    const two = await Promise.all([claim(), claim()]);
    const third = await claim(); const picked = [...two[0], ...two[1], ...third];
    assert.deepEqual(two.map(r => r.length), [100, 100]); assert.equal(picked.length, 206); // Includes pre-existing withdrawn fixture.
    assert.equal(new Set(picked.map(r => r.account_id)).size, 206); assert.equal((await claim()).length, 0);
    await db`update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second'`;
    assert.equal((await claim()).length, 100);
    console.log("PASS real PostgreSQL cleanup: independent concurrent claims are disjoint and expired worker leases retry");
  } finally {
    for (const connection of connections) await connection.end();
    for (const name of created) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); }
    await main.end();
    const resolved = await realpath(scratch), root = await realpath(tmpdir());
    assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue9-"));
    await rm(resolved, { recursive: true }); // Only the generated temporary test directory.
  }
}
run().catch(() => { console.error("FAIL isolated real migration recovery (sensitive details suppressed)"); process.exitCode = 1; });
