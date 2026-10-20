import "next/dist/server/node-environment";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { GET, POST } from "../../src/app/api/refresh/route";
import { claimRefresh, endDb, getLastRefreshMs, getNotices, initSchema } from "../../src/lib/db";
import { fixtureFetch, memoryDatabase } from "./fixtures";

function requestStore() {
  return { incrementalCache: {}, page: "/api/refresh/route", pendingRevalidatedTags: [] as { tag: string; profile: unknown }[] };
}

async function post(store = requestStore()) {
  // Next's actual revalidateTag runs inside a minimal request work store; this
  // exercises the Route Handler, not a second copy of its status logic.
  return workAsyncStorage.run(store as any, POST);
}

test("F01-T5 / T7 atomic manual claim admits one concurrent request; 200/207/503/429 retain cooldown", async () => {
  await memoryDatabase(["cse", "see"]);
  const failed = new Set<string>(), fetcher = fixtureFetch(failed);
  try {
    const response = await Promise.all([post(), post()]);
    assert.deepEqual(response.map(r => r.status).sort(), [200, 429]);
    const successful = await response.find(r => r.status === 200)!.json();
    assert.equal(successful.ok, true); assert.equal(successful.status, "success"); assert.equal(successful.trigger, "manual");
    assert.equal(successful.sources, "2/2"); assert.equal(fetcher.calls.length, 2);
    const before = await getLastRefreshMs(); assert.ok(before! > 0);
    assert.equal((await claimRefresh(10)).ok, false);
    const status = await (await GET()).json(); assert.equal(status.canRefresh, false); assert.ok(status.remainingSec > 0);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    failed.add("cse");
    const partial = await post(), body = await partial.json();
    assert.equal(partial.status, 207); assert.equal(body.ok, false); assert.equal(body.status, "partial_failure"); assert.equal(body.sources, "1/2");
    assert.equal((await post()).status, 429);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    failed.add("see");
    const total = await post(), totalBody = await total.json();
    assert.equal(total.status, 503); assert.equal(totalBody.status, "failed"); assert.equal(totalBody.ok, false);
    assert.equal((await claimRefresh(10)).ok, false);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'; update notice_sources set state='paused';");
    const count = fetcher.calls.length, zero = await post();
    assert.equal(zero.status, 503); assert.equal((await zero.json()).status, "no_targets");
    assert.equal(fetcher.calls.length, count);
    assert.equal((await post()).status, 429, "manual pre-claim remains even if no targets exist");
  } finally { fetcher.restore(); await endDb(); }
});

test("F01-T5 / T2/T7 claim/status errors are safe; a cache failure cannot erase source results; PGlite metadata init survives close/reopen", async () => {
  await memoryDatabase(["cse"]);
  const fetcher = fixtureFetch();
  try {
    const cacheFailure = await POST(); // No Next work store intentionally.
    const body = await cacheFailure.json();
    assert.equal(cacheFailure.status, 207); assert.equal(body.sources, "1/1");
    assert.equal(body.ok, false); assert.ok(body.failures.includes("CACHE_REFRESH_FAILED"));
    assert.equal((await claimRefresh(10)).ok, false);
    await initSchema("update app_meta set value='epoch' where key='last_refresh'");
    await initSchema(`create function reject_claim() returns trigger language plpgsql as $$
      begin raise exception 'synthetic-password postgres://synthetic-token@db.invalid/test'; end $$;
      create trigger reject_claim before update on app_meta for each row execute function reject_claim();`);
    const failedClaim = await POST(), safe = await failedClaim.text();
    assert.equal(failedClaim.status, 500); assert.match(safe, /REFRESH_CLAIM_FAILED/);
    assert.equal(safe.includes("synthetic-"), false);
    await initSchema("alter table app_meta rename column value to incompatible");
    const failedStatus = await GET();
    assert.equal(failedStatus.status, 503); assert.equal((await failedStatus.json()).canRefresh, false);
  } finally { fetcher.restore(); await endDb(); }
  try {
    process.env.DB_DRIVER = "pglite"; process.env.PGLITE_DATA = "memory://"; process.env.DATABASE_URL = "";
    assert.equal(await getLastRefreshMs(), 0);
    assert.equal((await claimRefresh(10)).ok, true);
    await endDb();
    assert.equal(await getLastRefreshMs(), 0, "new PGlite client must not inherit old metadata cache");
  } finally { await endDb(); }
});

