import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rmdir, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { activeCollectorIds, checkCollectionReadiness, claimRefresh, endDb, getLastRefreshMs, getNotices, initSchema } from "../../src/lib/db";
import { runScrape, collectionExitCode } from "../../src/sources/run";
import { parseArgs, githubSummary } from "../../src/scraper/cli";
import { SOURCES } from "../../src/sources/config";
import { ADAPTERS } from "../../src/sources/registry";
import { fixtureFetch, fixtureHtml, memoryDatabase, rejectDdl } from "./fixtures";

const run = () => runScrape({ trigger: "scheduled", concurrent: true, delayMs: 0 });

test("T3 invalid selection, disabled/unregistered/paused/retired targets cannot fetch; no_targets does not touch cooldown", async () => {
  await memoryDatabase(["cse", "see"]);
  const fetcher = fixtureFetch();
  const cse = SOURCES.find(s => s.id === "cse")!;
  try {
    for (const args of [[], ["--source"], ["--source", "--dry"], ["--source", ""], ["--source=cse"], ["--wat"], ["--all", "--source", "cse"], ["--source", "cse", "--source", "see"], ["--all", "--all"], ["--all", "--dry", "--dry"]]) {
      assert.throws(() => parseArgs(args), /CLI_ARGUMENT_INVALID/);
    }
    assert.throws(() => parseArgs(["--source", "missing"]), /SOURCE_UNKNOWN/);
    await assert.rejects(runScrape({ sourceId: "missing" }), /SOURCE_UNKNOWN/);
    await assert.rejects(runScrape({ sourceId: "" }), /CLI_ARGUMENT_INVALID/);
    cse.enabled = false;
    await assert.rejects(runScrape({ sourceId: "cse" }), /SOURCE_DISABLED/);
    cse.enabled = true;
    await initSchema("update notice_sources set state='paused' where source_id='cse'; update notice_sources set state='retired' where source_id='see';");
    await assert.rejects(runScrape({ sourceId: "cse", dry: true }), /SOURCE_NOT_COLLECTIBLE/);
    await assert.rejects(runScrape({ sourceId: "see" }), /SOURCE_NOT_COLLECTIBLE/);
    await assert.rejects(runScrape({ sourceId: "startup" }), /SOURCE_NOT_COLLECTIBLE/);
    await initSchema("update notice_sources set state='active' where source_id='cse'; delete from notice_private.collectors where source_id='cse';");
    await assert.rejects(runScrape({ sourceId: "cse" }), /SOURCE_NOT_COLLECTIBLE/);
    const before = await getLastRefreshMs();
    const result = await run();
    assert.equal(result.status, "no_targets"); assert.equal(collectionExitCode(result), 4);
    assert.equal(result.targets, 0); assert.equal(result.results.length, 11);
    assert.ok(result.results.every(r => r.status === "skipped"));
    assert.equal(await getLastRefreshMs(), before); assert.equal(fetcher.calls.length, 0);
    assert.match(githubSummary(result), /NO_TARGETS/);
  } finally { cse.enabled = true; fetcher.restore(); await endDb(); }
});

