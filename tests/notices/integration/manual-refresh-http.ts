import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createServerClient } from "@supabase/ssr";
import { noticeFixtures } from "./fixture";

// Opt-in owned loopback stack plus an explicitly started synthetic-upstream app.
// No real source request is allowed by the test server bootstrap.
async function run() {
  const f = await noticeFixtures(), { sql, target, users: [a, b] } = f;
  assert.equal(process.env.AICHIVE_MANUAL_COLLECTION_LOCAL, "1");
  const health = await sql`select to_jsonb(h) item from notice_private.collection_health h`;
  const hosts = await sql`select host,next_request_at::text slot from notice_private.collection_hosts`;
  const counts = () => existsSync(".recon/manual-refresh/fetch-counts.json") ? JSON.parse(readFileSync(".recon/manual-refresh/fetch-counts.json", "utf8")) : {};
  const control = (version: number, failSources: string[] = [], slowMs = 0) => writeFileSync(".recon/manual-refresh/control.json", JSON.stringify({ version, failSources, slowMs }));
  const browser = async (user?: typeof a) => {
    const jar = new Map<string, string>();
    const client = createServerClient(target.url, target.key, { cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: values => { for (const v of values) jar.set(v.name, v.value); },
    } });
    if (user) assert.equal((await client.auth.signInWithPassword({ email: user.email, password: f.password })).error, null);
    return async (path: string, body?: string, origin: string | null = target.origin, contentType = "application/json") => {
      return fetch(new URL(path, target.origin), { method: body === undefined ? "GET" : "POST", redirect: "manual", signal: AbortSignal.timeout(230000),
        headers: { Cookie: [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; "),
          ...(body === undefined ? {} : { "Content-Type": contentType, ...(origin ? { Origin: origin } : {}) }) }, body });
    };
  };
  try {
    for (const source of await sql`select source_id from public.notice_sources`) {
      const id = `${source.source_id}:9001`;
      assert.equal((await sql`select id from public.notices where id=${id}`).length, 0);
      f.noticeIds.add(id);
    }
    await sql`delete from notice_private.collection_health`;
    await sql`update notice_private.collection_hosts set next_request_at='-infinity'`;
    control(1);
    const guest = await browser(), one = await browser(a), two = await browser(b);
    const input = JSON.stringify({ scope: "source", source: "see" });
    const before = counts();
    assert.equal((await guest("/api/refresh")).status, 200);
    assert.equal((await guest("/api/refresh", input)).status, 401);
    assert.equal((await one("/api/refresh", input, "https://example.invalid")).status, 403);
    assert.equal((await one("/api/refresh", input, null)).status, 403);
    for (const body of ["{", JSON.stringify({ scope: "all", url: "http://127.0.0.1/private" }), JSON.stringify({ scope: "all", account_id: b.account_id }), "x".repeat(1025)]) {
      assert.equal((await one("/api/refresh", body)).status, 400);
    }
    assert.equal((await one("/api/refresh", input, target.origin, "text/plain")).status, 400);
    assert.deepEqual(counts(), before);
    console.log("PASS actual manual HTTP: guest/origin/forged/malformed/oversized/type denials make zero upstream requests");

    const first = await one("/api/refresh", input), data = await first.json();
    assert.equal(first.status, 200); assert.equal(data.succeeded, 1); assert.equal(data.totalNew, 1);
    assert.match(first.headers.get("cache-control")!, /private, no-store/);
    const after = counts();
    const repeat = await two("/api/refresh", input), skipped = await repeat.json();
    assert.equal(skipped.skipped, 1); assert.equal(skipped.succeeded, 0); assert.equal(repeat.headers.get("retry-after"), "5");
    await one("/api/refresh?source=see"); await one("/notices/all?source=see&q=자동&page=1");
    assert.deepEqual(counts(), after);
    assert.equal((await sql`select title from notices where id='see:9001'`)[0].title, "자동 검증 공지 버전1");
    console.log("PASS actual manual HTTP: source POST persists; second account shares five-second skip; health GET/page reads do not collect");

    for (const user of [a, b]) await user.client.rpc("ensure_my_notice_subscriptions");
    await sql`delete from notice_private.subscriptions where account_id=any(${[a.account_id, b.account_id]}::uuid[])`;
    await a.client.rpc("set_my_notice_subscription", { p_source_id: "see", p_subscribed: true });
    await b.client.rpc("set_my_notice_subscription", { p_source_id: "cse", p_subscribed: true });
    await new Promise(resolve => setTimeout(resolve, 5100));
    const mineA = await (await one("/api/refresh", JSON.stringify({ scope: "mine" }))).json();
    const mineB = await (await two("/api/refresh", JSON.stringify({ scope: "mine" }))).json();
    assert.deepEqual(mineA.results.map((r: { source: string }) => r.source), ["see"]);
    assert.deepEqual(mineB.results.map((r: { source: string }) => r.source), ["cse"]);
    console.log("PASS actual manual HTTP: own subscription scope remains isolated across two unverified accounts");

    await new Promise(resolve => setTimeout(resolve, 5100)); control(2);
    const all = await (await one("/api/refresh", JSON.stringify({ scope: "all" }))).json();
    assert.equal(all.succeeded, 11); assert.equal(all.failed, 0);
    assert.equal((await sql`select id from notices where id like '%:9001'`).length, 11);
    console.log("PASS actual manual HTTP: all eleven approved first-list URLs parse and persist through the real route with shared host pacing");

    await sql`update notice_sources set state='paused' where source_id not in ('see','cse')`;
    await new Promise(resolve => setTimeout(resolve, 5100)); control(3, ["cse"]);
    const partial = await (await one("/api/refresh", JSON.stringify({ scope: "all" }))).json();
    assert.equal(partial.state, "partial_failure"); assert.equal(partial.succeeded, 1); assert.equal(partial.failed, 1);
    const success = (await sql`select last_success_at from notice_private.collection_health where source_id='see'`)[0].last_success_at;
    await new Promise(resolve => setTimeout(resolve, 5100)); control(4, ["see", "cse"]);
    const failed = await one("/api/refresh", JSON.stringify({ scope: "all" }));
    assert.equal(failed.status, 502); assert.equal((await failed.json()).state, "failed");
    assert.equal((await sql`select title from notices where id='see:9001'`)[0].title, "자동 검증 공지 버전3");
    assert.deepEqual((await sql`select last_success_at from notice_private.collection_health where source_id='see'`)[0].last_success_at, success);
    console.log("PASS actual manual HTTP: partial and total upstream failure are explicit; saved rows and prior success survive");
  } finally {
    control(1);
    try { await sql.begin(async tx => {
      await tx`delete from notice_private.collection_health`;
      for (const row of health) await tx`insert into notice_private.collection_health select (jsonb_populate_record(null::notice_private.collection_health,${JSON.stringify(row.item)}::text::jsonb)).*`;
      for (const row of hosts) await tx`update notice_private.collection_hosts set next_request_at=${row.slot}::text::timestamptz where host=${row.host}`;
    }); } finally { await f.cleanup(); }
  }
}
run().catch(e => { console.error(JSON.stringify({ result: "FAIL actual manual HTTP", name: e.name, code: e.code, source: e.stack?.match(/manual-refresh-http\.ts:\d+:\d+/)?.[0], valuesSuppressed: true })); process.exitCode = 1; });