for (const [id, repairs, cacheFailure] of [["F01-T1", 2, false], ["F01-T2", 0, false], ["F01-T3", 1, true]] as const) {
  test(`${id} all-source failure preserves 503, counts and cooldown with repairs=${repairs}, cacheFailure=${cacheFailure}`, async () => {
    await memoryDatabase(["cse", "see"]);
    const fetcher = fixtureFetch(new Set(["cse", "see"])), store = requestStore();
    try {
      for (let i = 0; i < repairs; i++) {
        await initSchema(`insert into notices(id,source_id,source_name,category,title,url,external_id,published_date,published_at,first_seen_at)
          values('cse:repair-${i}','cse','합성 출처','학사','합성 공지','https://fixture.invalid/${i}','repair-${i}',
            '2099-01-01','2099-01-01T00:00:00+09:00','2026-01-03T00:00:00+09:00')`);
      }
      const before = await getNotices();
      // Missing Next request context deliberately makes the real invalidator throw.
      const response = cacheFailure ? await POST() : await post(store), body = await response.json();
      assert.equal(response.status, 503); assert.equal(body.status, "failed"); assert.equal(body.reason, "failed");
      assert.equal(body.ok, false); assert.equal(body.sources, "0/2"); assert.equal(body.inserted, 0);
      assert.equal(body.repairedDates, repairs); assert.equal(body.rejectedFutureDates, 0);
      assert.deepEqual(body.results.filter((r: { status: string }) => r.status !== "skipped"), [
        { source: "cse", status: "failed", error: "SOURCE_EMPTY" },
        { source: "see", status: "failed", error: "SOURCE_EMPTY" },
      ]);
      assert.deepEqual(body.failures, cacheFailure ? ["CACHE_REFRESH_FAILED"] : []);
      assert.deepEqual(store.pendingRevalidatedTags.map(({ tag, profile }) => ({ tag, profile })),
        repairs > 0 && !cacheFailure ? [{ tag: "notices", profile: { expire: 0 } }] : []);
      const after = await getNotices();
      assert.equal(after.length, repairs);
      assert.ok(after.every(row => row.display_date === "2026-01-03"));
      assert.deepEqual(after.map(row => [row.id, row.first_seen_ms]), before.map(row => [row.id, row.first_seen_ms]));
      const claimedAt = await getLastRefreshMs(); assert.ok(claimedAt! > 0);
      const status = await (await GET()).json(); assert.equal(status.canRefresh, false); assert.ok(status.remainingSec > 0);
      assert.equal((await post()).status, 429); assert.equal(await getLastRefreshMs(), claimedAt);
      assert.equal(fetcher.calls.length, 2, "cooldown rejects a second collection attempt");
    } finally { fetcher.restore(); await endDb(); }
  });
}

type ButtonTree = { props: { children: [
  { props: { disabled: boolean; onClick: () => Promise<void> } },
  { props: { children: string } },
] } };

