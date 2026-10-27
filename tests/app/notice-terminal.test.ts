import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import type { Notice, NoticeSource } from "../../src/notices/public";

function components() {
  const exports: Record<string, any> = {};
  const urlWith = (path: string, filters: Record<string, string | number>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value !== "") params.set(key, String(value));
    return path + "?" + params;
  };
  const js = ts.transpileModule(readFileSync("src/app/notices/terminal-feed.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(js, {
    exports,
    require(name: string) {
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "next/link") return { default: ({ children, ...props }: any) => jsxRuntime.jsx("a", { ...props, children }) };
      if (name === "../../notices/navigation") return { sourcePath: (id: string) => "/notices/sources/" + encodeURIComponent(id) };
      if (name === "./shared") return { urlWith };
      assert.fail("Unexpected terminal dependency: " + name);
    },
  });
  return exports;
}
const { TerminalHeader, TerminalNoticeTable, TerminalPagination } = components();
const source: NoticeSource = {
  source_id: "see", display_name: "경북대 전자공학부", public_url: "https://example.edu",
  description: "", category: "학과", state: "active",
};
const one: Notice = {
  notice_id: "see:001", source, title: "2026년 장학금 신청 & 접수",
  category: "장학", url: "https://example.edu/notice/1",
  published_at: "2026-10-26T15:00:00.000Z", first_seen_at: "2026-10-26T15:01:00.000Z",
  display_at: "2026-10-26T15:00:00.000Z", has_attachment: true, is_fixed: true,
};
const two: Notice = {
  ...one, notice_id: "knu:002", source: { ...source, source_id: "knu-main", display_name: "경북대학교" },
  title: "2026학년도 학사일정", category: "학사", url: null, published_at: null,
  display_at: "2026-10-27T02:00:00.000Z", has_attachment: false, is_fixed: false,
};
const html = (Component: any, props: Record<string, unknown>) => load(renderToStaticMarkup(jsxRuntime.jsx(Component, props)));

test("terminal header labels page-scoped counts and does not fabricate total rows or views", () => {
  const $ = html(TerminalHeader, { title: "전체 공지", visible: 2, sourceCount: 11, categories: 2, page: 2, pageSize: 50 });
  assert.equal($("h1").length, 1);
  assert.equal($("h1").text(), "AICHIVE·TERM");
  assert.equal($("h1").attr("aria-label"), "전체 공지 · AICHIVE 공지 터미널");
  assert.match($(".dt-stats").text(), /현재 페이지 공지2/);
  assert.match($(".dt-stats").text(), /지원 출처11/);
  assert.match($(".dt-stats").text(), /현재 페이지 분류2/);
  assert.match($(".dt-stats").text(), /PAGE2/);
  assert.match($(".dt-stats").text(), /ROWS51–52/);
  assert.equal($(".dt-clock-live").text(), "FEED");
  assert.doesNotMatch($(".dt-stats").text(), /전체 건수|조회수/);
});

test("terminal table exposes accessible columns and safe notice links in Korean time", () => {
  const $ = html(TerminalNoticeTable, { notices: [one, two] });
  assert.deepEqual($("thead th").map((_, el) => $(el).text()).get(), ["날짜", "출처", "분류", "제목", "첨부"]);
  assert.equal($("thead th[scope=col]").length, 5);
  assert.equal($("tbody tr").length, 2);
  const rows = $("tbody tr");
  assert.match(rows.eq(0).find("time").text(), /26\/10\/27/);
  assert.equal(rows.eq(0).find("time").attr("datetime"), one.display_at);
  assert.equal(rows.eq(0).find(".dt-src").attr("href"), "/notices/sources/see");
  assert.equal(rows.eq(0).find(".dt-src-tick").text(), "경대전자공지");
  assert.equal(rows.eq(0).find("a.dt-title").attr("href"), "/notices/detail/see%3A001");
  assert.equal(rows.eq(0).find("a.dt-title").text(), one.title);
  assert.equal(rows.eq(0).find(".dt-fixed").text(), "고정");
  assert.equal(rows.eq(0).find(".dt-clip").attr("aria-label"), "첨부 있음");
  const original = rows.eq(0).find("a.dt-original");
  assert.equal(original.attr("href"), one.url);
  assert.equal(original.attr("target"), "_blank");
  assert.match(original.attr("rel") ?? "", /noopener/);
  assert.match(original.attr("rel") ?? "", /noreferrer/);
  assert.equal(rows.eq(1).find("time").attr("title"), "최초 관측일");
  assert.equal(rows.eq(1).find(".dt-original, .dt-fixed").length, 0);
  assert.equal(rows.eq(1).find(".dt-clip-off").attr("aria-label"), "첨부 없음");
});

test("terminal pagination preserves all GET filters and disables unavailable navigation", () => {
  const filters = { source: "see", category: "장학 & 지원", q: "2026 신청" };
  const $ = html(TerminalPagination, { path: "/notices/all", page: 2, hasMore: true, filters, visible: 2 });
  const links = $("nav[aria-label='페이지 이동'] a");
  assert.equal(links.length, 2);
  for (const [index, expectedPage] of [[0, "1"], [1, "3"]] as const) {
    const href = links.eq(index).attr("href");
    assert(href);
    const url = new URL(href, "https://aichive.example");
    assert.equal(url.pathname, "/notices/all");
    assert.equal(url.searchParams.get("page"), expectedPage);
    for (const [key, value] of Object.entries(filters)) assert.equal(url.searchParams.get(key), value);
  }
  const first = html(TerminalPagination, { path: "/notices", page: 1, hasMore: true, filters: {}, visible: 50 });
  assert.equal(first("nav a").length, 1);
  assert.equal(first(".dt-pg-off").length, 1);
  const last = html(TerminalPagination, { path: "/notices", page: 3, hasMore: false, filters: {}, visible: 7 });
  assert.equal(last("nav a").length, 1);
  assert.equal(last(".dt-pg-off").length, 1);
});

test("feed integrates the existing terminal stylesheet only within notice layout", () => {
  const layout = readFileSync("src/app/notices/layout.tsx", "utf8");
  const feed = readFileSync("src/app/notices/feed-view.tsx", "utf8");
  const css = readFileSync("src/app/designs.css", "utf8");
  const overrides = readFileSync("src/app/notices/terminal-overrides.css", "utf8");
  assert.match(layout, /import "\.\.\/designs\.css"/);
  assert.match(layout, /import "\.\/terminal-overrides\.css"/);
  assert.match(feed, /data-design="datatable"/);
  assert.match(feed, /method="get"/);
  assert.match(feed, /<TerminalNoticeTable notices=\{data\.notices\}/);
  assert.match(feed, /<TerminalPagination /);
  for (const token of [".dt-topbar", ".dt-cmd", ".dt-table", ".dt-footbar"]) assert(css.includes(token), "missing original terminal style " + token);
  assert.match(overrides, /max-width: 720px/);
  assert.match(overrides, /:focus-visible/);
});
