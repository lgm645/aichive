import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import * as healthModule from "../../src/notices/collection-health";
import type { NoticeSource } from "../../src/notices/public";

const exports: Record<string, any> = {};
runInNewContext(ts.transpileModule(readFileSync("src/app/notices/collection-health.tsx","utf8"), {
  compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},
}).outputText, {exports, require(name:string) {
  if (name === "react/jsx-runtime") return jsxRuntime;
  if (name === "../../notices/collection-health") return healthModule;
  if (name === "./notices.module.css") return {default:{}};
  assert.fail("Unexpected dependency: " + name);
}});
const { SourceHealth, CollectionStatus } = exports;
const source: NoticeSource = {source_id:"cse",display_name:"컴퓨터학부",public_url:null,description:"",category:"학과",state:"active"};
const now=Date.now();
const stale:healthModule.CollectionHealth={source_id:"cse",status:"failed",last_attempt_at:new Date(now-1000).toISOString(),
  last_finished_at:new Date(now).toISOString(),last_success_at:new Date(now-healthModule.staleAfterMs-1000).toISOString()};
const html=(Component:any,props:Record<string,unknown>)=>load(renderToStaticMarkup(jsxRuntime.jsx(Component,props)));

test("source freshness shows stale failure with the retained successful timestamp and clear absent/unavailable/paused states",()=>{
  const $=html(SourceHealth,{source,health:new Map([["cse",stale]]),now});
  assert.match($.text(),/갱신 지연 · 최근 수집 실패/);
  assert.equal($("time").attr("datetime"),stale.last_success_at);
  assert.match(html(SourceHealth,{source,health:new Map()}).text(),/수집 성공 기록 없음/);
  assert.match(html(SourceHealth,{source,health:null}).text(),/갱신 상태를 확인할 수 없습니다/);
  assert.match(html(SourceHealth,{source:{...source,state:"paused"},health:null}).text(),/신규 수집 중단/);
});
test("feed status exposes problems without expanding details; refresh is a GET preserving search and page",()=>{
  const filters={source:"cse",q:"장학 & 지원",category:"장학",page:2};
  const $=html(CollectionStatus,{sources:[source],health:new Map([["cse",stale]]),path:"/notices",filters});
  assert.match($("[role=status]").text(),/갱신 지연 1개 · 최근 실패 1개 · 성공 기록 없음 0개/);
  assert.equal($("form").attr("method"),"get"); assert.equal($("form").attr("action"),"/notices");
  for(const [key,value] of Object.entries(filters)) assert.equal($(`input[name='${key}']`).val(),String(value));
  assert.match($("button").text(),/저장된 공지 새로고침/);
  assert.equal($("form[action='/api/refresh']").length,0);
});
