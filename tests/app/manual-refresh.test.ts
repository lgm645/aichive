import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

function control(health: unknown[], available = true, active = true, failed = false) {
  const states: unknown[] = [], calls: { url: string; init: RequestInit }[] = [];
  let nextState = 0, refreshed = 0;
  const exported: Record<string, any> = {};
  const code = ts.transpileModule(readFileSync("src/app/notices/manual-refresh.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, {
    exports: exported, URLSearchParams, AbortSignal,
    setTimeout: (action: () => void) => { action(); return 0; },
    fetch: async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      if (failed) throw new Error("synthetic offline");
      return { ok: true, status: 200, json: async () => calls.length === 1
        ? { state: "success", succeeded: 0, failed: 0, skipped: 1, results: [{ source: "see", status: "skipped" }] }
        : { health: health.shift() } };
    },
    require(name: string) {
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "next/navigation") return { useRouter: () => ({ refresh: () => refreshed++ }) };
      assert.equal(name, "react");
      return { useEffect: () => {}, useTransition: () => [false, (action: () => void) => action()], useState: (value: unknown) => {
        const index = nextState++; states[index] = value;
        return [value, (updated: unknown) => { states[index] = updated; }];
      } };
    },
  });
  const view = exported.ManualRefresh({ scope: "source", source: "see", active, available });
  return { click: () => view.props.children[0].props.onClick(), states, calls, refreshed: () => refreshed,
    disabled: view.props.children[0].props.disabled };
}

test("manual button waits for a shared attempt and exposes its actual failure", async () => {
  const ui = control([[{ source_id: "see", status: "running" }], [{ source_id: "see", status: "failed" }]]);
  await ui.click();
  assert.match(String(ui.states[1]), /1개 출처의 최근 수집이 실패/);
  assert.equal(ui.refreshed(), 1); assert.equal(ui.calls.length, 3);
  assert.equal(ui.calls[0].init.method, "POST");
  assert.deepEqual(JSON.parse(ui.calls[0].init.body as string), { scope: "source", source: "see" });
});

for (const health of [null, [], [{ source_id: "other", status: "success" }], [{ source_id: "see", status: "unknown" }]]) {
  test(`manual button does not claim shared completion with unavailable health: ${JSON.stringify(health)}`, async () => {
    const ui = control([health]); await ui.click();
    assert.match(String(ui.states[1]), /결과를 확인할 수 없습니다/);
    assert.equal(ui.refreshed(), 1); assert.equal(ui.calls.length, 2);
  });
}

test("the single refresh reuses recent success and reloads stored data when collection is unavailable", async () => {
  const ui = control([[{ source_id: "see", status: "success" }]]); await ui.click();
  assert.match(String(ui.states[1]), /최근 5초/); assert.equal(ui.refreshed(), 1);
  for (const fallback of [control([], false), control([], true, false)]) {
    assert.equal(fallback.disabled, false);
    await fallback.click();
    assert.equal(fallback.calls.length, 0); assert.equal(fallback.refreshed(), 1);
  }
  const failed = control([], true, true, true); await failed.click();
  assert.equal(failed.refreshed(), 1);
  assert.match(String(failed.states[1]), /저장된 공지를 다시 불러옵니다/);
});
