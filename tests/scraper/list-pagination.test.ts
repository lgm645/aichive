import assert from "node:assert/strict";
import test from "node:test";
import { SOURCES } from "../../src/sources/config";
import { numberedListUrl } from "../../src/sources/list-pagination";
import { ADAPTERS } from "../../src/sources/registry";
import { requestFetcher } from "../../src/sources/request-fetch";
import { runScrape } from "../../src/sources/run";
import { endDb } from "../../src/lib/db";
import { memoryDatabase } from "./fixtures";

const cse = SOURCES.find(source => source.id === "cse")!;
const library = SOURCES.find(source => source.id === "library")!;
const rows = (ids: number[]) => `<table><tbody>${ids.map(id =>
  `<tr><td class="td_subject"><div class="bo_tit"><a href="?wr_id=${id}">Notice ${id}</a></div></td></tr>`
).join("")}</tbody></table>`;

function libraryPage(offset: number, extra = "") {
  const url = new URL(library.listUrl);
  const token = Buffer.from(`startPage=${offset}&nav_code=${url.searchParams.get("nav_code")}&site_code=kudos&code=notice&table=cs_bbs_data${extra}`).toString("base64");
  url.search = new URLSearchParams({ mv_data: token + "||" }).toString();
  return url.href;
}

test("numbered collection never exceeds ten pages and stops if a later page repeats IDs", async () => {
  const config = { ...cse, options: { pages: 100 } };
  let calls = 0;
  const fetchList = (end: number) => ADAPTERS.gnuboard.fetchList(config, {
    fetchHtml: async url => {
      assert.equal(url, numberedListUrl(cse, ++calls));
      return rows([100, Math.min(calls, end)]);
    },
    delay: async () => {},
  });
  assert.equal((await fetchList(20)).length, 11);
  assert.equal(calls, 10);
  calls = 0;
  assert.deepEqual((await fetchList(2)).map(item => item.externalId), ["100", "1", "2"]);
  assert.equal(calls, 3);
  const haksa = SOURCES.find(source => source.id === "knu-haksa")!;
  assert.equal(new URL(numberedListUrl(haksa, 2)).searchParams.get("btin.page"), "2");
});

test("CMS pagination follows the same board's next numeric link and keeps the first-page item", async () => {
  const next = libraryPage(10), detail = libraryPage(10, "&idx=5");
  const row = (id: number) => `<table><tr><td><a href="?mode=view&amp;mv_data=${Buffer.from("idx="+id).toString("base64")}">Notice ${id}</a></td></tr></table>`;
  const visited: string[] = [];
  const items = await ADAPTERS[library.platform].fetchList({ ...library, options: { pages: 10 } }, {
    fetchHtml: async url => {
      visited.push(url);
      if (url === library.listUrl) return row(1) + `<a href="${detail}">2</a><a href="${next}">2</a>`;
      return row(2) + `<a href="${libraryPage(60)}">3</a>`;
    },
    delay: async () => {},
  });
  assert.deepEqual(visited, [library.listUrl, next]);
  assert.deepEqual(items.map(item => item.externalId), ["1", "2"]);
});

test("request fence expands only approved registered list URLs with a bounded retry budget", async () => {
  const sent: string[] = [];
  const network = requestFetcher({ expandedSources: ["cse", "library"], io: {
    reserve: async () => 0, ready: async () => 0, pause: async () => {},
    send: async (input, init) => { assert.equal(init?.redirect, "error"); sent.push(String(input)); return new Response("fixture"); },
  } });
  const fetchCse = network.forSource("cse", "test"), fetchLibrary = network.forSource("library", "test");
  const see = SOURCES.find(source => source.id === "see")!;
  await assert.rejects(network.forSource("see", "test")(numberedListUrl(see, 2)), /HTTP_SCOPE_INVALID/);
  await assert.rejects(fetchCse(numberedListUrl(cse, 11)), /HTTP_SCOPE_INVALID/);
  await assert.rejects(fetchCse(numberedListUrl(cse, 2) + "&wr_id=1"), /HTTP_SCOPE_INVALID/);
  await assert.rejects(fetchLibrary(libraryPage(10, "&idx=1")), /HTTP_SCOPE_INVALID/);
  await assert.rejects(fetchLibrary(libraryPage(10).replace("kudos.knu.ac.kr", "example.invalid")), /HTTP_SCOPE_INVALID/);
  const second = numberedListUrl(cse, 2);
  for (let i = 0; i < 3; i++) await fetchCse(second);
  await assert.rejects(fetchCse(second), /HTTP_LIMIT/);
  await fetchLibrary(libraryPage(10));
  assert.deepEqual(sent, [second, second, second, libraryPage(10)]);
});

test("a later page failure persists earlier notices and remains visible in collection health", async () => {
  await memoryDatabase(["cse"]);
  try {
    const finished: string[] = [];
    const report = await runScrape({
      sourceId: "cse", expandedSources: ["cse"], concurrent: true, delayMs: 0,
      fetcher: async input => String(input) === numberedListUrl(cse, 1) ? new Response(rows([42])) : new Response(null, { status: 404 }),
      lifecycle: {
        start: async () => "fixture",
        finish: async (_source, _token, result) => { finished.push(result.error ?? "success"); },
      },
    });
    assert.equal(report.totalNew, 1);
    assert.equal(report.status, "failed");
    assert.deepEqual(finished, ["SOURCE_FETCH_FAILED"]);
  } finally { await endDb(); }
});
