import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { endDb, initSchema } from "../../src/lib/db";
import { SOURCES } from "../../src/sources/config";
import type { SourceConfig } from "../../src/lib/types";

export async function memoryDatabase(ids: string[] | null = SOURCES.map(s => s.id)): Promise<void> {
  await endDb();
  process.env.DB_DRIVER = "pglite";
  process.env.PGLITE_DATA = "memory://";
  process.env.DATABASE_URL = "";
  await initSchema(await readFile("db/schema.sql", "utf8"));
  if (ids === null) return; // Explicit local-only legacy compatibility fixture.
  assert.ok(ids.every(id => SOURCES.some(s => s.id === id)));
  await initSchema(`create schema notice_private;
    create table public.notice_sources(source_id text primary key,state text not null,public_url text);
    create table notice_private.collectors(source_id text primary key references public.notice_sources);
    ${ids.map(id => `insert into public.notice_sources values('${id}','active','http://169.254.169.254/never-fetch');
      insert into notice_private.collectors values('${id}');`).join("\n")}`);
}

// Synthetic offline HTML extends the shapes already used in date-parsing and
// notices/ingestion tests. The actual registry/adapters remain unchanged.
export function fixtureHtml(source: SourceConfig, title = "합성 공지 행사일 2026.12.31."): string {
  let row: string;
  switch (source.platform) {
    case "gnuboard":
      row = `<tr><td class="td_subject"><a href="?bo_table=${new URL(source.listUrl).searchParams.get("bo_table")}&amp;wr_id=9001">${title}</a></td><td class="td_datetime">2026-01-03</td></tr>`;
      return `<table><tbody>${row}${row}</tbody></table>`; // Pinned/list duplicate.
    case "knu-wbbs":
      row = `<tr><td class="subject"><a ${source.id === "knu-main" ? 'href="?btin.doc_no=9001&amp;btin.note_div=row"' : 'href="#" onclick="doRead(1, 0, 9001)"'}>${title}</a></td><td class="date">2026-01-03</td></tr>`;
      break;
    case "see":
      row = `<tr><td>1</td><td><a href="?pg=vv&amp;fidx=9001&amp;gtid=notice">${title}</a></td><td>합성 작성자</td><td>2026-01-03</td><td>3</td></tr>`;
      break;
    case "home-knu-cms":
      row = `<tr><td>1</td><td><a href="sub.htm?mode=view&amp;mv_data=${Buffer.from("idx=9001").toString("base64")}${source.id === "library" ? "||" : ""}">${title}</a></td><td class="writer">합성 작성자</td><td class="date">2026-01-03</td></tr>`;
      break;
    case "kosaf":
      row = `<tr><td><a href="/ko/notice.do?seqNo=9001">${title}</a></td><td class="day">2026.01.03</td></tr>`;
      break;
    default: throw new Error("Unexpected fixture adapter");
  }
  return `<table><tbody>${row}</tbody></table>`;
}

export function fixtureFetch(fail = new Set<string>()) {
  const original = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    const source = SOURCES.find(s => {
      const configured = new URL(s.listUrl);
      return configured.origin === url.origin && configured.pathname === url.pathname &&
        [...configured.searchParams].every(([key, value]) => url.searchParams.get(key) === value);
    });
    assert.ok(source, "Only existing repository targets may reach the offline fixture");
    calls.push(source.id);
    return new Response(fail.has(source.id) ? "<table></table>" : fixtureHtml(source), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  };
  return { calls, restore() { globalThis.fetch = original; } };
}

export async function rejectDdl(): Promise<void> {
  await initSchema(`create function public.reject_test_ddl() returns event_trigger language plpgsql as $$
    begin raise exception 'DDL_FORBIDDEN_IN_COLLECTION'; end $$;
    create event trigger test_no_ddl on ddl_command_start execute function public.reject_test_ddl();`);
}
