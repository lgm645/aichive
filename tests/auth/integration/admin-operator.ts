import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import postgres from "postgres";

// Dedicated ephemeral container only; no environment/production URL accepted.
async function run() {
const root = postgres("postgres://postgres:synthetic-local-only@127.0.0.1:55468/admin68_synthetic", { max: 1, idle_timeout: 2, onnotice: () => {} });
const name = `admin68_${randomBytes(6).toString("hex")}`;
let db: ReturnType<typeof postgres> | undefined;
try {
  // These roles exist only in this dedicated synthetic container; an earlier
  // interrupted scratch run may have left cluster-wide role definitions.
  for (const role of ["aichive_notice_probe", "aichive_notice_collect_haksa"]) if ((await root`select 1 from pg_roles where rolname=${role}`).length)
    await root.unsafe(`revoke all on database postgres from ${role}`);
  await root.unsafe("drop role if exists aichive_admin_operator,aichive_notice_probe,aichive_notice_collect_haksa");
  await root.unsafe(`create database "${name}"`);
  db = postgres(`postgres://postgres:synthetic-local-only@127.0.0.1:55468/${name}`, { max: 5, onnotice: () => {} });
  for (const role of ["anon", "authenticated", "service_role"]) {
    if (!(await db`select 1 from pg_roles where rolname=${role}`).length) await db.unsafe(`create role ${role}${role === "service_role" ? " bypassrls" : ""}`);
  }
  await db.unsafe("create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to anon,authenticated,service_role");
  await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8"));
  await db.unsafe(await readFile("db/schema.sql", "utf8"));
  const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
  const migrationConnection = await db.reserve();
  for (const file of files.slice(0, -1)) await migrationConnection.unsafe(await readFile(`supabase/migrations/${file}`, "utf8"));
  const migration = await readFile(`supabase/migrations/${files.at(-1)}`, "utf8");
  assert.match(files.at(-1)!, /admin_operator/);
  await assert.rejects(migrationConnection.unsafe(migration.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
  await migrationConnection.unsafe("rollback");
  assert.equal((await db`select 1 from pg_tables where schemaname='auth_private' and tablename='admin_installation'`).length, 0);
  await migrationConnection.unsafe(migration);
  migrationConnection.release();
  // PostgreSQL 17's non-superuser creator need not inherit SET ROLE. This is
  // synthetic operator provisioning, never membership for any application role.
  await db.unsafe("grant aichive_admin_operator to postgres with set true");
  const ids = [randomUUID(), randomUUID()];
  for (const [i, id] of ids.entries()) {
    await db`insert into auth.users values(${id},now())`;
    await db.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`;
      await tx`select public.ensure_my_account()`; await tx`select public.set_my_nickname(${"합성운영자" + i})`; });
  }
  const accounts = await db`select account_id,auth_user_id from auth_private.accounts`;
  const a = accounts.find(r => r.auth_user_id === ids[0])!.account_id, b = accounts.find(r => r.auth_user_id === ids[1])!.account_id;
  const preview = async () => (await db!`select auth_private.preview_admin_operator('local-integration',${a},${b}) value`)[0].value;
  const apply = (action: string, target: string | null, id: string, p: { fingerprint: string; previewed_at: string }) => db!.begin(async tx => {
    await tx.unsafe("set local role aichive_admin_operator");
    return (await tx`select auth_private.apply_admin_operator('local-integration',${a},${b},${action},${target},${id},${p.fingerprint},${p.previewed_at}) value`)[0].value;
  });
  const p = await preview(), operation = randomUUID();
  const results = await Promise.allSettled([apply("initialize", null, operation, p), apply("initialize", null, randomUUID(), p)]);
  for (const r of results) if (r.status === "rejected") console.log(JSON.stringify({ synthetic_error: r.reason.code,
    reason: r.reason.message }));
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.equal((await db`select * from auth_private.account_capabilities`).length, 8);
  assert.equal((await db`select * from auth_private.admin_operator_events`).length, 2);
  const winner = results[0].status === "fulfilled" ? operation : (await db`select operation_id from auth_private.admin_operator_operations`)[0].operation_id;
  await apply("revoke", a, randomUUID(), await preview());
  await apply("initialize", null, winner, p);
  assert.equal((await db`select * from auth_private.account_capabilities where account_id=${a}`).length, 0);
  await db.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${ids[0]},true)`;
    assert.equal((await tx`select public.has_verification_reviewer() allowed`)[0].allowed, false); });
  await apply("restore", a, randomUUID(), await preview());
  const otherSlotOperation = randomUUID();
  await apply("revoke", b, otherSlotOperation, await preview());
  await apply("restore", b, randomUUID(), await preview());
  for (const role of ["anon", "authenticated", "service_role"]) {
    await assert.rejects(db.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx`select auth_private.preview_admin_operator('local-integration',${a},${b})`; }), /permission denied/);
  }
  // A concurrent lifecycle change must commit before grants can be restored.
  await apply("revoke", a, randomUUID(), await preview());
  const beforeWithdrawal = await preview();
  let release!: () => void, locked!: () => void;
  const hold = new Promise<void>(r => { release = r; }), hasLock = new Promise<void>(r => { locked = r; });
  const withdrawal = db.begin(async tx => { await tx`select 1 from auth_private.accounts where account_id=${a} for update`;
    locked(); await hold; await tx`update auth_private.accounts set lifecycle='withdrawn',withdrawn_at=now() where account_id=${a}`; });
  await hasLock;
  const restoring = apply("restore", a, randomUUID(), beforeWithdrawal);
  release(); await withdrawal;
  await assert.rejects(restoring, /ADMIN_STATE_CHANGED|ADMIN_ACCOUNT_INELIGIBLE/);
  assert.equal((await db`select * from auth_private.account_capabilities where account_id=${a}`).length, 0);
  await db`update auth_private.accounts set withdrawn_at=now()-interval '91 days' where account_id=${a}`;
  await db`select auth_private.purge_admin_operator_audit()`;
  assert.equal((await db`select request_hash from auth_private.admin_operator_operations where operation_id=${otherSlotOperation}`)[0].request_hash, null);
  console.log("PASS isolated PostgreSQL: schema rollback/retry, two-connection bootstrap race, exact eight grants, replay after revoke, live denial, restore, app-role denial, concurrent withdrawal/restore refusal");
} catch (error) {
  console.error(JSON.stringify({ result: "FAIL isolated admin operator", name: error instanceof Error ? error.name : "unknown",
    code: (error as { code?: string }).code, location: error instanceof Error ? error.stack?.match(/admin-operator\.ts:\d+:\d+/)?.[0] : undefined }));
  process.exitCode = 1;
} finally {
  await db?.end({ timeout: 5 });
  if (/^admin68_[a-f0-9]{12}$/.test(name)) await root.unsafe(`drop database if exists "${name}"`);
  try {
    for (const role of ["aichive_notice_probe", "aichive_notice_collect_haksa"]) if ((await root`select 1 from pg_roles where rolname=${role}`).length)
      await root.unsafe(`revoke all on database postgres from ${role}`);
    await root.unsafe("drop role if exists aichive_admin_operator,aichive_notice_probe,aichive_notice_collect_haksa");
  } finally { await root.end({ timeout: 5 }); }
}
}
run().catch(() => { console.error("FAIL synthetic admin integration setup/cleanup"); process.exitCode = 1; });
