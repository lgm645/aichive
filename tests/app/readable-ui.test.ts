import { uiFixtureDependency } from "./ui-fixture-dependencies";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { load } from "cheerio";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as icons from "../../src/app/icons";
import * as publicQna from "../../src/qna/public";
import * as publicNotices from "../../src/notices/public";

function component(file: string, dependencies: Record<string, any> = {}) {
  const exports: Record<string, any> = {};
  runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
    exports, URLSearchParams, require(name: string) {
      const ui = uiFixtureDependency(name); if (ui !== undefined) return ui;
      if (name === "react/jsx-runtime") return jsx;
      if (name === "next/link") return { default: ({ children, ...props }: any) => jsx.jsx("a", { ...props, children }) };
      if (name.endsWith(".module.css")) return { default: {} };
      assert(Object.hasOwn(dependencies, name), name); return dependencies[name];
    },
  }); return exports;
}
const feed = component("src/app/notices/notice-feed.tsx", {
  "../../notices/public": publicNotices,
  "../../notices/navigation": { sourcePath: (id: string) => `/notices/sources/${encodeURIComponent(id)}` },
  "../icons": icons,
});
const source = { source_id: "test:source", display_name: "경북대학교 컴퓨터학부", state: "active" };
const notice = { notice_id: "test:notice", source, title: "모바일에서도 장학금 신청 방법과 제출 서류를 끝까지 읽을 수 있는 긴 공지 제목", category: "장학", display_at: "2026-10-27T16:00:00Z", published_at: null, has_attachment: true, is_fixed: true, url: "https://example.edu/notice" };
const html = (Component: any, props: any) => load(renderToStaticMarkup(jsx.jsx(Component, props)));

test("campus palette keeps the same three base colors in light and dark modes", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const colors = [...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(([hex]) => hex.length === 4 ? "#" + [...hex.slice(1)].map(char => char + char).join("") : hex.toLowerCase());
  assert.deepEqual([...new Set(colors)].sort(), ["#202124", "#c8102e", "#ffffff"]);
  assert.match(css, /prefers-color-scheme: dark/);
});

const qnaShared = component("src/app/qna/shared.tsx", { "../../qna/public": publicQna });
const questionFeed = component("src/app/qna/question-feed.tsx", { "../../qna/public": publicQna, "./shared": qnaShared, "../icons": icons });

test("campus question search keeps the selected category and category links preserve the query but reset page", () => {
  const $ = html(questionFeed.QuestionSearch, { q: "장학 & 서류", category: "scholarships" });
  assert.equal($("form").attr("method"), "get");
  assert.equal($("form").attr("action"), "/qna");
  assert.equal($('input[name="q"]').val(), "장학 & 서류");
  assert.equal($('input[name="category"]').val(), "scholarships");
  assert.equal($('[name="page"]').length, 0);
  assert.equal($('a[aria-current="page"]').text(), "장학·지원");
  $('nav a').each((_, link) => {
    const url = new URL($(link).attr("href")!, "https://example.test");
    assert.equal(url.searchParams.get("q"), "장학 & 서류");
    assert.equal(url.searchParams.has("page"), false);
  });
  assert.equal(new URL($("nav a").first().attr("href")!, "https://example.test").searchParams.has("category"), false);
});

test("campus question rows preserve complete titles, attribution and answer waiting semantics without claiming accuracy", () => {
  const title = "모바일에서도 제목을 끝까지 읽을 수 있는 전공 수업과 장학금에 관한 질문";
  const question = { question_id: "question", title, excerpt: "실제 질문의 미리보기", category: "courses", author: { nickname: "아카이버", cohort: 2026, withdrawn: false }, created_at: "2026-10-31T01:00:00Z", edited_at: null, is_mine: false, answer_count: 0 };
  const $ = html(questionFeed.QuestionFeed, { questions: [question] });
  assert.equal($("h2 a").text(), title);
  assert.equal($("h2 a").attr("href"), "/qna/question");
  assert.match($.text(), /2026학번.*아카이버/);
  const answers = $('a[href="/qna/question#answers-title"]');
  assert.equal(answers.text(), "답변 대기");
  assert.equal(answers.attr("data-waiting"), "true");
  assert(!$.text().includes("채택"));
  assert(!$.text().includes("정확성"));
  assert.equal($("p").text(), question.excerpt);
});

test("readable notice preserves complete Korean content, date provenance and original-link safety", () => {
  const $ = html(feed.ReadableNoticeList, { notices: [notice] });
  assert.equal($("h2 a").text(), notice.title);
  assert.equal($("h2 a").attr("href"), notice.url);
  assert.equal($("h2 a").attr("target"), "_blank");
  assert.equal($("h2 a").attr("rel"), "noopener noreferrer");
  assert.equal($("h2 a").attr("aria-label"), `${notice.title} 원문 새 탭에서 보기`);
  assert.equal($('a[href^="/notices/detail/"]').length, 0);
  assert.match($.text(), /최초 확인일.*2026.*10.*28/);
  assert.match($.text(), /게시일 미제공/);
  assert.match($.text(), /경북대학교 컴퓨터학부/);
  const original = $('a[target="_blank"]');
  assert.equal(original.attr("href"), notice.url);
  assert.equal(original.attr("rel"), "noopener noreferrer");
  assert.equal($("time").attr("datetime"), notice.display_at);
});

