import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import net from "node:net";
import tls from "node:tls";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import postgres from "postgres";
import { databaseFixture, userA } from "../auth/database-fixture";
import { memoryDatabase } from "./fixtures";
import { activeCollectorIds, checkCollectionReadiness, endDb, getNotices, initSchema } from "../../src/lib/db";
import { executeDbCheck } from "../../src/scraper/cli";

// No socket/HTTP/Auth traffic is allowed in this test process.
let networkAttempts = 0;
const deny = () => { networkAttempts++; throw new Error("OFFLINE_NETWORK_BLOCKED"); };
net.Socket.prototype.connect = deny as typeof net.Socket.prototype.connect;
tls.connect = deny as typeof tls.connect;
http.request = deny as typeof http.request; http.get = deny as typeof http.get;
https.request = deny as typeof https.request; https.get = deny as typeof https.get;
globalThis.fetch = deny;
syncBuiltinESMExports();

async function probeSql() {
  const names = (await readdir("supabase/migrations")).filter(n => n.endsWith("_notice_db_probe.sql"));
  assert.equal(names.length, 1);
  return readFile("supabase/migrations/" + names[0], "utf8");
}

test("Probe migration is atomic, default-denies notices/private data and rolls back without changing existing app data/policies", async () => {
  const { db, migrations, asUser } = await databaseFixture({ applyMigrations: false });
  const sql = await probeSql();
  const snapshot = async () => {
    const values = [];
    for (const table of ["auth.users", "auth_private.accounts", "public.account_profiles",
      "notice_private.subscriptions", "public.notices", "public.app_meta", "public.notice_sources", "notice_private.collectors"]) {
      values.push((await db.query("select * from " + table + " order by 1")).rows);
    }
    return values;
  };
  const policies = async () => (await db.query("select * from pg_policies where policyname not like 'aichive_probe_%' order by schemaname,tablename,policyname")).rows;
  try {
    // Rehearse this migration at its historical position, before later roles/policies.
    const name = migrations.find(m => m.name.endsWith("_notice_db_probe.sql"))!.name;
    for (const entry of migrations.filter(m => m.name < name)) await db.exec(entry.sql);
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    const before = await snapshot(), beforePolicies = await policies();
    await assert.rejects(db.exec(sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
    await db.exec("rollback");
    assert.equal((await db.query("select 1 from pg_roles where rolname='aichive_notice_probe'")).rows.length, 0);
    assert.deepEqual(await snapshot(), before);
    await db.exec(sql);
    await assert.rejects(db.exec(sql), /PROBE_RLS_BASELINE_MISMATCH|already exists/);
    await db.exec("rollback");
    assert.deepEqual(await snapshot(), before);
    assert.deepEqual(await policies(), beforePolicies);
    const role = (await db.query<Record<string, unknown>>("select rolcanlogin,rolsuper,rolcreatedb,rolcreaterole,rolreplication,rolbypassrls,rolinherit,rolconnlimit from pg_roles where rolname='aichive_notice_probe'")).rows[0];
    assert.deepEqual(role, { rolcanlogin: false, rolsuper: false, rolcreatedb: false, rolcreaterole: false, rolreplication: false, rolbypassrls: false, rolinherit: false, rolconnlimit: 2 });
    assert.equal((await db.query("select 1 from pg_policies where policyname like 'aichive_probe_%' and roles=array['aichive_notice_probe']::name[] and cmd='SELECT'")).rows.length, 3);
    await db.exec("set role aichive_notice_probe");
    assert.equal((await db.query("select id from notices")).rows.length, 0);
    assert.equal((await db.query("select key from app_meta")).rows.length, 1);
    assert.equal((await db.query("select s.source_id from notice_sources s join notice_private.collectors c using(source_id) where s.state='active'")).rows.length, 11);
    for (const statement of [
      "select id from auth.users", "select account_id from auth_private.accounts",
      "select account_id from public.account_profiles", "select account_id from notice_private.subscriptions",
      "insert into notices(id,source_id,source_name,category,title,url,external_id) values('blocked','x','x','x','x','https://example.invalid','x')",
      "update notices set title='blocked'", "delete from notices", "update app_meta set value=now()",
      "update notice_sources set state='paused'", "create table public.probe_forbidden(id int)"
    ]) await assert.rejects(db.query(statement), (e: unknown) => (e as {code?: string}).code === "42501");
    await db.exec("reset role");
    await db.exec(await readFile("db/operations/notice-probe-rollback.sql", "utf8"));
    assert.equal((await db.query("select 1 from pg_roles where rolname='aichive_notice_probe'")).rows.length, 0);
    assert.equal((await db.query("select 1 from pg_policies where policyname like 'aichive_probe_%'")).rows.length, 0);
    assert.deepEqual(await snapshot(), before);
    assert.deepEqual(await policies(), beforePolicies);
    assert.equal(networkAttempts, 0);
  } finally { await db.close(); }
});

test("The real readiness/CLI functions work with probe SELECT access, close cleanly and never scrape", async () => {
  await memoryDatabase();
  try {
    await initSchema("alter table notices enable row level security; alter table app_meta enable row level security; alter table notice_sources enable row level security; alter table notice_private.collectors enable row level security;");
    await initSchema(await probeSql());
    await initSchema("drop policy aichive_probe_meta_read on app_meta; set role aichive_notice_probe;");
    await assert.rejects(checkCollectionReadiness(true), /DB_METADATA_NOT_READY/);
    await initSchema("reset role; create policy aichive_probe_meta_read on app_meta for select to aichive_notice_probe using(key='last_refresh'); set role aichive_notice_probe;");
    await checkCollectionReadiness(true);
    assert.equal((await activeCollectorIds(true))?.size, 11);
    assert.equal((await getNotices()).length, 0);
    let collected = 0, closed = false, summary = "";
    const result = await executeDbCheck({
      check: () => checkCollectionReadiness(true),
      run: async () => { collected++; throw new Error("SCRAPING_FORBIDDEN"); },
      close: async () => { await endDb(); closed = true; },
      summary: async value => { summary = value; },
    });
    assert.equal(result, 0); assert.equal(collected, 0); assert.equal(closed, true);
    assert.match(summary, /DB_READY/); assert.equal(networkAttempts, 0);
  } finally { await endDb(); }
});

test("Workflow target guard rejects wrong target/privilege/revision and emits only safe codes", async () => {
  const workflow = (await readFile(".github/workflows/notice-db-check.yml", "utf8")).replace(/\r\n/g, "\n");
  const source = workflow.split("node --input-type=module <<'NODE'\n")[1]?.split("\n          NODE")[0]?.split("\n").map(l => l.slice(10)).join("\n");
  assert.ok(source);
  const sha = "a".repeat(40);
  const base = { EXPECTED_SHA: sha, GITHUB_SHA: sha,
    DATABASE_URL: "postgresql://aichive_notice_probe.hxxlyxcgkioadpqzdgnj:synthetic-only@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres" };
  const cases: [Partial<typeof base>, string][] = [
    [{}, "PROBE_TARGET_VALIDATED"],
    [{ DATABASE_URL: "" }, "PROBE_TARGET_INVALID"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("synthetic-only", "synthetic@attacker.invalid,other") }, "PROBE_TARGET_INVALID"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("synthetic-only", "synthetic@other") }, "PROBE_TARGET_INVALID"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("synthetic-only", "synthetic\\\\password") }, "PROBE_TARGET_INVALID"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("synthetic-only", "synthetic%40encoded%2Cpassword") }, "PROBE_TARGET_VALIDATED"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("hxxlyxcgkioadpqzdgnj", "otherproject") }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("aichive_notice_probe.", "postgres.") }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("aws-0-ap-northeast-2.pooler.supabase.com", "example.invalid") }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL.replace(":5432/", ":6543/") }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("/postgres", "/other") }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL + "?options=synthetic" }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL + "#synthetic" }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL.replace(":synthetic-only@", "@") }, "PROBE_TARGET_MISMATCH"],
    [{ DATABASE_URL: base.DATABASE_URL.replace("aichive_notice_probe.", "%ZZ.") }, "PROBE_TARGET_INVALID"],
    [{ GITHUB_SHA: "b".repeat(40) }, "PROBE_SHA_MISMATCH"],
  ];
  for (const [changes, expected] of cases) {
    const output: string[] = [];
    const stop = new Error("STOP");
    try {
      vm.runInNewContext(source, { URL, process: { env: { ...base, ...changes }, exit: () => { throw stop; } },
        console: { log: (v: string) => output.push(v), error: (v: string) => output.push(v) } }, { timeout: 1000 });
    } catch (e) { assert.equal(e, stop); }
    assert.deepEqual(output, [expected]);
    if (expected === "PROBE_TARGET_VALIDATED") {
      // Construction only: postgres connects lazily. Verify the parser actually
      // used by db:check resolves every admitted fixture to the fixed target.
      const client = postgres(changes.DATABASE_URL ?? base.DATABASE_URL, { prepare: false });
      assert.deepEqual(client.options.host, ["aws-0-ap-northeast-2.pooler.supabase.com"]);
      assert.deepEqual(client.options.port, [5432]);
      assert.equal(client.options.user, "aichive_notice_probe.hxxlyxcgkioadpqzdgnj");
      assert.equal(client.options.database, "postgres");
      await client.end({ timeout: 0 });
    }
  }
  assert.equal(networkAttempts, 0);
});

test("Workflow is manual/main-only, keeps credentials out of install and contains no collection/init", async () => {
  const text = await readFile(".github/workflows/notice-db-check.yml", "utf8");
  assert.match(text, /workflow_dispatch:/);
  assert.doesNotMatch(text, /^\s+(schedule|push|pull_request|pull_request_target):/m);
  assert.match(text, /if: github.ref == 'refs\/heads\/main'/);
  assert.match(text, /persist-credentials: false/);
  assert.match(text, /npm ci --ignore-scripts --no-audit --no-fund/);
  assert.match(text, /npm run db:check/);
  assert.doesNotMatch(text, /npm run (scrape|db:init)/);
  assert.equal((text.match(/secrets\./g) ?? []).length, 1);
  assert.match(text, /secrets\.AICHIVE_NOTICE_PROBE_DATABASE_URL/);
  assert.ok(text.indexOf("DATABASE_URL:") > text.indexOf("- name: Confirm approved"));
});
