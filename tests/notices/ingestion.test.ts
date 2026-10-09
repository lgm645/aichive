import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { activeCollectorIds, claimRefresh, endDb, getNotices, initSchema } from "../../src/lib/db";
import { runScrape } from "../../src/sources/run";

test("Existing collector uses repository URLs and fixture HTML, preserves IDs/first-seen on dedup/update/failure, and stops paused/retired sources", async () => {
  process.env.DB_DRIVER = "pglite"; process.env.PGLITE_DATA = "memory://";
  const originalFetch = globalThis.fetch, fetched: string[] = [];
  let title = "한글 장학 공지", broken = false;
  globalThis.fetch = async input => {
    const url = String(input); fetched.push(url);
    assert.ok(url.startsWith("https://cse.knu.ac.kr/") || url.startsWith("https://see.knu.ac.kr/") || url.startsWith("https://home.knu.ac.kr/HOME/seeai/"));
    let html: string;
    if (url.includes("cse.knu")) html = broken ? "<table></table>" : `<table><tbody><tr><td class="td_subject"><a href="?bo_table=sub6_1_a&amp;wr_id=9001">${title}</a></td><td class="td_datetime">2026-01-03</td></tr><tr class="bo_notice"><td class="td_subject"><a href="?bo_table=sub6_1_a&amp;wr_id=9001">${title}</a></td><td class="td_datetime">2026-01-03</td></tr></tbody></table>`;
    else if (url.includes("see.knu")) html = `<table><tr><td>1</td><td><a href="?pg=vv&amp;fidx=9001&amp;gtid=notice">한글 행사(2026.12.31.) 안내</a></td><td>작성자</td><td>2026-01-03</td><td>3</td></tr></table>`;
    else html = `<table><tr><td>1</td><td><a href="/HOME/seeai/sub.htm?mode=view&amp;mv_data=${Buffer.from("idx=9001").toString("base64")}">한국어 관측 공지</a></td><td class="writer">작성자</td><td class="date"></td></tr></table>`;
    return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
  };
  try {
    await initSchema(await readFile("db/schema.sql", "utf8"));
    assert.equal(await activeCollectorIds(), null); // Legacy installation still uses the existing code registry.
    await initSchema("create schema notice_private; create table notice_sources(source_id text primary key,state text,public_url text); create table notice_private.collectors(source_id text primary key); insert into notice_sources select s,'active','http://169.254.169.254/metadata' from unnest(array['cse','see','seeai']) s; insert into notice_private.collectors select source_id from notice_sources;");
    const run = () => runScrape({ concurrent: true, delayMs: 0 });
    const first = await run(); assert.equal(first.totalNew, 3); assert.equal(first.targets, 3);
    const rows = await getNotices(); assert.equal(rows.length, 3);
    assert.deepEqual(rows.map(r => r.id).sort(), ["cse:9001", "see:9001", "seeai:9001"]);
    const before = new Map(rows.map(r => [r.id, [r.first_seen_ms, r.url]]));
    assert.equal(rows.find(r => r.id === "see:9001")!.display_date, "2026-01-03");
    title = "한글 장학 공지 수정"; assert.equal((await run()).totalNew, 0);
    for (const row of await getNotices()) assert.deepEqual([row.first_seen_ms, row.url], before.get(row.id));
    assert.equal((await getNotices()).find(r => r.id === "cse:9001")!.title, title);
    broken = true; const failure = await run(); assert.ok(failure.results.find(r => r.source === "cse")!.error); assert.equal((await getNotices()).length, 3);
    await initSchema("update notice_sources set state=case when source_id='cse' then 'paused' else 'retired' end;");
    const count = fetched.length; assert.equal((await run()).targets, 0); assert.equal(fetched.length, count); assert.equal((await getNotices()).length, 3);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    assert.equal((await claimRefresh(5)).ok, true); assert.equal((await claimRefresh(5)).ok, false);
  } finally { globalThis.fetch = originalFetch; await endDb(); }
});