// Execute the actual TSX component/handler, not copied response logic. Hooks,
// router and timers are doubles; initial status represents a completed GET.
// This checks handler/render output, not browser DOM or React effect scheduling.
const buttonCode = ts.transpileModule(readFileSync("src/app/components/RefreshButton.tsx", "utf8"), {
  fileName: "RefreshButton.tsx",
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function buttonHarness(status: number, body: Record<string, unknown>, networkFailure = false) {
  const state: unknown[] = [{ lastRefreshMs: null, cooldownMin: 10, available: true }, false, null, 0];
  const calls: string[] = [], timers: (() => void)[] = [];
  let cursor = 0, refreshes = 0;
  const hooks = {
    useState(initial: unknown) {
      const slot = cursor++;
      if (slot >= state.length) state[slot] = initial;
      return [state[slot], (value: unknown) => { state[slot] = typeof value === "function" ? value(state[slot]) : value; }];
    },
    useCallback(callback: unknown) { return callback; },
    useEffect() {},
  };
  const exported = {} as { default: () => ButtonTree };
  runInNewContext(buttonCode, {
    exports: exported,
    require(name: string) {
      if (name === "react") return hooks;
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "next/navigation") return { useRouter: () => ({ refresh: () => { refreshes++; } }) };
      assert.fail(`Unexpected component import: ${name}`);
    },
    async fetch(url: string, options?: RequestInit) {
      assert.equal(url, "/api/refresh");
      calls.push(options?.method ?? "GET");
      if (options?.method === "POST") {
        if (networkFailure) throw new Error("synthetic-password postgres://synthetic-token@db.invalid/test");
        return Response.json(body, { status });
      }
      return Response.json({ lastRefreshMs: Date.now(), cooldownMin: 10, canRefresh: false });
    },
    setTimeout(callback: () => void) { timers.push(callback); return timers.length; },
  });
  return {
    render() { cursor = 0; return exported.default().props.children; },
    calls, timers, refreshes: () => refreshes,
  };
}

test("F01-T4 actual button handler refreshes repaired notices after 503 without claiming collection success or cache freshness", async () => {
  for (const cacheFailure of [false, true]) {
    const ui = buttonHarness(503, { ok: false, status: "failed", repairedDates: 2,
      failures: cacheFailure ? ["CACHE_REFRESH_FAILED"] : [] });
    const [button] = ui.render(); assert.equal(button.props.disabled, false);
    await button.props.onClick();
    const [after, message] = ui.render();
    assert.equal(ui.refreshes(), 1); assert.deepEqual(ui.calls, ["POST", "GET"]);
    assert.equal(after.props.disabled, true, "failed attempt still reloads cooldown");
    assert.match(message.props.children, /전체 수집 실패/);
    assert.match(message.props.children, /기존 공지 날짜 2건 보정/);
    assert.doesNotMatch(message.props.children, /갱신 완료|수집 성공/);
    if (cacheFailure) assert.match(message.props.children, /화면 최신 상태 확인 불가/);
    ui.timers.forEach(clear => clear());
    assert.equal(ui.render()[1].props.children, "방금 전 수집 시도");
  }
});

test("F01-T5 button retains 200/207/503/429, no-target, cooldown and safe error/input presentation", async () => {
  const cases: [number, Record<string, unknown>, number, RegExp][] = [
    [200, { ok: true, inserted: 3 }, 1, /갱신 완료 · 신규 3건/],
    [207, { ok: false, status: "partial_failure", inserted: 1, failures: ["CACHE_REFRESH_FAILED"] }, 1, /일부 수집 실패 · 신규 1건/],
    [503, { ok: false, status: "failed", repairedDates: 0 }, 0, /새로고침 실패/],
    [503, { ok: false, status: "no_targets" }, 0, /수집 가능한 출처가 없습니다/],
    [429, { ok: false, remainingSec: 120 }, 0, /아직 쿨다운 · 약 2분 후/],
    [503, { ok: false, status: "failed", repairedDates: "<script>synthetic-token</script>", message: "synthetic-password" }, 0, /^새로고침 실패$/],
  ];
  for (const [status, body, refreshes, message] of cases) {
    const ui = buttonHarness(status, body);
    await ui.render()[0].props.onClick();
    assert.equal(ui.refreshes(), refreshes); assert.match(ui.render()[1].props.children, message);
    assert.doesNotMatch(ui.render()[1].props.children, /synthetic-|<script>/);
    assert.equal(ui.render()[0].props.disabled, true);
    await ui.render()[0].props.onClick();
    assert.deepEqual(ui.calls, ["POST", "GET"], "cooldown stops a second click before fetch");
  }
  const ui = buttonHarness(503, {}, true);
  await ui.render()[0].props.onClick();
  assert.equal(ui.render()[1].props.children, "새로고침 실패"); assert.equal(ui.refreshes(), 0);
  assert.deepEqual(ui.calls, ["POST", "GET"]);
});
