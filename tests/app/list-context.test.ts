import assert from "node:assert/strict";
import test from "node:test";
import { listContext, listLocation, withListContext } from "../../src/ui/list-context";
import { queueMatches, queueQuery } from "../../src/ui/queue-filter";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { QueueList } from "../../src/ui/queue-list";
import { BackToList, ContextLink, ListContextProvider } from "../../src/ui/navigation-context";
import { ReadFailure } from "../../src/ui/read-failure";

test("list context preserves bounded filters/page without accepting arbitrary redirect targets",()=>{
  const source=listLocation("/qna",{q:"장학 & 신청",category:"scholarships",page:3,message:"private"});
  assert.equal(new URL(source,"https://aichive.example").searchParams.get("q"),"장학 & 신청");
  assert(!source.includes("message"));assert.equal(listContext(source),source);
  for(const value of ["https://elsewhere.example/qna","//elsewhere.example/qna","/qna\\evil","/qna/../notices","/qna?q=a&q=b","/qna?next=/login","/qna?q=%0A","/login","/qna#private","/qna?page=10001","/qna?q="+"x".repeat(121)])assert.equal(listContext(value,"/notices/sources"),"/notices/sources",value);
  assert.equal(listContext("/qna?page=10000"),"/qna?page=10000");
  assert.equal(listContext(["/qna"]),"/qna");
  for (const view of ["typo", "", "Questions"]) assert.equal(listContext("/qna/my-posts?view=" + view + "&page=2", ""), "");
  for (const view of ["questions", "answers"]) assert.equal(listContext("/qna/my-posts?view=" + view + "&page=2", ""), "/qna/my-posts?view=" + view + "&page=2");
});

test("detail context remains separate from body fields and retains exact answer fragment",()=>{
  const context="/qna/my-posts?view=answers&page=2";
  const url=new URL(withListContext("/qna/answer?answers=3#answer-id",context),"https://aichive.example");
  assert.equal(url.searchParams.get("returnTo"),context);assert.equal(url.searchParams.get("answers"),"3");assert.equal(url.hash,"#answer-id");
  assert.equal(withListContext("/qna/a","https://elsewhere.example"),"/qna/a");
  assert.equal(withListContext("https://example.edu/notice",context),"https://example.edu/notice");
});

test("loaded queue matching combines exact status with normalized text without changing record values",()=>{
  const text="합성 신청자 ＡＢＣ 123";
  assert(queueMatches(text,"pending","abc","pending"));assert(queueMatches(text,"pending"," 신청자 ",""));
  assert(!queueMatches(text,"pending","신청자","closed"));assert(!queueMatches(text,"pending","다른 사람","pending"));
  assert.equal(queueQuery(["one","two"]),"");assert.equal(queueQuery("a".repeat(121)).length,120);assert.equal(text,"합성 신청자 ＡＢＣ 123");
});

test("queue HTML preserves nonmatching form controls and the matched detail and paging destinations", () => {
  const content = (id: string) => createElement(ContextLink, { href: "/qna/moderation/" + id }, id);
  const html = renderToStaticMarkup(createElement(QueueList, {
    path: "/qna/moderation", label: "검토 대기열", query: "가람", status: "pending",
    paging: { page: 2, hasMore: true }, statuses: { pending: "접수됨", reviewing: "검토 중" },
    groups: [{ title: "사건", empty: "없음", entries: [
      { id: "case-a", text: "가람", status: "pending", content: content("case-a") },
      { id: "case-b", text: "나래", status: "reviewing", content: createElement("textarea", { name: "reason", defaultValue: "보존할 사유" }) },
    ] }],
  }));
  const dom = load(html);
  assert.match(dom('[role="status"]').text(), /1건 표시 \/ 불러온 2건/);
  assert.equal(dom("div[hidden] textarea").text(), "보존할 사유");
  const detail = new URL(dom('a[href^="/qna/moderation/case-a"]').attr("href")!, "https://aichive.example");
  const context = detail.searchParams.get("returnTo")!;
  const back = load(renderToStaticMarkup(createElement(ListContextProvider, { value: context, children: createElement(BackToList, { fallback: "/qna/moderation" }) })));
  const previous = new URL(dom("nav a").first().attr("href")!, "https://aichive.example");
  assert.equal(back("a").attr("href"), context);
  assert.deepEqual(Object.fromEntries(previous.searchParams), { q: "가람", status: "pending", page: "1" });
});

test("operator recovery shows the appropriate action and omits upstream diagnostics", () => {
  for (const code of ["unauthenticated", "forbidden", "not_found", "conflict", "unavailable"]) {
    const error = Object.assign(new Error("private upstream diagnostic"), { code });
    const html = renderToStaticMarkup(createElement(ReadFailure, { error, listHref: "/qna/moderation", retryHref: "/qna/moderation/case-a" }));
    const dom = load(html);
    assert(!html.includes("private upstream diagnostic"));
    assert.equal(dom('a[href^="/login?"]').length, code === "unauthenticated" ? 1 : 0);
    assert.equal(dom('a[href="/qna/moderation/case-a"]').length, ["unavailable", "conflict"].includes(code) ? 1 : 0);
    assert.equal(dom('a[href="/qna/moderation"]').length, 1);
  }
});
