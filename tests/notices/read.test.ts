import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture } from "../auth/database-fixture";
import { sourceDTO, noticeDTO, publicFeed, type NoticeClient } from "../../src/notices/read";
import { safeHttpUrl, safeNoticeUrl } from "../../src/notices/validation";

test("Public source/list/detail/feed DTOs preserve historic state, timestamps, Korean substring search and deterministic bounded pages", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    const rpc = async (query: string, params: unknown[] = []) => (await asUser(null, tx => tx.query<{ value: any }>(query, params))).rows[0].value;
    const active = await rpc("select list_notice_sources() value"); assert.equal(active.sources.length, 11);
    assert.ok(active.sources.every((s: any) => s.state === "active"));
    for (let i = 0; i < 55; i++) await db.query("insert into notices(id,source_id,source_name,category,title,url,external_id,published_at,first_seen_at,summary,author) values ($1,'see','ignored denormalized name','학사',$2,$3,$4,$5,'2026-01-01Z','PRIVATE DEBUG','private author')",
      [`see:${String(i).padStart(2, "0")}`, `한글 장학 공지 ${i}`, i === 54 ? "javascript:alert(1)" : `https://example.invalid/${i}`, String(i), i === 54 ? null : "2026-01-02Z"]);
    const first = await rpc("select list_public_notice_feed(p_limit=>20) value"), second = await rpc("select list_public_notice_feed(p_page=>2,p_limit=>20) value");
    assert.equal(first.notices.length, 20); assert.equal(first.has_more, true); assert.equal(second.notices.length, 20);
    assert.equal(new Set([...first.notices, ...second.notices].map(n => n.notice_id)).size, 40);
    assert.equal(first.notices[0].notice_id, "see:53");
    assert.equal(first.notices[0].source.display_name, "경북대 전자공학부");
    assert.equal(noticeDTO(first.notices[0]).source.display_name, "경북대학교 전자공학부");
    const legacyMajor = { ...first.notices[0].source, display_name: "경북대 전자공학부 AI 전공" };
    assert.equal(sourceDTO(legacyMajor).display_name, "경북대학교 전자공학부 인공지능전공");
    assert.equal(sourceDTO(sourceDTO(legacyMajor)).display_name, "경북대학교 전자공학부 인공지능전공");
    assert.equal((await rpc("select list_public_notice_feed(p_query=>$1) value", ["한글 장학"])).notices.length, 50);
    assert.equal((await rpc("select list_public_notice_feed(p_source_id=>'cse') value")).notices.length, 0);
    assert.equal((await rpc("select list_public_notice_feed(p_category=>'혜택') value")).notices.length, 0);
    const absentDate = await rpc("select get_public_notice('see:54') value");
    assert.equal(absentDate.published_at, null); assert.equal(absentDate.display_at, absentDate.first_seen_at); assert.equal(absentDate.url, null);
    for (const privateKey of ["account_id", "auth_user_id", "scraped_at", "external_id", "summary", "author", "platform", "options"]) assert.equal(JSON.stringify(first).includes(privateKey), false);
    await db.exec("update notice_sources set state='paused' where source_id='see'");
    assert.equal((await rpc("select list_notice_sources() value")).sources.length, 10);
    assert.equal((await rpc("select get_notice_source('see') value")).state, "paused");
    assert.equal((await rpc("select list_public_notice_feed(p_source_id=>'see') value")).notices.length, 50);
    assert.equal(await rpc("select get_public_notice('missing') value"), null);
    for (const query of ["select list_notice_sources(0)", "select list_public_notice_feed(p_page=>10001)", "select list_public_notice_feed(p_limit=>51)"]) await assert.rejects(rpc(query), /Invalid pagination/);
  } finally { await db.close(); }
});

test("URL guards reject active/malformed schemes and preserve only exact canonical knu-main redirect; DTO allowlists drop private extras", async () => {
  const { db } = await databaseFixture();
  try {
    for (const input of ["javascript:alert(1)", "data:text/html,a", "file:///a", "ftp://example.invalid/a", "//evil.invalid/a", "https://u:p@example.invalid", "https://example.invalid\\@evil.invalid", "http://", "http://x\n/a"]) {
      assert.equal(safeHttpUrl(input), null);
      assert.equal((await db.query<{ value: string | null }>("select notice_private.safe_http_url($1) value", [input])).rows[0].value, null);
    }
    const legacy = "/go/knu-main?doc_no=123&note_div=row";
    assert.equal(safeNoticeUrl(legacy, "knu-main"), legacy); assert.equal(safeNoticeUrl(legacy, "see"), null);
    assert.equal((await db.query<{ value: string }>("select notice_private.safe_notice_url($1,'knu-main') value", [legacy])).rows[0].value, legacy);
    for (const bad of [legacy + "&url=http://127.0.0.1/", "/go/knu-main?doc_no=1&note_div=javascript:x", "/go/knu-main?doc_no=../&note_div=row"]) assert.equal(safeNoticeUrl(bad, "knu-main"), null);
    const s = { source_id: "see", display_name: "<img onerror=x>", public_url: "https://example.invalid/a?b=1&c=2", description: "설명", category: "학사", state: "active", secret: "hidden" };
    assert.equal(sourceDTO(s).display_name, s.display_name); assert.equal("secret" in sourceDTO(s), false);
    const n = { notice_id: "see:1", source: s, title: "<script>x</script>", category: "학사", url: "data:text/html,x", published_at: null, first_seen_at: "2026-01-01Z", display_at: "2026-01-01Z", has_attachment: false, is_fixed: false, account_id: "hidden" };
    assert.equal(noticeDTO(n).title, n.title); assert.equal(noticeDTO(n).url, null); assert.equal("account_id" in noticeDTO(n), false);
    const client = { rpc: async () => ({ data: null, error: { code: "XX000", message: "secret diagnostics" } }) } as unknown as NoticeClient;
    await assert.rejects(publicFeed(client), error => error instanceof Error && error.message === "unavailable");
    await assert.rejects(publicFeed(client, { page: "Infinity" }), /invalid_input/);
  } finally { await db.close(); }
});
