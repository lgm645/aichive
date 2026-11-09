import { uiFixtureDependency } from "./ui-fixture-dependencies";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import { NoticeError, noticePageSize, sourceStates } from "../../src/notices/public";
import { messageCode, sourcePath } from "../../src/notices/navigation";
import * as healthModule from "../../src/notices/collection-health";

const Link = ({ children, ...props }: any) => jsxRuntime.jsx("a", { ...props, children });
function moduleFrom(file: string, dependencies: Record<string, unknown> = {}) {
  const exported: Record<string, any> = {};
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, {
    exports: exported, URLSearchParams,
    require(name: string) {
      if (Object.hasOwn(dependencies, name)) return dependencies[name];
      const ui = uiFixtureDependency(name); if (ui !== undefined) return ui;
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "next/link") return { default: Link };
      if (name.endsWith(".module.css")) return { default: {} };
      assert(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  return exported;
}
class Redirect extends Error { constructor(readonly location: string) { super("redirect"); } }
const Home = moduleFrom("src/app/page.tsx", {
  "next/navigation": { redirect(location: string) { throw new Redirect(location); } },
}).default;
const shared = moduleFrom("src/app/notices/shared.tsx", {
  "./notice-feed": { ReadableNoticeList: () => null },
  "../../notices/public": { sourceStates },
  "../../notices/navigation": { messageCode, sourcePath },
  "./subscription-form": { SubscriptionForm() { throw new Error("Unexpected mutation form"); } },
  "./message": moduleFrom("src/app/notices/message.tsx"),
});

test("entry redirects with no DB, session or network dependency", async () => {
  await assert.rejects(Home({ searchParams: Promise.resolve({}) }), (e: unknown) =>
    e instanceof Redirect && e.location === "/notices/all");
});
test("entry preserves bookmark filters, first values and encoding with a fixed destination", async () => {
  const input = { source: [" cse ", "ignored"], category: " 학사 ", q: " 장학 & 신청 ", page: ["2", "3"], limit: "30", next: "https://invalid.example", code: "synthetic-not-for-forwarding" };
  await assert.rejects(Home({ searchParams: Promise.resolve(input) }), (e: unknown) => {
    assert(e instanceof Redirect);
    const url = new URL(e.location, "http://localhost");
    assert.equal(url.pathname, "/notices/all");
    assert.deepEqual([...url.searchParams], [["source", "cse"], ["category", "학사"], ["q", "장학 & 신청"], ["page", "2"], ["limit", "30"]]);
    return true;
  });
  await assert.rejects(Home({ searchParams: Promise.resolve({ source: [], q: " ", page: undefined }) }), (e: unknown) =>
    e instanceof Redirect && e.location === "/notices/all");
});
test("static AICHIVE navigation reaches the current public, subscription, Q&A and account routes", () => {
  const nav = moduleFrom("src/app/route-nav.tsx", { "next/navigation": { usePathname: () => "/notices/all" } });
  const { AccountEntry } = moduleFrom("src/app/auth/entry.tsx", { "../route-nav": nav });
  const $ = load(renderToStaticMarkup(jsxRuntime.jsx(AccountEntry, {})));
  assert.equal($('header a[aria-label="AICHIVE 홈"]').attr("href"), "/");
  assert.equal($("header strong").text(), "AICHIVE");
  assert.match($("header").text(), /경북대학교 인공지능전공 학생을 위한 지식 아카이브/);
  assert.deepEqual($('nav[aria-label="AICHIVE 메뉴"] a').map((_, a) => $(a).attr("href")).get(),
    ["/notices/all", "/qna", "/timetable", "/account/notifications", "/account/profile"]);
  assert.equal($('nav a[aria-current="page"]').attr("href"), "/notices/all");
  assert.equal($("form").length, 0);
});
test("guest has login/signup entry; withdrawn account keeps the public path without signup invitation", () => {
  const guest = load(renderToStaticMarkup(jsxRuntime.jsx(shared.AccountPrompt, { state: "guest", next: "/notices/sources/cse" })));
  assert.equal(guest('a[href^="/signup"]').length, 1);
  const signup = new URL(guest('a[href^="/signup"]').attr("href")!, "http://localhost");
  assert.equal(signup.searchParams.get("next"), "/notices/sources/cse");
  const login = new URL(guest('a[href^="/login"]').attr("href")!, "http://localhost");
  assert.equal(login.searchParams.get("next"), "/notices/sources/cse");
  const withdrawn = load(renderToStaticMarkup(jsxRuntime.jsx(shared.AccountPrompt, { state: "withdrawn" })));
  assert.equal(withdrawn('a[href^="/signup"], a[href^="/login"]').length, 0);
  assert.equal(withdrawn('a[href="/notices/all"]').length, 1);
  assert.match(withdrawn('[role="alert"]').text(), /탈퇴/);
});

test("guest entry never forwards an external or protocol-relative return destination", () => {
  for (const next of ["https://outside.invalid/", "//outside.invalid/path"]) {
    const $ = load(renderToStaticMarkup(jsxRuntime.jsx(shared.AccountPrompt, { state: "guest", next })));
    for (const path of ["/login", "/signup"]) {
      const link = new URL($(`a[href^="${path}"]`).attr("href")!, "http://localhost");
      assert.equal(link.searchParams.get("next"), "/account/profile");
    }
  }
});
test("feed failure retains a safe retry and sources path without rendering internal failures", async () => {
  const { FeedView } = moduleFrom("src/app/notices/feed-view.tsx", {
    "../../notices/public": { NoticeError, noticePageSize },
    "../../notices/validation": {},
    "../../notices/read": {},
    "../../notices/feed": {},
    "../../notices/collection-health": {},
    "../../platform/notices/collector-config": {manualRefreshAvailable:()=>false},
    "./manual-refresh": {ManualRefresh:()=>null},
    "./collection-health": { CollectionStatus() { throw new Error("Unexpected render after feed failure"); } },
    "./context": { noticePageContext() { throw new Error("synthetic-internal-connection-detail"); } },
    "./shared": shared,
    "./notice-feed": { NoticeFeedHeader() { throw new Error("Unexpected render after feed failure"); } },
  });
  for (const personal of [false, true]) {
    const html = renderToStaticMarkup(await FeedView({ personal, searchParams: Promise.resolve({}) }));
    const $ = load(html);
    assert(!html.includes("synthetic-internal-connection-detail"));
    assert.match($('[role="alert"]').text(), /공지를 불러올 수 없습니다/);
    assert.deepEqual($("a").map((_, a) => $(a).attr("href")).get(),
      [personal ? "/notices" : "/notices/all", "/notices/sources"]);
  }
});

test("missing health rollout preserves the successful feed and its saved-data refresh", async () => {
  const healthView = moduleFrom("src/app/notices/collection-health.tsx", {
    "../../notices/collection-health": healthModule,
  });
  const source = { source_id: "cse", display_name: "컴퓨터학부", state: "active" };
  const data = { notices: [{ title: "기존 저장 공지", category: "학사" }], page: 1, page_size: 30, has_more: false };
  const { FeedView } = moduleFrom("src/app/notices/feed-view.tsx", {
    "../../notices/public": { NoticeError, noticePageSize },
    "../../notices/validation": { text: (value: string) => value },
    "../../notices/read": { publicFeed: async (_client: unknown, input: {limit: number}) => { assert.equal(input.limit, 20); return data; }, listSources: async () => ({ sources: [source] }) },
    "../../notices/feed": { myFeed: async (_client: unknown, input: {limit: number}) => { assert.equal(input.limit, 20); return data; } },
    "../../notices/subscriptions": { myCatalog: async () => ({ sources: [source], has_more: false }) },
    "../../notices/collection-health": healthModule,
    "../../platform/notices/collector-config": { manualRefreshAvailable: () => false },
    "./manual-refresh": { ManualRefresh: () => jsxRuntime.jsx("button", { children: "새로고침" }) },
    "./collection-health": healthView,
    "./context": { noticePageContext: async () => ({ state: "active", client: {
      rpc: async () => ({ data: null, error: { code: "PGRST202", message: "synthetic-private-schema-detail" } }),
    } }) },
    "./shared": shared,
    "./notice-feed": { NoticeFeedHeader: () => null, NoticeSearch: () => jsxRuntime.jsx("form", { "aria-label": "공지 검색" }), NoticePager: () => null, NoticePageSizeForm: () => null,
      ReadableNoticeList: ({ notices }: any) => jsxRuntime.jsx("p", { children: notices[0].title }) },
  });
  for (const personal of [false, true]) {
    const html = renderToStaticMarkup(await FeedView({ personal, searchParams: Promise.resolve({}) }));
    const $ = load(html);
    assert.match($.text(), /기존 저장 공지/);
    assert.match($.text(), /갱신 상태를 확인할 수 없습니다/);
    assert.equal($("button").text(), "새로고침");
    assert.ok(html.indexOf('aria-label="공지 검색"') < html.indexOf("새로고침"));
    assert(!html.includes("synthetic-private-schema-detail"));
  }
});
