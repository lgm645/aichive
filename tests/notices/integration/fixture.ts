import assert from "node:assert/strict";
import { qnaFixtures } from "../../qna/integration/fixture";
import { endDb } from "../../../src/lib/db";
import { runScrape } from "../../../src/sources/run";
import { createClient } from "@supabase/supabase-js";
import { requireAccount } from "../../../src/auth/account";

// Reuse the existing synthetic confirmed-account/local-stack harness only.
// No application notice module depends on Q&A. Mutated metadata is restored;
// cleanup deletes only IDs and requests owned by this generated fixture.
export async function noticeFixtures() {
  const f = await qnaFixtures(), { sql, target, tag } = f;
  const sources = await sql`select * from public.notice_sources order by source_id`;
  const defaults = await sql`select source_id from notice_private.default_sources order by source_id`;
  const meta = await sql`select * from app_meta order by key`;
  const noticeIds = new Set<string>(), requestIds = new Set<string>(), newSources = new Set<string>();
  const extraProviderIds = new Set<string>();
  const cleanup = async () => {
    await endDb();
    try {
      await sql.begin(async tx => {
        await tx`delete from notice_private.source_audit where actor_id=any(${f.users.map(u => u.account_id)}::uuid[]) or subject=any(${[...requestIds]}::text[]) or reason like ${"%" + tag + "%"}`;
        await tx`delete from notice_private.source_requests where request_id=any(${[...requestIds]}::uuid[]) or requester_id=any(${f.users.map(u => u.account_id)}::uuid[])`;
        await tx`delete from notices where id=any(${[...noticeIds]}::text[])`;
        await tx`delete from notice_private.subscriptions where account_id=any(${f.users.map(u => u.account_id)}::uuid[]) and source_id=any(${[...newSources]}::text[])`;
        await tx`delete from notice_private.default_sources`;
        for (const row of defaults) await tx`insert into notice_private.default_sources values(${row.source_id})`;
        for (const row of sources) await tx`update notice_sources set display_name=${row.display_name},public_url=${row.public_url},description=${row.description},category=${row.category},state=${row.state},display_order=${row.display_order} where source_id=${row.source_id}`;
        for (const id of newSources) { await tx`delete from notice_private.collectors where source_id=${id}`; await tx`delete from notice_sources where source_id=${id}`; }
        for (const row of meta) await tx`update app_meta set value=${row.value} where key=${row.key}`;
      });
      assert.deepEqual(await sql`select * from notice_sources order by source_id`, sources);
      console.log("PASS notice fixture rows removed and pre-existing source/default/refresh metadata restored");
    } finally {
      try { await f.cleanup(); }
      finally { for (const id of extraProviderIds) { const r = await f.admin.auth.admin.deleteUser(id); assert.ok(!r.error || r.error.code === "user_not_found"); } }
    }
  };
  const seed = async (count = 31, changed = false, failed = false) => {
    process.env.DB_DRIVER = "postgres"; process.env.DATABASE_URL = target.database;
    const planned = ["see", "seeai", "cse"].flatMap(source => Array.from({ length: count }, (_, i) => `${source}:${Number.parseInt(tag.slice(0, 6), 16) * 100 + i + 1}`));
    const added = planned.filter(id => !noticeIds.has(id));
    assert.equal((await sql`select id from notices where id=any(${added}::text[])`).length, 0, "Never overwrite a pre-existing notice fixture identity");
    for (const id of added) noticeIds.add(id);
    await sql`update notice_sources set state=case when source_id=any(${["see", "seeai", "cse"]}::text[]) then 'active' else 'paused' end`;
    const originalFetch = globalThis.fetch; let fetched = 0;
    const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    globalThis.fetch = async input => {
      const url = String(input); assert.ok(/^https:\/\/(cse\.knu\.ac\.kr\/|see\.knu\.ac\.kr\/|home\.knu\.ac\.kr\/HOME\/seeai\/)/.test(url)); fetched++;
      const source = url.includes("cse.knu") ? "cse" : url.includes("see.knu") ? "see" : "seeai";
      if (failed && source === "cse") return new Response("<table></table>");
      let html = "<table><tbody>";
      for (let i = 1; i <= count; i++) {
        const id = String(Number.parseInt(tag.slice(0, 6), 16) * 100 + i);
        const title = i === 1 ? `${changed ? "수정 " : ""}한글 ${tag} <script>window.__notice_xss=1</script> <img src=x onerror=\"window.__notice_xss=2\"> & <broken <b` : `한국어 장학 ${tag} ${i}`;
        if (source === "cse") html += `<tr><td class="td_subject"><a class="bo_cate_link">학사</a><a href="?bo_table=sub6_1_a&amp;wr_id=${id}">${escape(title)}</a></td><td class="td_datetime">2026-01-03</td></tr>`;
        else if (source === "see") html += `<tr><td>${i}</td><td><a href="?pg=vv&amp;fidx=${id}&amp;gtid=notice"><span>학사</span>${escape(title)}</a></td><td>fixture</td><td>2026-01-03</td><td>5</td></tr>`;
        else html += `<tr><td>${i}</td><td><a href="/HOME/seeai/sub.htm?mode=view&amp;mv_data=${Buffer.from("idx=" + id).toString("base64")}">${escape(title)}</a></td><td class="writer">fixture</td><td class="date">${i === 1 ? "" : "2026-01-03"}</td></tr>`;
      }
      // Duplicate one parsed identity within a batch as pinned/nonpinned variants.
      html += html.slice(html.indexOf("<tr>"), html.indexOf("</tr>") + 5) + "</tbody></table>";
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    };
    try { const result = await runScrape({ concurrent: true, delayMs: 0 }); assert.equal(result.targets, 3); assert.equal(fetched, 3); return result; }
    finally { globalThis.fetch = originalFetch; }
  };
  const seedIdentifiers = async () => {
    const prefix = `opaque-${tag}`, nfc = `${prefix}-가`, nfd = `${prefix}-가`, long = `${prefix}-long`;
    const entries = [[nfc, "NFC exact source"], [nfd, "NFD exact source"], [long, "LongNoticeSource".repeat(8)],
      [`${prefix}:colon`, "Colon source"], [`${prefix}:literal%`, "Percent source"], [`${prefix}:literal%2F`, "Percent representation source"], [`${prefix}:a/b`, "Slash source"]]
      .map(([id, name], i) => ({ id, name, noticeId: `${id}:fixture`, title: `Opaque notice ${i} ${tag}` }));
    for (const [i, entry] of entries.entries()) {
      assert.equal((await sql`select source_id from notice_sources where source_id=${entry.id}`).length, 0);
      await sql`insert into notice_sources(source_id,display_name,category,state,display_order) values(${entry.id},${entry.name},'학사',${i < 3 ? "active" : "retired"},${-100 + i})`;
      newSources.add(entry.id);
      // Test-only attestation for synthetic RPC fixtures; never a crawler config/target.
      if (i < 3) await sql`insert into notice_private.collectors(source_id) values(${entry.id})`;
      await sql`insert into notices(id,source_id,source_name,category,title,url,external_id) values(${entry.noticeId},${entry.id},'fixture','학사',${entry.title},'https://example.invalid/opaque',${entry.noticeId})`;
      noticeIds.add(entry.noticeId);
    }
    return { nfc, nfd, long, entries };
  };
  const seedDefaults = async () => {
    const ascii = `${tag}-A`, second = `${tag}-B`, comma = `${ascii},${second}`, astral = `${tag}-` + "😀".repeat(65);
    const percent = `${tag}-%2F`, inactive = `${tag}-inactive`, unregistered = `${tag}-unregistered`;
    const entries = [ascii, second, comma, astral, percent, inactive, unregistered];
    for (const [i, id] of entries.entries()) {
      assert.equal((await sql`select source_id from notice_sources where source_id=${id}`).length, 0);
      await sql`insert into notice_sources(source_id,display_name,category,state,display_order) values(${id},${["ASCII A", "ASCII B", "Comma source", "Emoji source", "Percent source", "Inactive source", "Unregistered source"][i]},'학사',${id === inactive ? "paused" : "active"},${-300 + i})`;
      newSources.add(id);
      if (id !== unregistered) await sql`insert into notice_private.collectors(source_id) values(${id})`;
    }
    assert.equal(Array.from(astral).length, 78); assert.equal(astral.length, 143);
    return { ascii, second, comma, astral, percent, inactive, unregistered };
  };
  const newDefaultAccount = async () => {
    const email = `notice-default-${tag}-${extraProviderIds.size}@example.invalid`;
    const r = await f.admin.auth.admin.createUser({ email, password: f.password, email_confirm: true });
    assert.ok(r.data.user && !r.error); extraProviderIds.add(r.data.user.id);
    const client = createClient(target.url, target.key, { auth: { persistSession: false, autoRefreshToken: false } });
    assert.equal((await client.auth.signInWithPassword({ email, password: f.password })).error, null);
    const account = await requireAccount(client);
    const user = { id: r.data.user.id, account_id: account.account_id, email, nickname: `new_${tag}`, client };
    f.users.push(user); return user;
  };
  const seedCatalog = async (count = 107) => {
    const entries = Array.from({ length: count }, (_, i) => {
      const id = i === 50 ? `${tag}-catalog,A` : i === 51 ? `${tag}-` + "🐱".repeat(65)
        : i === 53 ? `${tag}-catalog-가` : i === 54 ? `${tag}-catalog-가` : `${tag}-catalog-${String(i).padStart(3, "0")}`;
      const name = i === 50 ? "한국어 장학 출처" : i === 51 ? "LongSourceName".repeat(8)
        : i === 52 ? '<img src=x onerror="window.__notice_xss=9">' : `Catalog fixture ${i}`;
      return { id, name };
    });
    const inactive = `${tag}-catalog-inactive`;
    for (const [i, entry] of [...entries, { id: inactive, name: "Inactive catalog fixture" }].entries()) {
      assert.equal((await sql`select source_id from notice_sources where source_id=${entry.id}`).length, 0);
      await sql`insert into notice_sources(source_id,display_name,category,state,display_order) values(${entry.id},${entry.name},'학사',${entry.id === inactive ? "paused" : "active"},${-1000 + i})`;
      newSources.add(entry.id);
      await sql`insert into notice_private.collectors(source_id) values(${entry.id})`;
    }
    return { entries, inactive };
  };
  return { ...f, seed, seedIdentifiers, seedDefaults, seedCatalog, newDefaultAccount, noticeIds, requestIds, newSources, cleanup };
}