test("T4 empty Error.message fails; source isolation, total/partial and auxiliary failure preserve truthful counts", async () => {
  await memoryDatabase(["cse", "see"]);
  const fetcher = fixtureFetch(), original = ADAPTERS.gnuboard.fetchList;
  try {
    ADAPTERS.gnuboard.fetchList = async () => { throw new Error(""); };
    const partial = await run();
    assert.equal(partial.status, "partial_failure"); assert.equal(partial.failed, 1); assert.equal(partial.succeeded, 1);
    assert.equal(collectionExitCode(partial), 2);
    assert.equal(partial.results.find(r => r.source === "cse")!.error, "SOURCE_FETCH_FAILED");
    ADAPTERS.gnuboard.fetchList = original;
    await initSchema(`create function reject_repair() returns trigger language plpgsql as $$
      begin raise exception 'synthetic-password'; end $$;
      create trigger reject_repair before update on notices for each statement execute function reject_repair();`);
    // Both upsert UPDATE and repair fail; neither can be reported as success.
    const writeFailure = await run();
    assert.equal(writeFailure.status, "failed"); assert.equal(writeFailure.failed, 2);
    assert.ok(writeFailure.failures.includes("DATE_REPAIR_FAILED"));
    assert.ok((await getLastRefreshMs())! > 0, "repair failure must not skip cooldown update");
    await initSchema("drop trigger reject_repair on notices;");
    await initSchema(`insert into notices(id,source_id,source_name,category,title,url,external_id,published_date)
      values('see:legacy-future','see','fixture','test','old future date','https://example.invalid/old','legacy-future','2099-01-01');
      create trigger reject_repair before update on notices for each row
        when (old.id='see:legacy-future') execute function reject_repair();`);
    const repairFailure = await run();
    assert.equal(repairFailure.succeeded, 2); assert.equal(repairFailure.status, "partial_failure");
    assert.deepEqual(repairFailure.failures, ["DATE_REPAIR_FAILED"]);
    assert.equal(collectionExitCode(repairFailure), 2);
    await initSchema("drop trigger reject_repair on notices;");
    await initSchema(`create function reject_meta() returns trigger language plpgsql as $$
      begin raise exception 'synthetic-token'; end $$;
      create trigger reject_meta before update on app_meta for each row execute function reject_meta();`);
    const metadataFailure = await run();
    assert.equal(metadataFailure.succeeded, 2); assert.equal(metadataFailure.status, "partial_failure");
    assert.deepEqual(metadataFailure.failures, ["REFRESH_METADATA_FAILED"]);
    assert.equal(collectionExitCode(metadataFailure), 2);
    assert.equal(JSON.stringify(metadataFailure).includes("synthetic-token"), false);
  } finally { ADAPTERS.gnuboard.fetchList = original; fetcher.restore(); await endDb(); }
});

test("T5 readiness is read-only; missing/incomplete schema/metadata/registration fail before fetch and scheduled execution cannot issue DDL", async () => {
  await memoryDatabase(["cse"]);
  const fetcher = fixtureFetch();
  try {
    await initSchema("set default_transaction_read_only=on");
    await checkCollectionReadiness(true);
    await initSchema("set default_transaction_read_only=off");
    await rejectDdl();
    assert.equal((await run()).status, "success", "DDL tripwire must not fire during scheduled execution");
    await assert.rejects(initSchema("create table should_not_exist(x int)"), /DDL_FORBIDDEN_IN_COLLECTION/);
    assert.equal(fetcher.calls.length, 1);
  } finally { fetcher.restore(); await endDb(); }

  for (const [sql, code] of [
    ["drop table notices", "DB_SCHEMA_NOT_READY"],
    ["alter table notices drop column first_seen_at", "DB_SCHEMA_NOT_READY"],
    ["alter table notices alter column first_seen_at drop default", "DB_SCHEMA_NOT_READY"],
    ["alter table notices drop constraint notices_pkey", "DB_SCHEMA_NOT_READY"],
    ["delete from app_meta", "DB_METADATA_NOT_READY"],
    ["drop table app_meta", "DB_METADATA_NOT_READY"],
    ["alter table app_meta alter column value type timestamp without time zone", "DB_METADATA_NOT_READY"],
    ["drop table notice_private.collectors", "DB_REGISTRY_NOT_READY"],
  ]) {
    await memoryDatabase(["cse"]);
    const blocked = fixtureFetch();
    try {
      await initSchema(sql);
      await assert.rejects(run(), new RegExp(code));
      assert.equal(blocked.calls.length, 0);
    } finally { blocked.restore(); await endDb(); }
  }
  await memoryDatabase(null);
  try {
    await checkCollectionReadiness(); // PGlite-only legacy registry.
    assert.equal(await activeCollectorIds(), null);
    await assert.rejects(checkCollectionReadiness(true), /DB_REGISTRY_NOT_READY/);
  } finally { await endDb(); }
});

