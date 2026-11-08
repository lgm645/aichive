import { uiFixtureDependency } from "./ui-fixture-dependencies";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

function component(path: string, dependencies: Record<string, unknown> = {}) {
  const exports: Record<string, any> = {};
  runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require(name: string) {
      const ui = uiFixtureDependency(name); if (ui !== undefined) return ui;
    if (name === "react/jsx-runtime") return jsxRuntime;
    if (name === "next/link") return { default: ({ children, ...props }: any) => jsxRuntime.jsx("a", { ...props, children }) };
    if (name.endsWith(".module.css")) return { default: {} };
    assert(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);
    return dependencies[name];
  } });
  return exports;
}

const { AuthFrame } = component("src/app/(auth)/form.tsx", {
  "../auth/context": { authConfigured: () => true },
  "../auth/messages": { messages: { unavailable: "설정 확인 필요" } },
});
for (const signedIn of [false, true]) {
  test(`account navigation reflects signed-in state: ${signedIn}`, () => {
    const $ = load(renderToStaticMarkup(jsxRuntime.jsx(AuthFrame, {
      title: "내 프로필", signedIn, children: jsxRuntime.jsx("p", { children: "내용" }),
    })));
    const nav = $('nav[aria-label="계정 메뉴"]');
    assert.equal(nav.length, 1);
    for (const path of ["/login", "/signup", "/forgot-password"]) {
      assert.equal(nav.find(`a[href="${path}"]`).length, signedIn ? 0 : 1, path);
    }
    assert.equal(nav.find('a[href="/account/profile"]').length, 1);
    assert.equal(nav.find('a[href="/"]').length, 1);
  });
}

function qnaNavigation({ signedIn = true, isModerator = false, failAccess = false }: {
  signedIn?: boolean; isModerator?: boolean; failAccess?: boolean;
}) {
  const calls: string[] = [], client = {};
  const { default: Layout } = component("src/app/qna/layout.tsx", {
    "../route-nav": { RouteNav: ({ label, items }: any) => jsxRuntime.jsx("nav", { "aria-label": label, children: items.map((item: any) => jsxRuntime.jsx("a", { href: item.href, children: item.label }, item.href)) }) },
    "../auth/context": { pageAuth: async () => { calls.push("pageAuth"); return client; } },
    "../../auth/account": { requireAccount: async (value: unknown) => {
      assert.equal(value, client); calls.push("requireAccount");
      if (!signedIn) throw new Error("guest");
    } },
    "../../qna/moderation": { reportingAccess: async (value: unknown) => {
      assert.equal(value, client); calls.push("reportingAccess");
      if (failAccess) throw new Error("provider unavailable");
      return { can_report: true, is_moderator: isModerator };
    } },
  });
  return {
    calls,
    async markup() { return load(renderToStaticMarkup(await Layout({ children: jsxRuntime.jsx("section", { children: "아카이브" }) }))); },
  };
}

test("Q&A hides moderator navigation for guests without consulting moderator capability", async () => {
  const view = qnaNavigation({ signedIn: false, isModerator: true });
  const $ = await view.markup();
  assert.equal($('nav[aria-label="Q&A 탐색"] a[href="/qna/moderation"]').length, 0);
  assert.deepEqual(view.calls, ["pageAuth", "requireAccount"]);
  assert.match($("section").text(), /아카이브/);
});

test("Q&A hides moderator navigation for ordinary authenticated members", async () => {
  const view = qnaNavigation({ isModerator: false });
  const $ = await view.markup();
  assert.equal($('nav[aria-label="Q&A 탐색"] a[href="/qna/moderation"]').length, 0);
  assert.deepEqual(view.calls, ["pageAuth", "requireAccount", "reportingAccess"]);
});

test("Q&A shows moderator navigation only after server-side capability check", async () => {
  const view = qnaNavigation({ isModerator: true });
  const $ = await view.markup();
  assert.equal($('nav[aria-label="Q&A 탐색"] a[href="/qna/moderation"]').length, 1);
  assert.equal($('nav[aria-label="Q&A 탐색"] a[href="/qna"]').length, 1);
  assert.deepEqual(view.calls, ["pageAuth", "requireAccount", "reportingAccess"]);
});

test("Q&A hides moderator navigation when capability verification fails", async () => {
  const view = qnaNavigation({ isModerator: true, failAccess: true });
  const $ = await view.markup();
  assert.equal($('nav[aria-label="Q&A 탐색"] a[href="/qna/moderation"]').length, 0);
  assert.match($("section").text(), /아카이브/);
});
