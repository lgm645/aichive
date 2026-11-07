import assert from "node:assert/strict";
import test from "node:test";
import { listContext, listLocation, withListContext } from "../../src/ui/list-context";
import { queueMatches, queueQuery } from "../../src/ui/queue-filter";

test("list context preserves bounded filters/page without accepting arbitrary redirect targets",()=>{
  const source=listLocation("/qna",{q:"장학 & 신청",category:"scholarships",page:3,message:"private"});
  assert.equal(new URL(source,"https://aichive.example").searchParams.get("q"),"장학 & 신청");
  assert(!source.includes("message"));assert.equal(listContext(source),source);
  for(const value of ["https://elsewhere.example/qna","//elsewhere.example/qna","/qna\\evil","/qna/../notices","/qna?q=a&q=b","/qna?next=/login","/qna?q=%0A","/login","/qna#private","/qna?page=10001","/qna?q="+"x".repeat(121)])assert.equal(listContext(value,"/notices/sources"),"/notices/sources",value);
  assert.equal(listContext("/qna?page=10000"),"/qna?page=10000");
  assert.equal(listContext(["/qna"]),"/qna");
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
