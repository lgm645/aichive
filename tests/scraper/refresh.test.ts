import "next/dist/server/node-environment";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import { GET, POST } from "../../src/app/api/refresh/route";
import { claimRefresh, endDb, getLastRefreshMs, getNotices, initSchema } from "../../src/lib/db";
import { fixtureFetch, memoryDatabase } from "./fixtures";

test("F01-T5/T7 retired web collection does not consume claims or fetch and low-level claims remain atomic", async () => {
  await memoryDatabase(["cse", "see"]);
  const fetcher = fixtureFetch();
  try {
    const before = await getLastRefreshMs();
    const responses = await Promise.all([POST(), POST(), GET()]);
    assert.deepEqual(responses.map(r => r.status), [403, 403, 403]);
    for (const response of responses) {
      assert.deepEqual(await response.json(), { ok: false, code: "REFRESH_DISABLED" });
    }
    assert.equal(await getLastRefreshMs(), before);
    assert.equal(fetcher.calls.length, 0);
    assert.equal((await getNotices()).length, 0);

    const claims = await Promise.all([claimRefresh(10), claimRefresh(10)]);
    assert.equal(claims.filter(c => c.ok).length, 1, "the underlying DB claim stays atomic");
    assert.equal((await claimRefresh(10)).ok, false);
  } finally { fetcher.restore(); await endDb(); }
});

test("F01-T2/T7 disabled route stays safe with damaged DB metadata and PGlite reopen resets the claim", async () => {
  await memoryDatabase(["cse"]);
  const fetcher = fixtureFetch();
  try {
    await initSchema("alter table app_meta rename column value to incompatible");
    for (const handler of [GET, POST]) {
      const response = await handler();
      assert.equal(response.status, 403);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), { ok: false, code: "REFRESH_DISABLED" });
    }
    assert.equal(fetcher.calls.length, 0);
  } finally { fetcher.restore(); await endDb(); }

  try {
    process.env.DB_DRIVER = "pglite"; process.env.PGLITE_DATA = "memory://"; process.env.DATABASE_URL = "";
    assert.equal(await getLastRefreshMs(), 0);
    assert.equal((await claimRefresh(10)).ok, true);
    await endDb();
    assert.equal(await getLastRefreshMs(), 0, "new PGlite client must not inherit old metadata cache");
  } finally { await endDb(); }
});

for (const [id, repairs] of [["F01-T1", 2], ["F01-T2", 0], ["F01-T3", 1]] as const) {
  test(`${id} disabled route leaves existing notices, future dates and cooldown unchanged (rows=${repairs})`, async () => {
    await memoryDatabase(["cse", "see"]);
    const fetcher = fixtureFetch(new Set(["cse", "see"]));
    try {
      for (let i = 0; i < repairs; i += 1) {
        await initSchema(
          "insert into notices(id,source_id,source_name,category,title,url,external_id,published_date,published_at,first_seen_at) " +
          "values('cse:repair-" + i + "','cse','합성 출처','학사','합성 공지','https://fixture.invalid/" + i + "','repair-" + i + "'," +
          "'2099-01-01','2099-01-01T00:00:00+09:00','2026-01-03T00:00:00+09:00')",
        );
      }
      const before = await getNotices();
      const claimBefore = await getLastRefreshMs();
      const responses = await Promise.all([POST(), GET(), POST()]);
      assert.deepEqual(responses.map(r => r.status), [403, 403, 403]);
      assert.deepEqual(await getNotices(), before, "web requests cannot repair or write any notices");
      assert.equal(await getLastRefreshMs(), claimBefore, "web requests cannot consume shared cooldown");
      assert.equal(fetcher.calls.length, 0, "web requests cannot reach fixture HTTP transport");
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
