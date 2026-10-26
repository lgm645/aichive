import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import net from "node:net";
import tls from "node:tls";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import postgres from "postgres";
import { databaseFixture, userA } from "../auth/database-fixture";
import { memoryDatabase, fixtureFetch } from "./fixtures";
import { initSchema, endDb, checkCollectionReadiness, getNotices, upsertNotices, activeCollectorIds } from "../../src/lib/db";
import { runScrape } from "../../src/sources/run";
import { boundedFetch, collectOnce, validateOperation } from "../../scripts/collect-haksa";

let networkAttempts = 0;
const deny = () => { networkAttempts++; throw new Error("OFFLINE_NETWORK_BLOCKED"); };
net.Socket.prototype.connect = deny as typeof net.Socket.prototype.connect;
tls.connect = deny as typeof tls.connect;
http.request = deny as typeof http.request; http.get = deny as typeof http.get;
https.request = deny as typeof https.request; https.get = deny as typeof https.get;
globalThis.fetch = deny;
syncBuiltinESMExports();
const migrationName = "20261026114145_notice_collect_haksa.sql";
const migration = () => readFile("supabase/migrations/" + migrationName, "utf8");
const denied = (e: unknown) => (e as { code?: string }).code === "42501";

test("Collector migration is atomic and preserves Probe, private app data and old policies", async () => {
  const { db, migrations, asUser } = await databaseFixture({ applyMigrations: false });
  try {
    for (const entry of migrations.filter(m => m.name < migrationName)) await db.exec(entry.sql);
    await asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    const snapshot = async () => {
      const rows = [];
      for (const table of ["auth.users", "auth_private.accounts", "public.account_profiles", "notice_private.subscriptions",
        "public.notices", "public.app_meta", "public.notice_sources", "notice_private.collectors"]) {
        rows.push((await db.query("select * from " + table + " order by 1")).rows);
      }
      rows.push((await db.query("select * from pg_policies where policyname not like 'aichive_haksa_%' order by schemaname,tablename,policyname")).rows);
      rows.push((await db.query("select * from pg_roles where rolname='aichive_notice_probe'")).rows);
      return rows;
    };
    const before = await snapshot(), sql = await migration();
    await assert.rejects(db.exec(sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
    await db.exec("rollback");
    assert.equal((await db.query("select 1 from pg_roles where rolname='aichive_notice_collect_haksa'")).rows.length, 0);
    await db.exec(sql);
    assert.deepEqual(await snapshot(), before);
    await assert.rejects(db.exec(sql), /COLLECTOR_RLS_BASELINE_MISMATCH|already exists/);
    await db.exec("rollback");
    assert.deepEqual(await snapshot(), before);
    const [role] = (await db.query("select rolcanlogin,rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolbypassrls,rolconnlimit from pg_roles where rolname='aichive_notice_collect_haksa'")).rows;
    assert.deepEqual(role, { rolcanlogin: false, rolsuper: false, rolcreatedb: false, rolcreaterole: false, rolinherit: false, rolreplication: false, rolbypassrls: false, rolconnlimit: 1 });
    assert.equal((await db.query("select 1 from pg_auth_members where member='aichive_notice_collect_haksa'::regrole")).rows.length, 0);
    assert.equal((await db.query("select 1 from pg_policies where policyname like 'aichive_haksa_%' and roles=array['aichive_notice_collect_haksa']::name[]")).rows.length, 7);
    // SET ROLE alone retains the fixture owner's session-user right to switch roles.
    // Session authorization models a direct collector connection for this denial.
    await db.exec("set session authorization aichive_notice_collect_haksa");
    for (const statement of [
      "select id from auth.users", "select account_id from auth_private.accounts", "select account_id from public.account_profiles",
      "select account_id from notice_private.subscriptions", "select * from auth_private.verification_applications",
      "delete from public.notices", "update notices set first_seen_at=now()", "update notices set source_id='cse'",
      "update notices set external_id='changed'", "update notices set id='changed'", "update notice_sources set state='paused'",
      "create table public.unapproved(id int)", "set role authenticated", "select public.ensure_my_account()"
    ]) await assert.rejects(db.query(statement), denied, statement);
    // Close this dedicated fixture as the collector. PGlite RESET SESSION
    // AUTHORIZATION does not restore its initial owner like a fresh connection.
    assert.equal(networkAttempts, 0);
  } finally { await db.close(); }
});

test("Existing collector/readiness/upsert/date repair are source-scoped and preserve first_seen_at", async () => {
  await memoryDatabase(["knu-haksa", "cse"]);
  const fixture = fixtureFetch();
  try {
    await initSchema(`revoke create on schema public from public;
      alter table notices enable row level security; alter table app_meta enable row level security;
      alter table notice_sources enable row level security; alter table notice_private.collectors enable row level security;
      insert into notices(id,source_id,source_name,category,title,url,external_id,first_seen_at,published_date)
        values('cse:1','cse','fixture','fixture','fixture','https://example.invalid','1','2026-01-01','2099-12-01'),
        ('knu-haksa:1','knu-haksa','fixture','fixture','fixture','https://example.invalid','1','2026-01-01','2099-12-01');`);
    await initSchema(await readFile("supabase/migrations/20261025160139_notice_db_probe.sql", "utf8"));
    const otherBefore = (await getNotices({ source: "cse" }))[0];
    await initSchema(await migration());
    await initSchema("set role aichive_notice_collect_haksa");
    await checkCollectionReadiness(true);
    assert.deepEqual([...(await activeCollectorIds(true))!], ["knu-haksa"]);
    const first = await runScrape({ sourceId: "knu-haksa", delayMs: 0 });
    assert.equal(first.status, "success"); assert.equal(first.targets, 1); assert.equal(first.totalNew, 1);
    assert.deepEqual(fixture.calls, ["knu-haksa"]);
    const stored = await getNotices({ source: "knu-haksa" });
    const repaired = stored.find(n => n.id === "knu-haksa:1")!;
    assert.equal(repaired.display_date, "2026-01-01");
    assert.equal((await getNotices({ source: "cse" })).length, 0);
    const second = await runScrape({ sourceId: "knu-haksa", delayMs: 0 });
    assert.equal(second.status, "success"); assert.equal(second.totalNew, 0);
    assert.deepEqual((await getNotices({ source: "knu-haksa" })).map(n => [n.id, n.first_seen_ms]), stored.map(n => [n.id, n.first_seen_ms]));
    await assert.rejects(upsertNotices([{ sourceId: "cse", externalId: "2", sourceName: "fixture", category: "fixture", title: "fixture", url: "https://example.invalid" }]), denied);
    await initSchema("update notices set title='blocked' where source_id='cse'"); // RLS: zero rows.
    await initSchema("reset role");
    assert.deepEqual((await getNotices({ source: "cse" }))[0], otherBefore);
    assert.equal(networkAttempts, 0);
  } finally { fixture.restore(); await endDb(); }
});

const sha = "a".repeat(40);
const env = { EXPECTED_SHA: sha, GITHUB_SHA: sha, GITHUB_REF: "refs/heads/main", GITHUB_RUN_ATTEMPT: "1",
  POLICY_APPROVED: "true", DB_DRIVER: "postgres", PG_POOL_MAX: "1",
  DATABASE_URL: "postgresql://aichive_notice_collect_haksa.hxxlyxcgkioadpqzdgnj:synthetic%40only@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres" };

test("Operation rejects wrong revision, rerun, policy, privilege and URL before network", async () => {
  const url = validateOperation(env);
  const client = postgres(url, { prepare: false }); // lazy: parser only
  assert.deepEqual(client.options.host, ["aws-0-ap-northeast-2.pooler.supabase.com"]);
  assert.deepEqual(client.options.port, [5432]);
  assert.equal(client.options.user, "aichive_notice_collect_haksa.hxxlyxcgkioadpqzdgnj");
  assert.equal(client.options.database, "postgres");
  await client.end({ timeout: 0 });
  for (const patch of [{ GITHUB_REF: "refs/heads/other" }, { GITHUB_SHA: "b".repeat(40) }, { GITHUB_RUN_ATTEMPT: "2" },
    { POLICY_APPROVED: "false" }, { PG_POOL_MAX: "2" }, { DB_DRIVER: "pglite" }, ...[
      "", env.DATABASE_URL.replace("collect_haksa", "probe"), env.DATABASE_URL.replace("synthetic%40only", "raw@other"),
      env.DATABASE_URL.replace("synthetic%40only", "raw\\password"), env.DATABASE_URL.replace("hxxlyxcgkioadpqzdgnj", "other"),
      env.DATABASE_URL.replace(":5432/", ":6543/"), env.DATABASE_URL.replace("/postgres", "/other"),
      env.DATABASE_URL + "?sslmode=disable", env.DATABASE_URL + "#fragment"
    ].map(DATABASE_URL => ({ DATABASE_URL }))]) assert.throws(() => validateOperation({ ...env, ...patch }), /^Error: COLLECTOR_/);
  assert.equal(networkAttempts, 0);
});

test("HTTP guard admits at most three GETs for page one and never follows redirects", async () => {
  let calls = 0;
  const fetcher = boundedFetch(async (_input, init) => { calls++; assert.equal(init?.redirect, "error"); return new Response("fixture"); });
  const url = "https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42&pageIndex=1";
  for (const bad of [url.replace("pageIndex=1", "pageIndex=2"), url.replace("knu.ac.kr", "example.invalid"), url.replace("stdList", "stdViewBtin")]) {
    await assert.rejects(fetcher(bad), /COLLECTOR_HTTP_SCOPE_INVALID/);
  }
  await assert.rejects(fetcher(url, { method: "POST" }), /COLLECTOR_HTTP_SCOPE_INVALID/);
  for (let i = 0; i < 3; i++) await fetcher(url, { redirect: "follow" });
  await assert.rejects(fetcher(url), /COLLECTOR_HTTP_LIMIT/);
  assert.equal(calls, 3); assert.equal(networkAttempts, 0);
});

test("Identity and db:check precede exactly one source execution; failure stops and restores fetch", async () => {
  const original = globalThis.fetch;
  for (const checkCode of [0, 1]) {
    const events: string[] = [];
    const code = await collectOnce(env, {
      identity: async () => { events.push("identity"); },
      check: async () => { events.push("db:check"); return checkCode; },
      collect: async args => { assert.deepEqual(args, ["--source", "knu-haksa"]); events.push("collect"); return 0; }
    });
    assert.equal(code, checkCode);
    assert.deepEqual(events, checkCode ? ["identity", "db:check"] : ["identity", "db:check", "collect"]);
    assert.equal(globalThis.fetch, original);
  }
  assert.equal(networkAttempts, 0);
});

test("Read-only diagnostic ends after identity and DB check without touching the collector", async () => {
  const calls: string[] = [], original = globalThis.fetch;
  const code = await collectOnce({ ...env, COLLECTOR_DIAGNOSTIC_ONLY: "true" }, {
    identity: async () => { calls.push("identity"); },
    check: async () => { calls.push("db-check"); return 0; },
    collect: async () => { calls.push("collect"); throw new Error("FORBIDDEN_COLLECTION"); },
  });
  assert.equal(code, 0);
  assert.deepEqual(calls, ["identity", "db-check"]);
  assert.equal(globalThis.fetch, original);
  assert.equal(networkAttempts, 0);
});

test("Failure diagnostics report fixed stage and allowlisted code, never arbitrary errors", async () => {
  const previous = console.error, output: string[] = [];
  console.error = (...args: unknown[]) => { output.push(args.map(String).join(" ")); };
  try {
    assert.equal(await collectOnce({ ...env, DATABASE_URL: "" }), 1);
    assert.equal(await collectOnce({ ...env, COLLECTOR_DIAGNOSTIC_ONLY: "true" }, {
      identity: async () => { throw Object.assign(new Error("postgresql://secret-host.invalid/password=secret"), { code: "28P01" }); },
      check: async () => 0,
      collect: async () => 0,
    }), 1);
  } finally { console.error = previous; }
  assert.deepEqual(output, [
    "COLLECTOR_VALIDATION_FAILED_COLLECTOR_TARGET_INVALID",
    "COLLECTOR_IDENTITY_FAILED_28P01",
  ]);
  assert.ok(!output.join(" ").includes("secret-host"));
  assert.equal(networkAttempts, 0);
});

test("Workflow is manual, main-only, serial and keeps the dedicated Secret out of install/web", async () => {
  const workflow = await readFile(".github/workflows/notice-haksa-once.yml", "utf8");
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /^\s+(schedule|push|pull_request|pull_request_target):/m);
  assert.match(workflow, /if: github.ref == 'refs\/heads\/main' && inputs.policy_approved/);
  assert.match(workflow, /group: scrape/); assert.match(workflow, /cancel-in-progress: false/);
  assert.match(workflow, /npm ci --ignore-scripts --no-audit --no-fund/);
  assert.match(workflow, /npx --no-install tsx scripts\/collect-haksa.ts/);
  assert.ok(workflow.includes("diagnostics_only:"));
  assert.ok(workflow.includes("default: true"));
  assert.ok(workflow.includes("COLLECTOR_DIAGNOSTIC_ONLY: ${{ inputs.diagnostics_only }}"));

  assert.equal((workflow.match(/secrets\./g) ?? []).length, 1);
  assert.match(workflow, /secrets\.AICHIVE_NOTICE_COLLECTOR_DATABASE_URL/);
  assert.ok(workflow.indexOf("DATABASE_URL:") > workflow.indexOf("- name: Check identity"));
});