test("T6/T8 all 11 unchanged sources and 5 adapters parse offline, keep IDs/URLs/KST dates/dedup/first_seen_at across repeat upserts", async () => {
  assert.equal(SOURCES.length, 11); assert.equal(Object.keys(ADAPTERS).length, 5);
  for (const source of SOURCES) {
    const items = await ADAPTERS[source.platform].fetchList(source, { fetchHtml: async () => fixtureHtml(source), delay: async () => {} });
    assert.ok(items.length > 0, source.id);
    for (const item of items) {
      assert.equal(item.sourceId, source.id); assert.equal(item.externalId, "9001");
      assert.equal(item.publishedDate, "2026-01-03"); assert.equal(item.publishedAt, "2026-01-03T00:00:00+09:00");
    }
  }
  await memoryDatabase();
  const fetcher = fixtureFetch();
  try {
    const first = await run(); assert.equal(first.status, "success"); assert.equal(first.totalNew, 11); assert.equal(first.succeeded, 11);
    const before = new Map((await getNotices()).map(row => [row.id, [row.first_seen_ms, row.url, row.display_date]]));
    assert.deepEqual([...before.keys()].sort(), SOURCES.map(s => `${s.id}:9001`).sort());
    assert.equal(before.get("knu-main:9001")![1], "/go/knu-main?doc_no=9001&note_div=row");
    const second = await run(); assert.equal(second.totalNew, 0); assert.equal(second.succeeded, 11);
    for (const row of await getNotices()) assert.deepEqual([row.first_seen_ms, row.url, row.display_date], before.get(row.id));
    assert.equal(fetcher.calls.length, 22);
    const claims = await Promise.all([claimRefresh(10), claimRefresh(10)]);
    assert.ok(claims.every(c => !c.ok), "scheduled attempts retain shared manual cooldown");
  } finally { fetcher.restore(); await endDb(); }
});

test("T1/T2/T4 actual guarded CLI processes return correct exits and summaries without opening external connections", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "aichive-collection-test-"));
  try {
    const cases: [string, string[], number, string][] = [
      ["required", [], 1, "DB_URL_REQUIRED"], ["invalid", [], 1, "DB_URL_INVALID"],
      ["init-invalid", [], 1, "DB_URL_REQUIRED"], ["connect-error", [], 1, "DB_CONNECTION_FAILED"],
      ["success", ["--all"], 0, "success"], ["partial", ["--all"], 2, "partial_failure"],
      ["total", ["--all"], 1, "failed"], ["single", ["--source", "cse"], 1, "failed"],
      ["empty-message", ["--source", "cse"], 1, "SOURCE_FETCH_FAILED"],
      ["zero", ["--all"], 4, "no_targets"], ["metadata", ["--all"], 2, "REFRESH_METADATA_FAILED"],
      ["unready", ["--all"], 1, "DB_SCHEMA_NOT_READY"],
      ["success", ["--source"], 3, "CLI_ARGUMENT_INVALID"],
    ];
    for (const [index, [mode, args, exit, expected]] of cases.entries()) {
      const summary = path.join(directory, `${index}.md`);
      const result = spawnSync(process.execPath, ["--import", "tsx", "tests/scraper/cli-fixture.ts", mode, ...args], {
        encoding: "utf8", timeout: 30000,
        env: { ...process.env, DB_DRIVER: "pglite", PGLITE_DATA: "memory://", DATABASE_URL: "", DOTENV_CONFIG_PATH: path.join(directory, "no-env"), GITHUB_STEP_SUMMARY: summary },
      });
      const output = result.stdout + result.stderr;
      assert.equal(result.error, undefined, mode);
      assert.equal(result.status, exit, `${mode}: ${output}`);
      assert.match(output, new RegExp(expected), mode);
      assert.match(output, new RegExp(`TEST_SOCKET_CALLS=${mode === "connect-error" ? 1 : 0}`));
      const body = mode === "init-invalid" ? "" : await readFile(summary, "utf8");
      if (mode !== "init-invalid") assert.ok(body.includes(expected), mode);
      for (const secret of ["synthetic-password", "synthetic-token", "postgres://", "db.invalid"]) assert.equal((body + output).includes(secret), false, mode);
      if (["zero", "unready"].includes(mode) || args.length === 1 && args[0] === "--source") assert.match(output, /TEST_FIXTURE_FETCHES=0/);
      if (mode === "partial") { assert.match(body, /\| cse \| failed \|/); assert.match(body, /\| see \| success \|/); }
    }
  } finally {
    assert.equal(path.dirname(directory), path.resolve(tmpdir()));
    assert.ok(path.basename(directory).startsWith("aichive-collection-test-"));
    for (const file of await readdir(directory)) await unlink(path.join(directory, file));
    await rmdir(directory);
  }
});
