import {freshAdminForm,freshAdminRPC} from '../../auth/admin-form-fixture';
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { noticeFixtures } from "./fixture";
import { myFeed } from "../../../src/notices/feed";
import { publicFeed, listSources, noticeDetail, sourceDetail } from "../../../src/notices/read";
import { myCatalog, mySource, setSubscription } from "../../../src/notices/subscriptions";
import { createRequest, cancelRequest, sourceRequests } from "../../../src/notices/requests";
import { getDefaults, reviewRequest, manageSource, setDefaults } from "../../../src/notices/management";
import { requireAccount } from "../../../src/auth/account";
import { defaultSourceCatalog } from "../../../src/notices/default-catalog";

async function run() {
  const f = await noticeFixtures(), { users: [a, b, u, w], sql, anon, tag } = f;
  let groups = 0, touches = 0;
  const server = createServer((_, response) => { touches++; response.end("unexpected fetch"); });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address(); assert.ok(address && typeof address !== "string");
  const candidate = `http://127.0.0.1:${address.port}/private-${tag}`;
  const pass = (name: string) => { groups++; console.log("PASS actual notice provider: " + name); };
  try {
    assert.equal((await listSources(anon)).sources.length, 11);
    for (const user of [a, b, u, w]) assert.equal((await myCatalog(user.client, { view: "subscribed" })).sources.length, 4);
    for (const user of [a, b]) for (const source of ["knu-main", "knu-haksa", "see", "seeai"]) await setSubscription(user.client, { source_id: source, subscribed: false });
    await setSubscription(a.client, { source_id: "see", subscribed: true }); await setSubscription(a.client, { source_id: "seeai", subscribed: true }); await setSubscription(b.client, { source_id: "cse", subscribed: true });
    const first = await f.seed(); assert.equal(first.totalNew, 93);
    const before = await sql`select id,url,first_seen_at from notices where id=any(${[...f.noticeIds]}::text[]) order by id`;
    assert.equal((await f.seed(31, true)).totalNew, 0);
    assert.deepEqual(await sql`select id,url,first_seen_at from notices where id=any(${[...f.noticeIds]}::text[]) order by id`, before);
    const failed = await f.seed(31, true, true); assert.ok(failed.results.find(r => r.source === "cse")!.error);
    assert.equal((await sql`select count(*)::int n from notices where id=any(${[...f.noticeIds]}::text[])`)[0].n, 93);
    pass("actual legacy driver/adapters ingest 93 Korean fixture rows over three sources, batch dedup/re-crawl/title update preserve every ID/link/first_seen and parser failure preserves stored rows; no upstream requests");

    const a1 = await myFeed(a.client), a2 = await myFeed(a.client, { page: 2 }), bf = await myFeed(b.client);
    assert.equal(a1.notices.length, 50); assert.equal(a2.notices.length, 12); assert.equal(new Set([...a1.notices, ...a2.notices].map(n => n.notice_id)).size, 62);
    assert.ok([...a1.notices, ...a2.notices].every(n => ["see", "seeai"].includes(n.source.source_id))); assert.ok(bf.notices.every(n => n.source.source_id === "cse")); assert.equal(bf.notices.length, 31);
    assert.equal((await myFeed(a.client, { source: "cse" })).notices.length, 0);
    assert.equal((await myFeed(a.client, { source: "see", category: "학사", q: "한국어 장학 " + tag, page: 1 })).notices.length, 30);
    assert.equal((await publicFeed(anon, { q: "한국어 장학 " + tag })).notices.length, 50);
    const missing = [...a1.notices, ...a2.notices].find(n => !n.published_at)!; assert.ok(missing); assert.equal(missing.display_at, missing.first_seen_at);
    const payload = JSON.stringify(a1); for (const user of f.users) for (const value of [user.id, user.account_id, user.email, user.nickname]) assert.equal(payload.includes(value), false);
    pass("actual caller A/C versus B SQL filtering, 50/12 disjoint stable pages, NFC literal Korean search/source/category and observation fallback; public all feed and explicit DTO privacy");

    const repeated = await Promise.all(Array.from({ length: 12 }, () => a.client.rpc("set_my_notice_subscription", { p_source_id: "cse", p_subscribed: true }))); assert.ok(repeated.every(r => !r.error));
    assert.equal((await sql`select count(*)::int n from notice_private.subscriptions where account_id=${a.account_id} and source_id='cse'`)[0].n, 1);
    const mixed = await Promise.all(Array.from({ length: 12 }, (_, i) => a.client.rpc("set_my_notice_subscription", { p_source_id: "cse", p_subscribed: i % 2 === 0 }))); assert.ok(mixed.every(r => !r.error));
    await setSubscription(a.client, { source_id: "cse", subscribed: true }); await setSubscription(a.client, { source_id: "see", subscribed: false });
    assert.deepEqual([...new Set((await myFeed(a.client)).notices.map(n => n.source.source_id))].sort(), ["cse", "seeai"]);
    for (const source of ["cse", "seeai"]) { await setSubscription(a.client, { source_id: source, subscribed: false }); await setSubscription(a.client, { source_id: source, subscribed: false }); }
    assert.equal((await myFeed(a.client)).has_subscriptions, false); assert.equal((await myFeed(b.client)).notices.length, 31);
    for (const client of [anon, a.client, b.client]) {
      for (const table of ["notice_sources", "notices", "app_meta"]) assert.ok((await client.from(table).select("*")).error);
      assert.ok((await client.schema("notice_private").from("subscriptions").select("*")).error);
      assert.ok((await client.rpc("set_my_notice_subscription", { p_source_id: "cse", p_subscribed: true, p_account_id: b.account_id })).error);
    }
    await assert.rejects(myFeed(anon), /unauthenticated/);
    await assert.rejects(setSubscription(a.client, { source_id: "cse", subscribed: true, account_id: b.account_id }), /invalid_input/);
    pass("12 independent duplicate and 12 mixed RPC races converge with one unique row and no ordinary error; repeated unsubscribe/empty state; raw PostgREST/private-schema/forged account bypass deny");

    await assert.rejects(createRequest(u.client, { name: "x", url: candidate, reason: "need" }), /verification_required/);
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${a.account_id}`;
    await sql`insert into auth_private.account_capabilities values(${u.account_id},'notice_source_manager')`;
    const r = await createRequest(a.client, { name: `새 공지 ${tag}`, url: candidate, reason: "추가 이유\n한국어", notes: "참고" }); f.requestIds.add(r.request_id);
    await assert.rejects(cancelRequest(b.client, { request_id: r.request_id }), /not_found/);
    const metadata = await createRequest(a.client, { name: `참고 ${tag}`, url: `http://169.254.169.254/latest/${tag}`, reason: "참고 후보" }); f.requestIds.add(metadata.request_id);
    for (const url of ["file:///etc/passwd", "ftp://example.invalid/a"]) await assert.rejects(createRequest(a.client, { name: "x", url, reason: "need" }), /invalid_input/);
    await assert.rejects(createRequest(a.client, { name: "duplicate", url: candidate + "#x", reason: "need" }), /duplicate_request/);
    await assert.rejects(reviewRequest(b.client, {...await freshAdminForm(b.client,'review_notice_source_request',{p_request_id:r.request_id}), request_id: r.request_id, state: "planned", public_reason: "plan" }), /forbidden/);
    await reviewRequest(u.client, {...await freshAdminForm(u.client,'review_notice_source_request',{p_request_id:r.request_id}), request_id: r.request_id, state: "planned", public_reason: `검토 ${tag}` }); await cancelRequest(a.client, { request_id: r.request_id });
    assert.equal((await sourceRequests(u.client, 1, true)).requests.find(item => item.request_id === r.request_id)!.state, "planned");
    await reviewRequest(u.client, {...await freshAdminForm(u.client,'review_notice_source_request',{p_source_id:"cse",p_request_id:r.request_id}), request_id: r.request_id, state: "supported", source_id: "cse", public_reason: `등록 ${tag}` });
    assert.equal((await myCatalog(a.client, { view: "subscribed" })).sources.length, 0);
    await reviewRequest(u.client, {...await freshAdminForm(u.client,'review_notice_source_request',{p_request_id:metadata.request_id}), request_id: metadata.request_id, state: "rejected", public_reason: `접근 검토 반려 ${tag}` });
    await manageSource(u.client, {...await freshAdminForm(u.client,'manage_notice_source',{p_source_id:"cse"}), source_id: "cse", display_name: `한국어 <img src=x onerror="window.__notice_xss=3"> ${tag}`, public_url: candidate, description: "<script>window.__notice_xss=4</script>", category: "학사", state: "paused", reason: `정비 ${tag}` });
    await assert.rejects(setSubscription(a.client, { source_id: "cse", subscribed: true }), /invalid_input/);
    assert.equal((await myFeed(b.client)).notices[0].source.state, "paused");
    await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: ["seeai"], reason: `신규 세트 ${tag}` }); assert.equal((await myCatalog(w.client, { view: "subscribed" })).sources.length, 4);
    assert.equal(touches, 0);
    pass("actual verified metadata-only requests, capability review/rejection/support, planned cancellation, no auto-subscribe, private identity, paused history/default preservation and zero loopback sentinel fetches; file/FTP deny");

    const ids = await f.seedIdentifiers(), pair = [ids.nfc, ids.nfd];
    const direct = async (client: typeof a.client, name: string, args: Record<string, unknown>) => {
      const result = await freshAdminRPC(client,name,args); assert.equal(result.error, null); return result.data;
    };
    const owned = async () => (await sql`select source_id from notice_private.subscriptions where account_id=${a.account_id} and source_id=any(${pair}::text[]) order by source_id`).map(r => r.source_id).sort();
    for (const id of pair) {
      assert.equal((await sourceDetail(anon, id)).source_id, id); assert.equal((await mySource(a.client, id)).source_id, id);
      assert.equal((await direct(anon, "get_notice_source", { p_source_id: id })).source_id, id);
      assert.equal((await direct(a.client, "get_my_notice_source", { p_source_id: id })).source_id, id);
      await direct(a.client, "set_my_notice_subscription", { p_source_id: id, p_subscribed: true }); assert.deepEqual(await owned(), [id]);
      assert.deepEqual((await myFeed(a.client, { source: id })).notices.map(n => n.source.source_id), [id]);
      await direct(a.client, "set_my_notice_subscription", { p_source_id: id, p_subscribed: false }); assert.deepEqual(await owned(), []);
      await setSubscription(a.client, { source_id: id, subscribed: true }); assert.deepEqual(await owned(), [id]);
      await setSubscription(a.client, { source_id: id, subscribed: false });
    }
    for (const id of pair) await setSubscription(a.client, { source_id: id, subscribed: true });
    assert.deepEqual(await owned(), [...pair].sort());
    for (const id of pair) assert.deepEqual((await direct(a.client, "list_my_notice_feed", { p_source_id: id })).notices.map((n: any) => n.source.source_id), [id]);
    assert.equal((await myFeed(b.client, { source: ids.nfd })).notices.length, 0);
    await setSubscription(a.client, { source_id: ids.nfd, subscribed: false }); assert.deepEqual(await owned(), [ids.nfc]);
    await setSubscription(a.client, { source_id: ids.nfc, subscribed: false });
    const nfcBefore = (await sql`select * from notice_sources where source_id=${ids.nfc}`)[0];
    const manageArgs = { p_source_id: ids.nfd, p_display_name: "NFD direct RPC source", p_public_url: null, p_description: "", p_category: "학사", p_state: "paused", p_reason: `exact ${tag}` };
    assert.equal((await direct(u.client, "manage_notice_source", manageArgs)).source_id, ids.nfd);
    assert.deepEqual((await sql`select * from notice_sources where source_id=${ids.nfc}`)[0], nfcBefore);
    assert.equal((await manageSource(u.client, {...await freshAdminForm(u.client,'manage_notice_source',{p_source_id:ids.nfd}), source_id: ids.nfd, display_name: "NFD service source", public_url: null, description: "", category: "학사", state: "active", reason: `exact ${tag}` })).source_id, ids.nfd);
    assert.deepEqual((await sql`select * from notice_sources where source_id=${ids.nfc}`)[0], nfcBefore);
    assert.deepEqual((await direct(u.client, "set_notice_default_sources", { p_source_ids: pair, p_reason: `exact ${tag}` })).sort(), [...pair].sort());
    assert.deepEqual((await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: pair, reason: `exact ${tag}` })).sort(), [...pair].sort());
    const exactRequest = await createRequest(a.client, { name: `Exact source ${tag}`, url: candidate + "/exact", reason: "exact link" }); f.requestIds.add(exactRequest.request_id);
    await reviewRequest(u.client, {...await freshAdminForm(u.client,'review_notice_source_request',{p_request_id:exactRequest.request_id}), request_id: exactRequest.request_id, state: "planned", public_reason: `exact ${tag}` });
    const linked = await reviewRequest(u.client, {...await freshAdminForm(u.client,'review_notice_source_request',{p_source_id:ids.nfd,p_request_id:exactRequest.request_id}), request_id: exactRequest.request_id, state: "supported", source_id: ids.nfd, public_reason: `exact ${tag}` });
    assert.equal(linked.source_id, ids.nfd); assert.equal((await sql`select source_id from notice_private.source_requests where request_id=${exactRequest.request_id}`)[0].source_id, ids.nfd);
    await assert.rejects(manageSource(b.client, {...await freshAdminForm(b.client,'manage_notice_source',{p_source_id:ids.nfd}), source_id: ids.nfd }), /forbidden/);
    pass("distinct NFC/NFD source reads/subscriptions/unsubscribe/SQL feed filters via direct PostgREST RPC and services; DB rows coexist, other account denied, NFD manager state/defaults/request link preserve NFC exactly");

    const special = await f.seedDefaults();
    const storedDefaults = async () => (await sql`select source_id from notice_private.default_sources order by source_id`).map(r => r.source_id).sort();
    const existing = [a, b, u, w].map(user => user.account_id);
    const beforeSettings = await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${existing}::uuid[]) order by account_id,source_id`;
    for (const selected of [[special.ascii], [special.comma], [special.ascii, special.comma], pair, [special.astral], [special.percent], []]) {
      const expected = [...selected].sort();
      assert.deepEqual((await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: selected, reason: `N1 N2 ${tag}` })).sort(), expected);
      assert.deepEqual((await getDefaults(u.client)).sort(), expected); assert.deepEqual(await storedDefaults(), expected);
      assert.deepEqual((await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: await getDefaults(u.client), reason: `reason-only ${tag}` })).sort(), expected);
      if (selected.includes(special.comma) || selected.includes(special.astral) || selected.includes(ids.nfd)) {
        const fresh = await f.newDefaultAccount();
        const ownDefaults = async () => (await sql`select source_id from notice_private.subscriptions where account_id=${fresh.account_id} order by source_id`).map(r => r.source_id).sort();
        assert.deepEqual(await ownDefaults(), expected); await requireAccount(fresh.client); assert.deepEqual(await ownDefaults(), expected);
        assert.equal((await sql`select count(*)::int n from notice_private.subscription_initializations where account_id=${fresh.account_id}`)[0].n, 1);
      }
      for (const user of [a, b, u, w]) await requireAccount(user.client);
      assert.deepEqual(await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${existing}::uuid[]) order by account_id,source_id`, beforeSettings);
    }
    pass("N1/N2 exact ASCII/comma/multiple/NFC-NFD/78-code-point emoji/literal-percent/empty defaults response+read+reason-only DB round trips; four new accounts initialize the exact set once and existing accounts never backfill");

    const unchangedDefaults = await storedDefaults();
    for (const selected of [[special.comma, special.comma], [`unknown-${tag}`], [special.inactive], [special.unregistered], ["😀".repeat(129)], ["bad\nID"], Array.from({ length: 51 }, (_, i) => `${tag}-${i}`)]) {
      await assert.rejects(setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: selected, reason: `denied ${tag}` }), /invalid_input/);
      assert.ok((await freshAdminRPC(b.client,"set_notice_default_sources",{ p_source_ids: selected, p_reason: `denied ${tag}` })).error);
      assert.deepEqual(await storedDefaults(), unchangedDefaults);
    }
    for (const client of [anon, b.client]) {
      assert.ok((await client.rpc("get_notice_default_sources")).error);
      assert.ok((await freshAdminRPC(client,"set_notice_default_sources",{ p_source_ids: [special.comma], p_reason: `denied ${tag}` })).error);
    }
    const tables = await sql`select c.oid,c.relrowsecurity,n.nspname||'.'||c.relname as name from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and (n.nspname='notice_private' or n.nspname='public' and c.relname in ('notices','notice_sources','app_meta'))`;
    assert.deepEqual(tables.map(t=>t.name).sort(),[
      'notice_private.collection_health','notice_private.collection_hosts','notice_private.collectors','notice_private.default_sources',
      'notice_private.settings','notice_private.source_audit','notice_private.source_requests','notice_private.subscription_initializations',
      'notice_private.subscriptions','notice_private.write_windows','public.app_meta','public.notice_sources','public.notices'].sort());
    assert.ok(tables.every(r => r.relrowsecurity));
    for (const table of tables) for (const role of ["anon", "authenticated"]) assert.equal((await sql`select has_table_privilege(${role},${table.oid}::oid,'SELECT,INSERT,UPDATE,DELETE') allowed`)[0].allowed, false);
    const definers = await sql`select p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.prosecdef and (n.nspname='notice_private' or n.nspname='public' and p.proname like '%notice%')`;
    assert.ok(definers.length > 0); assert.ok(definers.every(r => r.proconfig?.includes('search_path=""')));
    const helpers = await sql`select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='notice_private'`;
    for (const helper of helpers) for (const role of ["anon", "authenticated"]) assert.equal((await sql`select has_function_privilege(${role},${helper.oid}::oid,'EXECUTE') allowed`)[0].allowed, false);
    const ledger = await sql`select version from supabase_migrations.schema_migrations order by version`;
    const versions = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort().map(n => n.split("_")[0]);
    // The separately generated Issue 28 stack has one known test-only notice bootstrap.
    if (process.env.AUTH_TEST_STACK) versions.unshift("202610060000");
    assert.deepEqual(ledger.map(r => r.version), versions);
    pass("default duplicates/unknown/inactive/unregistered/over-limit/invalid/excess selections deny without mutations; guest/member direct default RPCs deny; exact 13 RLS tables/no raw grants, empty definer search paths/no helper grants and canonical forward-migration ledger");

    const catalog = await f.seedCatalog(), sourceStates = await sql`select source_id,state from notice_sources`;
    const accountIds = f.users.map(user => user.account_id);
    const beforeCatalog = await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${accountIds}::uuid[]) order by account_id,source_id`;
    try {
      for (const count of [0, 49, 50, 51, 107]) {
        const active = catalog.entries.slice(0, count).map(s => s.id);
        await sql`update notice_sources set state=case when source_id=any(${active}::text[]) then 'active' else 'paused' end`;
        const seen: string[] = [];
        for (let page = 1; page <= Math.max(1, Math.ceil(count / 50)); page++) {
          const query = new URLSearchParams({ page: String(page) }), result = await defaultSourceCatalog(u.client, query);
          assert.equal(result.sources.length, Math.min(50, Math.max(0, count - (page - 1) * 50))); assert.equal(result.has_more, count > page * 50);
          assert.deepEqual(await defaultSourceCatalog(u.client, query), result); seen.push(...result.sources.map(s => s.source_id));
        }
        assert.deepEqual(seen, active); assert.equal(new Set(seen).size, count);
        assert.equal((await defaultSourceCatalog(u.client, new URLSearchParams({ page: String(Math.ceil(count / 50) + 1) }))).sources.length, 0);
      }
      for (const query of ["page=0", "page=10001", "page=1&page=2", "limit=500", "account_id=forged", "role=manager", "url=http://127.0.0.1"]) await assert.rejects(defaultSourceCatalog(u.client, new URLSearchParams(query)), /invalid_input/);
      for (const client of [anon, b.client]) await assert.rejects(defaultSourceCatalog(client, new URLSearchParams("page=2")), /unauthenticated|forbidden/);
      pass("N3 actual registered catalog 0/49/50/51/107 active boundaries, stable disjoint 50/50/7 pages and empty trailing page; inactive omission, Korean/long/opaque names, strict pages/forged authority and management read gates");

      const first = catalog.entries[0].id, second = catalog.entries[50].id;
      for (const selected of [[], [second], [first, second], [second], [first, second], [first]]) {
        assert.deepEqual((await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: selected, reason: `N3 selection ${tag}` })).sort(), [...selected].sort());
        assert.deepEqual(await storedDefaults(), [...selected].sort());
        await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: await getDefaults(u.client), reason: `N3 reason-only ${tag}` }); assert.deepEqual(await storedDefaults(), [...selected].sort());
      }
      const fifty = catalog.entries.slice(0, 50).map(s => s.id);
      await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: fifty, reason: `N3 fifty ${tag}` }); assert.deepEqual(await storedDefaults(), [...fifty].sort());
      assert.ok((await freshAdminRPC(u.client,"set_notice_default_sources",{ p_source_ids: [...fifty, second], p_reason: `N3 51 ${tag}` })).error);
      await assert.rejects(setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: [catalog.inactive], reason: `N3 inactive ${tag}` }), /invalid_input/);
      assert.deepEqual(await storedDefaults(), [...fifty].sort());
      const final = [second, catalog.entries[51].id, catalog.entries[53].id, catalog.entries[54].id];
      await setDefaults(u.client, {...await freshAdminForm(u.client,'set_notice_default_sources',{}), source_ids: final, reason: `N3 final ${tag}` });
      const fresh = await f.newDefaultAccount(); await requireAccount(fresh.client);
      assert.deepEqual((await sql`select source_id from notice_private.subscriptions where account_id=${fresh.account_id}`).map(r => r.source_id).sort(), [...final].sort());
      assert.equal((await sql`select count(*)::int n from notice_private.subscription_initializations where account_id=${fresh.account_id}`)[0].n, 1);
      assert.deepEqual(await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${accountIds}::uuid[]) order by account_id,source_id`, beforeCatalog);
      pass("N3 underlying DB exact out-of-page comma/emoji/NFC-NFD defaults, two-page coexistence/selective removal/reason-only saves, 50 accepted/direct manager RPC 51 denied/inactive denied; new account exact final defaults once and existing accounts never backfill");
    } finally { for (const source of sourceStates) await sql`update notice_sources set state=${source.state} where source_id=${source.source_id}`; }

    const plan = (await sql.unsafe("explain (analyze,buffers,format json) select n.id from notices n join notice_sources s using(source_id) join notice_private.subscriptions sub on sub.source_id=n.source_id and sub.account_id=$1 where strpos(lower(normalize(n.title,NFC)),lower(normalize($2,NFC)))>0 order by coalesce(n.published_at,n.first_seen_at) desc,n.id desc limit 51", [b.account_id, tag]))[0]["QUERY PLAN"][0];
    assert.equal(plan.Plan["Node Type"], "Limit"); assert.ok(plan.Plan["Actual Rows"] <= 51);
    const indexes = await sql`select indexname from pg_indexes where indexname in ('subscriptions_pkey','notice_subscriptions_source_account','notices_feed_order','notices_source_feed_order','notices_source_idx')`; assert.equal(indexes.length, 5);
    console.log(`PASS actual feed query plan: bounded Limit, ${plan.Plan["Actual Rows"]} returned fixture rows, five FK/unique/order indexes present; no per-notice lookup`);
    const publicBefore = (await publicFeed(anon, { q: tag })).notices;
    await sql`update auth_private.member_verifications set state='revoked' where account_id=${w.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${w.account_id}`;
    await sql`update notice_sources set state='active' where source_id='startup'`;
    await setSubscription(w.client, { source_id: "startup", subscribed: true }); // May collect later, subscriptions need neither verification nor nickname policy.
    assert.equal((await w.client.rpc("withdraw_my_account")).error, null);
    await assert.rejects(setSubscription(w.client, { source_id: "see", subscribed: true }), /withdrawn/); await assert.rejects(myFeed(w.client), /withdrawn/);
    for (const table of ["subscriptions", "subscription_initializations", "write_windows"]) assert.equal((await sql.unsafe(`select count(*)::int n from notice_private.${table} where account_id=$1`, [w.account_id]))[0].n, 0);
    assert.deepEqual((await publicFeed(anon, { q: tag })).notices, publicBefore);
    assert.equal((await w.client.rpc("list_my_notice_feed")).error?.code, "P0002");
    pass("actual revoked/restricted account can subscribe; withdrawal denies stale RPCs, deletes all private preference state and leaves public notices unchanged");
    console.log(`PASS actual isolated notice provider/ingestion suite: ${groups} groups`);
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual notice provider", errorClass: e.name, code: e.code, source: e.stack?.match(/provider\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
