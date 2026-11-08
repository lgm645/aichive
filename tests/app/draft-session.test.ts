import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

function editorSession(scope = "account:test") {
  const slots: any[] = [], listeners = new Map<string, () => boolean>();
  let cursor = 0, epoch = "";
  const exported: Record<string, any> = {};
  const code = ts.transpileModule(readFileSync("src/ui/use-draft-session.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const target = {
    addEventListener: (name: string, check: () => boolean) => listeners.set(name, check),
    removeEventListener: (name: string) => listeners.delete(name),
  };
  runInNewContext(code, {
    exports: exported, window: target, document: target,
    require(name: string) {
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "./draft-store") return { syncDraftEpoch: () => epoch, draftSessionEvent: "draft-change" };
      assert.equal(name, "react");
      return {
        useRef(initial: unknown) { const i = cursor++; return slots[i] ??= { current: initial }; },
        useState(initial: unknown) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], (value: unknown) => { slots[i] = value; }]; },
        useCallback(callback: unknown) { const i = cursor++; return slots[i] ??= callback; },
        useEffect(effect: () => unknown) { const i = cursor++; if (!(i in slots)) { slots[i] = true; effect(); } },
      };
    },
  });
  return {
    render() { cursor = 0; return exported.useDraftSession(scope) as { ended: boolean; check(): boolean }; },
    rotate() { epoch = "new-session"; },
    notify(name: string) { listeners.get(name)?.(); },
  };
}

test("session invalidation closes the editor while a server refresh remains pending", () => {
  for (const event of ["focus", "pageshow", "visibilitychange", "draft-change"]) {
    const session = editorSession();
    assert.equal(session.render().ended, false);
    session.rotate();
    session.notify(event);
    assert.equal(session.render().ended, true, event);
    assert.equal(session.render().check(), false);
  }
});

test("the mutation guard detects a changed session even before any refresh or focus event", () => {
  for (const scope of ["account:test", "guest"]) {
    const session = editorSession(scope);
    const before = session.render();
    assert.equal(before.check(), true);
    session.rotate();
    assert.equal(before.check(), false);
    assert.equal(session.render().ended, true);
  }
});