test("notice titles preserve the session redirect and explain unavailable originals without dead links", () => {
  const url = "/go/knu-main?doc_no=12345&note_div=row";
  const redirected = html(feed.ReadableNoticeList, { notices: [{ ...notice, source: { ...source, source_id: "knu-main" }, url }] });
  assert.equal(redirected("h2 a").attr("href"), url);
  assert.equal(redirected("h2 a").attr("target"), "_blank");
  assert.equal(redirected("h2 a").attr("rel"), "noopener noreferrer");
  const missing = html(feed.ReadableNoticeList, { notices: [{ ...notice, url: null }] });
  assert(missing("h2").text().includes(notice.title));
  assert.equal(missing("h2 a").length, 0);
  assert.equal(missing('a[target="_blank"], a[href^="/notices/detail/"]').length, 0);
  assert.match(missing.text(), /원문 링크 없음/);
  assert.equal(missing(`a[href="/notices/sources/test%3Asource"]`).length, 1);
});

test("notice search preserves GET filters, exposes applied filters and resets page on search", () => {
  const $ = html(feed.NoticeSearch, { path: "/notices/all", sources: [source], source: source.source_id, category: "장학 & 신청", q: "지원" });
  assert.equal($("form").attr("method"), "get");
  assert.equal($('input[name="q"]').val(), "지원");
  assert.equal($('select[name="source"]').val(), source.source_id);
  assert.equal($('input[name="category"]').val(), "장학 & 신청");
  assert.match($("summary").text(), /경북대학교 컴퓨터학부/);
  assert(!$("details").is("[open]"));
  assert.equal($('[name="page"]').length, 0);
  assert.equal($('a[href="/notices/all"]').text(), "검색 조건 지우기");
});

test("notice pager keeps encoded query values and never provides unavailable page links", () => {
  const filters = { source: "test:source", category: "장학 & 신청", q: "서류" };
  const $ = html(feed.NoticePager, { path: "/notices/all", page: 2, hasMore: true, filters, limit: 30, visible: 30 });
  $("nav a").each((i, a) => { const url = new URL($(a).attr("href")!, "https://example.test");
    assert.equal(url.searchParams.get("page"), i ? "3" : "1");
    assert.equal(url.searchParams.get("limit"), "30");
    for (const [k, v] of Object.entries(filters)) assert.equal(url.searchParams.get(k), v);
  });
  assert.equal($('[aria-current="page"]').text(), "2 페이지");
  assert.match($("footer p").text(), /31–60/);
  const end = html(feed.NoticePager, { path: "/notices/all", page: 1, hasMore: false, filters: {}, limit: 20, visible: 0 });
  assert.equal(end("nav a").length, 0); assert.equal(end('[aria-disabled="true"]').length, 2);
});

test("notice page size and search keep each other's settings and reset page", () => {
  const path = "/notices/all", filters = { source: source.source_id, category: "장학", q: "한글 & 서류" };
  const size = html(feed.NoticePageSizeForm, { path, filters, limit: 20 });
  assert.deepEqual(size("option").map((_, option) => size(option).val()).get(), ["10", "20", "30", "50"]);
  assert.equal(size("select").val(), "20");
  assert.equal(size("[name=page]").length, 0);
  for (const [key, value] of Object.entries(filters)) assert.equal(size(`[name=${key}]`).val(), value);
  const search = html(feed.NoticeSearch, { path, sources: [source], ...filters, limit: 30 });
  assert.equal(search("[name=limit]").val(), "30");
  assert.equal(search("a").attr("href"), path + "?limit=30");
});

const { AnswerCard } = component("src/app/qna/answer-card.tsx", {
  "../../qna/public": publicQna, "./shared": { AuthorTime: () => null },
  "../icons": icons,
  "./helpfulness-view": { HelpfulnessControls: () => null }, "./currentness-view": { CurrentnessControls: () => null },
});
for (const isMine of [false, true]) for (const canAccept of [false, true]) {
  test(`answer controls honor author and question-owner roles: own=${isMine}, questionOwner=${canAccept}`, () => {
    const $ = html(AnswerCard, { answer: { answer_id: "answer", question_id: "question", body: "합성 검토 답변", answer_type: "opinion", is_mine: isMine, revision_number: 1 }, canEdit: true, canAccept, token: "test", hasAccepted: false, sort: "oldest" });
    assert.equal($('a[href$="/edit"]').length, isMine ? 1 : 0);
    assert.equal($('a[href*="target_kind=user"]').length, isMine ? 0 : 1);
    assert.equal($('a[href*="target_kind=answer"]').length, 1);
    assert.equal($('input[value="accept_answer"]').length, canAccept ? 1 : 0);
    assert.equal($('a[href$="/delete"]').length, 0);
  });
}

const { CurrentnessControls } = component("src/app/qna/currentness-view.tsx", { "../../qna/public": publicQna });
test("evaluation disclosure promises voting only when the viewer can evaluate this revision", () => {
  for (const [canVote, isMine, sameRevision, expected] of [[false, false, false, false], [true, true, true, false], [true, false, false, false], [true, false, true, true]] as const) {
    const $ = html(CurrentnessControls, { answer: { ...notice, is_mine: isMine, revision_id: "r1", currentness: { valid_count: 0, changed_count: 0, inaccurate_count: 0 } }, canVote, mine: { revision_id: sameRevision ? "r1" : "old", value: null, token: null }, sort: "newest" });
    assert.equal($("summary").first().text().includes("평가하기"), expected);
    assert.equal($('form[aria-label="정보 현재성·정확성 평가 선택"]').length, expected ? 1 : 0);
  }
});
