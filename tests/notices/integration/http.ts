import {freshAdminForm} from '../../auth/admin-form-fixture';
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createServerClient } from "@supabase/ssr";
import { load } from "cheerio";
import { noticeFixtures } from "./fixture";
import { getDefaults, setDefaults } from "../../../src/notices/management";

async function run() {
  const f = await noticeFixtures(), { target, sql, users: [userA, userB, userU] } = f;
  let groups = 0, touches = 0;
  const sentinel = createServer((_, response) => { touches++; response.end("unexpected"); }); await new Promise<void>(resolve => sentinel.listen(0, "127.0.0.1", resolve));
  const address = sentinel.address(); assert.ok(address && typeof address !== "string");
  const candidate = `http://127.0.0.1:${address.port}/private-${f.tag}`;
  const pass = (name: string) => { groups++; console.log("PASS actual notice HTTP: " + name); };
  const browser = () => {
    const jar = new Map<string, string>();
    const sdk = createServerClient(target.url, target.key, { cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: values => { for (const v of values) if (v.options.maxAge === 0) jar.delete(v.name); else jar.set(v.name, v.value); } } });
    const request = async (path: string, body?: URLSearchParams | string, origin = target.origin, type?: string) => {
      const response = await fetch(new URL(path, target.origin), { redirect: "manual", method: body === undefined ? "GET" : "POST", signal: AbortSignal.timeout(20000), headers: {
        Cookie: [...jar].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; "), ...(body === undefined ? {} : { Origin: origin }), ...(type ? { "content-type": type } : {}) }, body });
      for (const raw of response.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = decodeURIComponent(pair.slice(split + 1)); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      if (path.startsWith("/notices")) { assert.match(response.headers.get("cache-control") ?? "", /private/); assert.match(response.headers.get("cache-control") ?? "", /no-store/); }
      if (response.headers.has("location")) assert.equal(new URL(response.headers.get("location")!).origin, target.origin);
      return response;
    };
    return { jar, sdk, request };
  };
  const a = browser(), b = browser(), u = browser(), guest = browser(), form = async (r: Record<string, string>) => {
    const name={review_request:'review_notice_source_request',source:'manage_notice_source',defaults:'set_notice_default_sources'}[r.operation];
    return new URLSearchParams({...name?await freshAdminForm(userU.client,name,{p_request_id:r.request_id,p_source_id:r.source_id}):{},...r});
  };
  const message = (r: Response) => { assert.equal(r.status, 303); return new URL(r.headers.get("location")!).searchParams.get("message"); };
  try {
    await f.seed();
    for (const [ctx, user] of [[a, userA], [b, userB], [u, userU]] as const) assert.equal(new URL((await ctx.request("/auth/actions", await form({ operation: "login", email: user.email, password: f.password, next: "/notices" }))).headers.get("location")!).pathname, "/notices");
    const mutation = { operation: "subscribe", source_id: "cse" };
    assert.equal(message(await guest.request("/notices/actions", await form(mutation))), "unauthenticated");
    for (let i = 0; i < 3; i++) assert.equal(message(await a.request("/notices/actions", await form(mutation))), "subscribed");
    assert.equal((await sql`select count(*)::int n from notice_private.subscriptions where account_id=${userA.account_id} and source_id='cse'`)[0].n, 1);
    for (const key of ["account_id", "user_id", "email", "role", "url"]) assert.equal(message(await a.request("/notices/actions", await form({ ...mutation, [key]: userB.account_id }))), "invalid_input");
    assert.equal(message(await a.request("/notices/actions", await form(mutation), "http://example.invalid")), "forbidden");
    for (const body of ["operation=subscribe&source_id=cse&source_id=see", "operation=subscribe&source_id=%C0%AF", "operation=subscribe&source_id=" + "x".repeat(32769)]) assert.equal(message(await a.request("/notices/actions", body, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    assert.equal(message(await a.request("/notices/actions", "{}", target.origin, "application/json")), "invalid_input");
    assert.equal(message(await u.request("/notices/actions", await form({ operation: "subscribe", source_id: "see" }))), "subscribed");
    pass("native login/303 subscription repeats, unverified eligibility, strict forged/duplicate/malformed/oversized/JSON forms and cross-origin denial; scoped private/no-store");

    const html = await (await a.request("/notices")).text();
    for (const user of f.users) for (const secret of [user.id, user.account_id, user.email]) assert.equal(html.includes(secret), false);
    assert.ok((await (await guest.request("/notices/all")).text()).includes("전체 공지"));
    assert.ok((await (await guest.request("/notices/sources")).text()).includes("로그인하고 구독하기"));
    assert.ok((await (await b.request("/notices/manage")).text()).includes("이 작업을 수행할 권한이 없습니다"));
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${userA.account_id}`;
    await sql`insert into auth_private.account_capabilities values(${userU.account_id},'notice_source_manager')`;
    const request = { operation: "request", name: `HTTP 한국어 ${f.tag}`, url: candidate, reason: "추가 요청", notes: "" };
    assert.equal(message(await b.request("/notices/actions", await form(request))), "verification_required");
    assert.equal(message(await a.request("/notices/actions", await form(request))), "request_created");
    const r = (await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id}`)[0]; f.requestIds.add(r.request_id);
    assert.equal(message(await a.request("/notices/actions", await form({ ...request, url: `http://169.254.169.254/${f.tag}` }))), "request_created");
    for (const row of await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id}`) f.requestIds.add(row.request_id);
    for (const url of ["file:///etc/passwd", "ftp://example.invalid/notice"]) assert.equal(message(await a.request("/notices/actions", await form({ ...request, url }))), "invalid_input");
    assert.equal(message(await u.request("/notices/actions", await form({ operation: "review_request", request_id: r.request_id, state: "rejected", public_reason: "검토 반려 " + f.tag, source_id: "" }))), "saved");
    assert.equal(message(await u.request("/notices/actions", await form({ operation: "defaults", source_ids: "seeai", reason: "새 기본 " + f.tag }))), "saved");
    assert.equal(touches, 0);
    pass("rendered HTML lacks provider/account/email identifiers; public guest CTA and normal management denial; actual candidate URL POST has zero sentinel fetches, schemes reject and source-capability review/defaults persist");

    const ids = await f.seedIdentifiers(), pair = [ids.nfc, ids.nfd];
    const special = await f.seedDefaults();
    const defaultsForm = async (selected: string[], reason: string) => new URLSearchParams([["operation", "defaults"], ...selected.map(id => ["source_ids", id]), ["reason", reason], ...Object.entries(await freshAdminForm(userU.client,"set_notice_default_sources"))]);
    const storedDefaults = async () => (await sql`select source_id from notice_private.default_sources order by source_id`).map(r => r.source_id).sort();
    const renderedDefaults = async () => {
      const response = await u.request("/notices/manage"); assert.equal(response.status, 200);
      const html = load(await response.text()), form = html('form[aria-label="신규 회원 기본 구독 변경"]'); assert.equal(form.length, 1);
      const select = form.find('select[name="source_ids"]');
      const selected = select.length ? select.find("option[selected]").map((_, el) => html(el).attr("value")!).get()
        : form.find('input[type="hidden"][name="source_ids"]').map((_, el) => html(el).attr("value")!).get();
      return selected.sort();
    };
    const existingAccounts = f.users.map(user => user.account_id);
    const originalSubscriptions = await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${existingAccounts}::uuid[]) order by account_id,source_id`;
    for (const selected of [[special.ascii], [special.comma], [special.ascii, special.comma], pair, [special.astral], [special.percent], []]) {
      const expected = [...selected].sort();
      assert.deepEqual((await setDefaults(userU.client, {...await freshAdminForm(userU.client,'set_notice_default_sources',{}), source_ids: selected, reason: `HTTP prepare ${f.tag}` })).sort(), expected);
      assert.deepEqual(await renderedDefaults(), expected);
      for (const reason of [`HTTP unchanged ${f.tag}`, `HTTP reason-only ${f.tag}`]) {
        const response = await u.request("/notices/actions", await defaultsForm(await renderedDefaults(), reason));
        assert.equal(message(response), "saved"); assert.deepEqual(await storedDefaults(), expected);
        assert.deepEqual((await getDefaults(userU.client)).sort(), expected); assert.deepEqual(await renderedDefaults(), expected);
      }
      if (selected.includes(special.comma)) {
        const fresh = await f.newDefaultAccount();
        assert.deepEqual((await sql`select source_id from notice_private.subscriptions where account_id=${fresh.account_id} order by source_id`).map(r => r.source_id).sort(), expected);
      }
      assert.deepEqual(await sql`select account_id,source_id,subscribed_at from notice_private.subscriptions where account_id=any(${existingAccounts}::uuid[]) order by account_id,source_id`, originalSubscriptions);
    }
    pass("N1/N2 production GET/render/unchanged POST/DB/service-read/reload and second reason-only 303 saved retain ASCII/comma/multiple/NFC-NFD/78-point emoji/literal-percent/empty; comma defaults initialize two new accounts exactly and existing preferences never backfill");

    await setDefaults(userU.client, {...await freshAdminForm(userU.client,'set_notice_default_sources',{}), source_ids: [special.comma], reason: `HTTP deny baseline ${f.tag}` });
    const deniedDefaults = await storedDefaults();
    for (const selected of [[special.comma, special.comma], [`unknown-${f.tag}`], [special.inactive], [special.unregistered], ["😀".repeat(129)], ["bad\nID"], [""], Array.from({ length: 51 }, (_, i) => String(i))]) {
      assert.equal(message(await u.request("/notices/actions", await defaultsForm(selected, `HTTP denied ${f.tag}`))), "invalid_input");
      assert.deepEqual(await storedDefaults(), deniedDefaults);
    }
    for (const body of ["operation=defaults&source_ids[]=A&reason=denied", "operation=defaults&source_ids=%C0%AF&reason=denied", "operation=defaults&source_ids=%ZZ&reason=denied", "operation=defaults&reason=one&reason=two", "operation=defaults&source_ids=" + "x".repeat(32769)]) {
      assert.equal(message(await u.request("/notices/actions", body, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    }
    for (const key of ["account_id", "role", "capability"]) {
      const body = await defaultsForm([special.comma], `forged ${f.tag}`); body.append(key, userU.account_id);
      assert.equal(message(await u.request("/notices/actions", body)), "invalid_input");
    }
    assert.equal(message(await u.request("/notices/actions", await defaultsForm([special.comma], ""))), "invalid_input");
    assert.equal(message(await u.request("/notices/actions", await defaultsForm([special.comma], "x".repeat(501)))), "invalid_input");
    assert.equal(message(await u.request("/notices/actions", await defaultsForm([special.comma], "denied"), "http://example.invalid")), "forbidden");
    assert.equal(message(await u.request("/notices/actions", "{}", target.origin, "application/json")), "invalid_input");
    assert.equal(message(await b.request("/notices/actions", await defaultsForm([special.comma], "denied"))), "forbidden");
    assert.equal(message(await guest.request("/notices/actions", await defaultsForm([special.comma], "denied"))), "unauthenticated");
    assert.deepEqual(await storedDefaults(), deniedDefaults);
    // A saved selection outside the active catalog must stay selected, so an
    // unchanged invalid configuration fails instead of silently clearing it.
    await sql`update notice_sources set state='paused' where source_id=${special.comma}`;
    assert.deepEqual(await renderedDefaults(), deniedDefaults);
    assert.equal(message(await u.request("/notices/actions", await defaultsForm(await renderedDefaults(), `inactive retained ${f.tag}`))), "invalid_input");
    assert.deepEqual(await storedDefaults(), deniedDefaults);
    await sql`update notice_sources set state='active' where source_id=${special.comma}`;
    pass("structured defaults duplicates/unknown/inactive/unregistered/over-limit/count/encoding/arrays/forged owner-role-capability/reason failures preserve DB; JSON/origin/guest/non-manager deny; saved selection absent from catalog stays selected and safely fails unchanged save");

    const sourcePath = (id: string) => "/notices/sources/" + encodeURIComponent(id);
    const own = async () => (await sql`select source_id from notice_private.subscriptions where account_id=${userA.account_id} and source_id=any(${pair}::text[]) order by source_id`).map(r => r.source_id).sort();
    for (const entry of ids.entries) {
      for (const ctx of [guest, a]) assert.equal(load(await (await ctx.request(sourcePath(entry.id))).text())("h1").first().text(), entry.name);
      const route = "/notices/detail/" + encodeURIComponent(entry.noticeId);
      assert.equal(load(await (await guest.request(route)).text())("h1").first().text(), entry.title);
      const representation = route.replace(/%[0-9A-F]{2}/g, value => value.toLowerCase());
      assert.equal(load(await (await guest.request(representation)).text())("h1").first().text(), entry.title);
      assert.notEqual(load(await (await guest.request("/notices/detail/" + encodeURIComponent(encodeURIComponent(entry.noticeId)))).text())("h1").first().text(), entry.title);
      if (encodeURIComponent(entry.id) !== entry.id) assert.notEqual(load(await (await guest.request(sourcePath(encodeURIComponent(entry.id)))).text())("h1").first().text(), entry.name);
    }
    for (const id of pair) {
      const result = await a.request("/notices/actions", await form({ operation: "subscribe", source_id: id }));
      assert.equal(message(result), "subscribed"); assert.equal(new URL(result.headers.get("location")!).pathname, sourcePath(id));
      assert.deepEqual(await own(), [id]);
      assert.equal(message(await a.request("/notices/actions", await form({ operation: "unsubscribe", source_id: id }))), "unsubscribed"); assert.deepEqual(await own(), []);
    }
    for (const id of pair) assert.equal(message(await a.request("/notices/actions", await form({ operation: "subscribe", source_id: id }))), "subscribed");
    assert.deepEqual(await own(), [...pair].sort());
    for (const id of pair) {
      const html = load(await (await a.request("/notices?source=" + encodeURIComponent(id))).text());
      assert.deepEqual(html("[data-notice]").map((_, el) => html(el).attr("data-notice")).get(), [`${id}:fixture`]);
    }
    assert.equal(load(await (await b.request("/notices?source=" + encodeURIComponent(ids.nfd))).text())("[data-notice]").length, 0);
    assert.equal(message(await a.request("/notices/actions", await form({ operation: "unsubscribe", source_id: ids.nfd }))), "unsubscribed"); assert.deepEqual(await own(), [ids.nfc]);
    assert.equal(message(await a.request("/notices/actions", await form({ operation: "unsubscribe", source_id: ids.nfc }))), "unsubscribed");
    const nfcBefore = (await sql`select * from notice_sources where source_id=${ids.nfc}`)[0];
    const management = { operation: "source", source_id: ids.nfd, display_name: "NFD HTTP source", public_url: "", description: "", category: "학사", state: "paused", reason: "exact HTTP " + f.tag };
    assert.equal(message(await u.request("/notices/actions", await form(management))), "saved");
    assert.equal((await sql`select state from notice_sources where source_id=${ids.nfd}`)[0].state, "paused");
    assert.deepEqual((await sql`select * from notice_sources where source_id=${ids.nfc}`)[0], nfcBefore);
    assert.equal(message(await u.request("/notices/actions", await form({ ...management, state: "active" }))), "saved");
    assert.equal(message(await b.request("/notices/actions", await form(management))), "forbidden");
    assert.equal(message(await u.request("/notices/actions", await defaultsForm(pair, "exact HTTP " + f.tag))), "saved");
    assert.deepEqual((await sql`select source_id from notice_private.default_sources order by source_id`).map(r => r.source_id).sort(), [...pair].sort());
    assert.equal(message(await a.request("/notices/actions", await form({ ...request, name: "Exact request " + f.tag, url: candidate + "/exact" }))), "request_created");
    const exact = (await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id} and candidate_url=${candidate + "/exact"}`)[0]; f.requestIds.add(exact.request_id);
    for (const [state, source_id] of [["planned", ""], ["supported", ids.nfd]]) assert.equal(message(await u.request("/notices/actions", await form({ operation: "review_request", request_id: exact.request_id, state, source_id, public_reason: "exact HTTP " + f.tag }))), "saved");
    assert.equal((await sql`select source_id from notice_private.source_requests where request_id=${exact.request_id}`)[0].source_id, ids.nfd);
    pass("guest/member NFC/NFD and colon/percent/slash exact source+notice URLs, percent representations and double-encoding non-aliasing; pair subscriptions/feed/unsubscribe, cross-account isolation and NFD manager/defaults/request link persist exactly in DB");

    const catalog = await f.seedCatalog(), firstId = catalog.entries[0].id, outsideId = catalog.entries[50].id;
    await setDefaults(userU.client, {...await freshAdminForm(userU.client,'set_notice_default_sources',{}), source_ids: [], reason: `N3 empty ${f.tag}` });
    const editor = load(await (await u.request("/notices/manage")).text());
    assert.equal(editor('button[data-catalog-next]').length, 1, "N3 regression: old editor has no catalog navigation");
    assert.equal(editor('select[data-default-catalog] option').length, 50);
    assert.equal(editor('select[data-default-catalog] option').map((_, el) => editor(el).attr("value")).get().includes(outsideId), false);
    const expectedCatalog = (await sql`select source_id from notice_sources where state='active' order by display_order,source_id`).map(r => r.source_id);
    const seen: string[] = [];
    for (let page = 1; page <= Math.ceil(expectedCatalog.length / 50); page++) {
      const response = await u.request(`/notices/manage/catalog?page=${page}`); assert.equal(response.status, 200);
      assert.equal(response.headers.get("x-content-type-options"), "nosniff"); const data = await response.json();
      assert.ok(data.sources.length <= 50); assert.equal(data.page_size, 50); assert.equal(data.has_more, expectedCatalog.length > page * 50);
      assert.deepEqual(data, await (await u.request(`/notices/manage/catalog?page=${page}`)).json());
      for (const source of data.sources) assert.deepEqual(Object.keys(source).sort(), ["source_id", "display_name", "public_url", "description", "category", "state"].sort());
      seen.push(...data.sources.map((s: { source_id: string }) => s.source_id));
    }
    assert.deepEqual(seen, expectedCatalog); assert.equal(new Set(seen).size, seen.length); assert.ok(seen.includes(outsideId)); assert.equal(seen.includes(catalog.inactive), false);
    for (const query of ["page=0", "page=-1", "page=01", "page=10001", "page=1&page=2", "q=missing", "limit=500", "role=manager", "account_id=forged", "capability=notice_source_manager", "url=" + encodeURIComponent(candidate)]) assert.equal((await u.request("/notices/manage/catalog?" + query)).status, 400);
    assert.equal((await guest.request("/notices/manage/catalog?page=2")).status, 401); assert.equal((await b.request("/notices/manage/catalog?page=2")).status, 403);
    for (const selected of [[outsideId], [firstId, outsideId], [outsideId], [firstId, outsideId], [firstId]]) {
      const expected = [...selected].sort();
      assert.equal(message(await u.request("/notices/actions", await defaultsForm(selected, `N3 selection ${f.tag}`))), "saved");
      assert.deepEqual(await storedDefaults(), expected); assert.deepEqual(await renderedDefaults(), expected);
      assert.equal(message(await u.request("/notices/actions", await defaultsForm(await renderedDefaults(), `N3 reason-only ${f.tag}`))), "saved");
      assert.deepEqual(await storedDefaults(), expected);
    }
    const fifty = catalog.entries.slice(0, 50).map(s => s.id);
    assert.equal(message(await u.request("/notices/actions", await defaultsForm(fifty, `N3 fifty ${f.tag}`))), "saved");
    for (const [ctx, selected, denial] of [[u, [...fifty, outsideId], "invalid_input"], [u, [catalog.inactive], "invalid_input"], [b, [outsideId], "forbidden"]] as const) {
      assert.equal(message(await ctx.request("/notices/actions", await defaultsForm([...selected], `N3 denial ${f.tag}`))), denial); assert.deepEqual(await storedDefaults(), [...fifty].sort());
    }
    assert.equal(touches, 0);
    pass("N3 actual production manager catalog navigation exposes beyond first50 via bounded deterministic public-only pages; invalid/forged queries and guest/member deny; exact two-page defaults/reload/reason-only/selective removal persist in DB, 50 save/51 and inactive deny, no metadata fetch");

    const session = (await a.sdk.auth.getSession()).data.session; assert.ok(session);
    const prefix = `sb-${new URL(target.url).hostname.split(".")[0]}-auth-token`;
    for (const name of [...a.jar.keys()]) if (name === prefix || name.startsWith(prefix + ".")) a.jar.delete(name);
    const encoded = "base64-" + Buffer.from(JSON.stringify({ ...session, expires_at: 1 })).toString("base64url");
    for (let i = 0; i * 3180 < encoded.length; i++) a.jar.set(encoded.length <= 3180 ? prefix : `${prefix}.${i}`, encoded.slice(i * 3180, (i + 1) * 3180));
    assert.equal((await a.request("/notices")).status, 200); assert.notEqual((await a.sdk.auth.getSession()).data.session?.refresh_token, session.refresh_token);
    const stale = browser(); for (const [name, value] of a.jar) stale.jar.set(name, value);
    assert.equal(message(await a.request("/auth/actions", await form({ operation: "withdraw", confirm: "withdraw" }))), "withdrawn_done");
    assert.ok(["withdrawn", "unauthenticated"].includes(message(await stale.request("/notices/actions", await form(mutation))) ?? ""));
    assert.equal((await sql`select count(*)::int n from notice_private.subscriptions where account_id=${userA.account_id}`)[0].n, 0);
    assert.ok((await (await guest.request("/notices/all")).text()).includes("한국어 장학"));
    const rss = await fetch(target.origin + "/feed.xml?source=see", { signal: AbortSignal.timeout(20000) }); assert.equal(rss.status, 200); assert.match(rss.headers.get("cache-control") ?? "", /public.*max-age=300/); const xml = await rss.text();
    assert.ok(xml.includes("<guid isPermaLink=\"false\">see:")); assert.ok(xml.includes("&lt;script&gt;"));
    const state = await fetch(target.origin + "/api/refresh", { signal: AbortSignal.timeout(20000) }); assert.equal(state.status, 200); assert.equal(typeof (await state.json()).canRefresh, "boolean");
    pass("notice scoped proxy rotates/persists refresh cookies; actual withdrawal/stale mutation denial leaves public data; legacy RSS GUID/XML escaping/public cache and refresh status regressions");
    console.log(`PASS actual production notice HTTP suite: ${groups} groups`);
  } finally { await new Promise<void>(resolve => sentinel.close(() => resolve())); await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual notice HTTP", errorClass: e.name, code: e.code, source: e.stack?.match(/http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
