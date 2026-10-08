import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createServerClient } from "@supabase/ssr";
import { noticeFixtures } from "./fixture";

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
  const a = browser(), b = browser(), u = browser(), guest = browser(), form = (r: Record<string, string>) => new URLSearchParams(r);
  const message = (r: Response) => { assert.equal(r.status, 303); return new URL(r.headers.get("location")!).searchParams.get("message"); };
  try {
    await f.seed();
    for (const [ctx, user] of [[a, userA], [b, userB], [u, userU]] as const) assert.equal(new URL((await ctx.request("/auth/actions", form({ operation: "login", email: user.email, password: f.password, next: "/notices" }))).headers.get("location")!).pathname, "/notices");
    const mutation = { operation: "subscribe", source_id: "cse" };
    assert.equal(message(await guest.request("/notices/actions", form(mutation))), "unauthenticated");
    for (let i = 0; i < 3; i++) assert.equal(message(await a.request("/notices/actions", form(mutation))), "subscribed");
    assert.equal((await sql`select count(*)::int n from notice_private.subscriptions where account_id=${userA.account_id} and source_id='cse'`)[0].n, 1);
    for (const key of ["account_id", "user_id", "email", "role", "url"]) assert.equal(message(await a.request("/notices/actions", form({ ...mutation, [key]: userB.account_id }))), "invalid_input");
    assert.equal(message(await a.request("/notices/actions", form(mutation), "http://example.invalid")), "forbidden");
    for (const body of ["operation=subscribe&source_id=cse&source_id=see", "operation=subscribe&source_id=%C0%AF", "operation=subscribe&source_id=" + "x".repeat(32769)]) assert.equal(message(await a.request("/notices/actions", body, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    assert.equal(message(await a.request("/notices/actions", "{}", target.origin, "application/json")), "invalid_input");
    assert.equal(message(await u.request("/notices/actions", form({ operation: "subscribe", source_id: "see" }))), "subscribed");
    pass("native login/303 subscription repeats, unverified eligibility, strict forged/duplicate/malformed/oversized/JSON forms and cross-origin denial; scoped private/no-store");

    const html = await (await a.request("/notices")).text();
    for (const user of f.users) for (const secret of [user.id, user.account_id, user.email]) assert.equal(html.includes(secret), false);
    assert.ok((await (await guest.request("/notices/all")).text()).includes("전체 공지"));
    assert.ok((await (await guest.request("/notices/sources")).text()).includes("로그인하고 구독하기"));
    assert.ok((await (await b.request("/notices/manage")).text()).includes("이 작업을 수행할 권한이 없습니다"));
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${userA.account_id}`;
    await sql`insert into auth_private.account_capabilities values(${userU.account_id},'notice_source_manager')`;
    const request = { operation: "request", name: `HTTP 한국어 ${f.tag}`, url: candidate, reason: "추가 요청", notes: "" };
    assert.equal(message(await b.request("/notices/actions", form(request))), "verification_required");
    assert.equal(message(await a.request("/notices/actions", form(request))), "request_created");
    const r = (await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id}`)[0]; f.requestIds.add(r.request_id);
    assert.equal(message(await a.request("/notices/actions", form({ ...request, url: `http://169.254.169.254/${f.tag}` }))), "request_created");
    for (const row of await sql`select request_id from notice_private.source_requests where requester_id=${userA.account_id}`) f.requestIds.add(row.request_id);
    for (const url of ["file:///etc/passwd", "ftp://example.invalid/notice"]) assert.equal(message(await a.request("/notices/actions", form({ ...request, url }))), "invalid_input");
    assert.equal(message(await u.request("/notices/actions", form({ operation: "review_request", request_id: r.request_id, state: "rejected", public_reason: "검토 반려 " + f.tag, source_id: "" }))), "saved");
    assert.equal(message(await u.request("/notices/actions", form({ operation: "defaults", source_ids: "seeai", reason: "새 기본 " + f.tag }))), "saved");
    assert.equal(touches, 0);
    pass("rendered HTML lacks provider/account/email identifiers; public guest CTA and normal management denial; actual candidate URL POST has zero sentinel fetches, schemes reject and source-capability review/defaults persist");

    const session = (await a.sdk.auth.getSession()).data.session; assert.ok(session);
    const prefix = `sb-${new URL(target.url).hostname.split(".")[0]}-auth-token`;
    for (const name of [...a.jar.keys()]) if (name === prefix || name.startsWith(prefix + ".")) a.jar.delete(name);
    const encoded = "base64-" + Buffer.from(JSON.stringify({ ...session, expires_at: 1 })).toString("base64url");
    for (let i = 0; i * 3180 < encoded.length; i++) a.jar.set(encoded.length <= 3180 ? prefix : `${prefix}.${i}`, encoded.slice(i * 3180, (i + 1) * 3180));
    assert.equal((await a.request("/notices")).status, 200); assert.notEqual((await a.sdk.auth.getSession()).data.session?.refresh_token, session.refresh_token);
    const stale = browser(); for (const [name, value] of a.jar) stale.jar.set(name, value);
    assert.equal(message(await a.request("/auth/actions", form({ operation: "withdraw", confirm: "withdraw" }))), "withdrawn_done");
    assert.ok(["withdrawn", "unauthenticated"].includes(message(await stale.request("/notices/actions", form(mutation))) ?? ""));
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
