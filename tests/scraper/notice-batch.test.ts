import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { databaseFixture } from "../auth/database-fixture";
import { batchListUrls, boundedBatchFetch, collectAllOnce } from "../../scripts/collect-all-once";

const sha = "a".repeat(40);
const env = {
  EXPECTED_SHA: sha, GITHUB_SHA: sha, GITHUB_REF: "refs/heads/main",
  GITHUB_RUN_ATTEMPT: "1", POLICY_APPROVED: "true",
  DB_DRIVER: "postgres", PG_POOL_MAX: "1",
  DATABASE_URL: "postgresql://aichive_notice_collect_haksa.hxxlyxcgkioadpqzdgnj:synthetic%40only@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres",
};
const migrationName = "20261026235840_notice_collect_batch.sql";

test("All eleven pinned sources map to one and only one first-list page", () => {
  const urls = batchListUrls();
  assert.equal(urls.length, 11);
  assert.equal(new Set(urls).size, 11);
  assert.ok(urls.includes("https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42&pageIndex=1"));
  assert.ok(urls.includes("https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/list.action?bbs_cde=1&menu_idx=67&pageIndex=1"));
  assert.ok(urls.includes("https://home.knu.ac.kr/HOME/seeai/sub.htm?nav_code=see1667180581"));
  for (const url of urls) {
    assert.equal(new URL(url).protocol, "https:");
    assert.ok(!url.includes("pageIndex=2"));
    assert.ok(!url.includes("mode=view"));
  }
});

test("Batch HTTP guard disallows arbitrary GET, redirects, POST and fourth retry", async () => {
  let calls = 0;
  const urls = batchListUrls();
  const first = urls.find(u => u.includes("cse.knu.ac.kr"))!;
  const fetcher = boundedBatchFetch(async (_input, init) => {
    calls++;
    assert.equal(init?.redirect, "error");
    return new Response("fixture");
  }, urls, async () => {});
  for (const input of [first.replace("page=1", "page=2"), "https://example.invalid/", urls[0] + "&detail=1"]) {
    await assert.rejects(fetcher(input), /COLLECTOR_BATCH_HTTP_SCOPE_INVALID/);
  }
  await assert.rejects(fetcher(first, { method: "POST" }), /COLLECTOR_BATCH_HTTP_SCOPE_INVALID/);
  for (let i = 0; i < 3; i++) await fetcher(first, { redirect: "follow" });
  await assert.rejects(fetcher(first), /COLLECTOR_BATCH_HTTP_LIMIT/);
  assert.equal(calls, 3);
});

test("Exact-revision/role validation precedes check and batch; absent diagnostic mode is read-only", async () => {
  const original = globalThis.fetch;
  const events: string[] = [];
  const io = {
    identity: async () => { events.push("identity"); },
    check: async () => { events.push("check"); return 0; },
    scope: async () => { events.push("scope"); },
    collect: async (args: string[]) => { assert.deepEqual(args, ["--all"]); events.push("collect"); return 0; },
  };
  assert.equal(await collectAllOnce({ ...env, COLLECTOR_DIAGNOSTIC_ONLY: "true" }, io), 0);
  assert.deepEqual(events, ["identity", "check", "scope"]);
  events.length = 0;
  assert.equal(await collectAllOnce({ ...env }, io), 0); // omitted mode must be read-only
  assert.deepEqual(events, ["identity", "check", "scope"]);
  assert.equal(globalThis.fetch, original);
  events.length = 0;
  assert.equal(await collectAllOnce({ ...env, COLLECTOR_DIAGNOSTIC_ONLY: "false" }, io), 0);
  assert.deepEqual(events, ["identity", "check", "scope", "collect"]);
  assert.equal(globalThis.fetch, original);
  events.length = 0;
  assert.equal(await collectAllOnce({ ...env, GITHUB_RUN_ATTEMPT: "2" }, io), 1);
  assert.deepEqual(events, []);
  assert.equal(globalThis.fetch, original);
});

test("Forward collector RLS allows eleven source IDs but no private data, DELETE, or ID reassignment", async () => {
  const { db, migrations } = await databaseFixture({ applyMigrations: false });
  try {
    for (const migration of migrations.filter(m => m.name < migrationName)) await db.exec(migration.sql);
    const prior = ((await db.query("select count(*)::int as n from public.notices")).rows[0] as { n: number }).n;
    const sql = await readFile("supabase/migrations/" + migrationName, "utf8");
    await db.exec(sql);
    assert.equal(((await db.query("select count(*)::int as n from pg_policies where policyname like 'aichive_batch_%'")).rows[0] as { n: number }).n, 5);
    assert.equal(((await db.query("select count(*)::int as n from public.notices")).rows[0] as { n: number }).n, prior);
    const scoped = await db.query("select qual from pg_policies where policyname='aichive_batch_source_read'");
    assert.equal(scoped.rows.length, 1);
    for (const sourceId of ["aic", "cse", "knu-main", "knussw", "kosaf", "library", "see", "seeai", "startup", "volunteer"])
      assert.ok(String((scoped.rows[0] as { qual: string }).qual).includes(sourceId), sourceId);
    await db.exec("set session authorization aichive_notice_collect_haksa");
    const denied = (error: unknown) => (error as { code?: string }).code === "42501";
    for (const query of [
      "select id from auth.users",
      "select account_id from notice_private.subscriptions",
      "delete from public.notices",
      "update public.notices set first_seen_at=now()",
      "update public.notices set source_id='outside'",
      "update public.notices set id='outside'",
    ]) await assert.rejects(db.query(query), denied);
    await db.query("insert into public.notices (id,source_id,source_name,category,title,url,external_id) values ('cse:batch-test','cse','CSE','소식','fixture','https://cse.knu.ac.kr/','batch-test')");
    const inserted = await db.query("select id,first_seen_at from public.notices where id='cse:batch-test'");
    assert.equal(inserted.rows.length, 1);
    await db.query("update public.notices set title='updated' where id='cse:batch-test'");
    const revised = await db.query("select id,first_seen_at from public.notices where id='cse:batch-test'");
    assert.deepEqual(revised.rows, inserted.rows);
    await assert.rejects(db.query("insert into public.notices (id,source_id,source_name,category,title,url,external_id) values ('other:x','other','other','x','x','https://example.invalid','x')"), denied);
  } finally { await db.close(); }
});

test("Workflow is manual, diagnostic-default, source-limited, and keeps secret out of install step", async () => {
  const text = await readFile(".github/workflows/notice-all-once.yml", "utf8");
  assert.match(text, /workflow_dispatch:/);
  assert.doesNotMatch(text, /^\s+(schedule|push|pull_request|pull_request_target):/m);
  assert.match(text, /if: github.ref == 'refs\/heads\/main' && inputs.policy_approved/);
  assert.match(text, /cancel-in-progress: false/);
  assert.match(text, /default: true/);
  assert.match(text, /npx --no-install tsx scripts\/collect-all-once.ts/);
  assert.ok(text.indexOf("DATABASE_URL:") > text.indexOf("- name: Verify role"));
  assert.equal((text.match(/secrets\./g) ?? []).length, 1);
  assert.match(text, /secrets\.AICHIVE_NOTICE_COLLECTOR_DATABASE_URL/);
});
