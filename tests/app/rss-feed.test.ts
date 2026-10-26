import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { authConfig } from "../../src/platform/auth/config";
import { NoticeError, type Notice } from "../../src/notices/public";
import { safeNoticeUrl } from "../../src/notices/validation";

const file = readFileSync("src/app/feed.xml/route.ts", "utf8");
const source = ts.transpileModule(file, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function notice(n: number): Notice {
  return {
    notice_id: (n === 0 ? "knu-main:" : "knu-haksa:") + n,
    title: n === 0 ? "학사 & <중요> \"안내\"" : "학사 공지 " + n,
    category: "학사",
    source: { source_id: n === 0 ? "knu-main" : "knu-haksa", display_name: "학사&공지", public_url: "https://www.knu.ac.kr", description: "", category: "학사", state: "active" },
    url: n === 0 ? "/go/knu-main?doc_no=1&note_div=row" : "https://www.knu.ac.kr/notices/" + n,
    published_at: "2026-10-25T00:00:00+09:00",
    first_seen_at: "2026-10-26T00:00:00+09:00",
    display_at: "2026-10-25T00:00:00+09:00",
    has_attachment: false,
    is_fixed: false,
  };
}

function route(options: {
  pages?: Record<number, { notices: Notice[]; has_more: boolean }>;
  error?: Error;
  appOrigin?: string;
} = {}) {
  const requests: Array<Record<string, unknown>> = [];
  let clientUses = 0;
  const exported: Record<string, any> = {};
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_fixture",
    APP_ORIGIN: options.appOrigin ?? "https://aichive.example",
  };
  const client = { rpc: () => assert.fail("Mocked publicFeed must not call a real provider") };
  runInNewContext(source, {
    exports: exported,
    process: { env },
    Response, URL, Date, encodeURIComponent,
    require(name: string) {
      if (name === "server-only") return {};
      if (name === "../../platform/auth/config") return { authConfig };
      if (name === "../../platform/auth/server") return {
        serverAuthClient(config: { origin: string; publishableKey: string }, cookies: { getAll: () => unknown[]; setAll: (...args: unknown[]) => void }) {
          clientUses += 1;
          assert.equal(config.origin, env.APP_ORIGIN);
          assert.equal(cookies.getAll().length, 0, "RSS cannot inherit a caller's account session");
          return client;
        },
      };
      if (name === "../../notices/public") return { NoticeError };
      if (name === "../../notices/read") return {
        async publicFeed(actual: unknown, args: Record<string, unknown>) {
          assert.equal(actual, client);
          requests.push(args);
          if (options.error) throw options.error;
          const data = options.pages?.[Number(args.page)] ?? { notices: [], has_more: false };
          return { ...data, page: Number(args.page), page_size: 50 };
        },
      };
      if (name === "../../notices/validation") return { safeNoticeUrl };
      assert.fail("Unexpected RSS import: " + name);
    },
  });
  return { GET: exported.GET as (request: Request) => Promise<Response>, requests, clientUses: () => clientUses };
}

test("RSS uses anonymous paged public RPC with filters and at most 100 notices", async () => {
  const first = Array.from({ length: 50 }, (_, n) => notice(n));
  const second = Array.from({ length: 50 }, (_, n) => notice(n + 50));
  const app = route({ pages: { 1: { notices: first, has_more: true }, 2: { notices: second, has_more: true } } });
  const response = await app.GET(new Request("https://spoofed.example/feed.xml?source=knu-haksa&category=%ED%95%99%EC%82%AC&q=%EA%B3%B5%EC%A7%80"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/rss+xml; charset=utf-8");
  assert.deepEqual(app.requests.map(r => r.page), [1, 2]);
  assert(app.requests.every(r => r.source === "knu-haksa" && r.category === "학사" && r.q === "공지"));
  assert.equal(app.clientUses(), 1);
  const xml = await response.text();
  assert.equal((xml.match(/<item>/g) ?? []).length, 100);
  assert.match(xml, /<rss version="2.0"/);
  assert.match(xml, /학사 &amp; &lt;중요&gt; &quot;안내&quot;/);
  assert.match(xml, /https:\/\/aichive\.example\/go\/knu-main\?doc_no=1&amp;note_div=row/);
  assert.match(xml, /href="https:\/\/aichive\.example\/feed\.xml\?source=knu-haksa/);
  assert.doesNotMatch(xml, /spoofed\.example/);
  assert.doesNotMatch(xml, /postgresql:\/\//);
});

test("RSS stops after one RPC page and keeps a valid empty feed", async () => {
  const app = route({ pages: { 1: { notices: [], has_more: false } } });
  const response = await app.GET(new Request("https://aichive.example/feed.xml"));
  assert.equal(response.status, 200);
  assert.deepEqual(app.requests.map(r => r.page), [1]);
  assert.doesNotMatch(await response.text(), /<item>/);
});

test("RSS fails closed without config or when a public RPC fails", async () => {
  const missing = route({ appOrigin: "not-a-valid-origin" });
  const response = await missing.GET(new Request("https://aichive.example/feed.xml"));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { code: "RSS_UNAVAILABLE" });
  assert.equal(missing.clientUses(), 0);

  const rejected = route({ error: new NoticeError("invalid_input") });
  const invalid = await rejected.GET(new Request("https://aichive.example/feed.xml?q=invalid"));
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { code: "RSS_INVALID_FILTER" });

  const provider = route({ error: new Error("synthetic-secret-db-password") });
  const failed = await provider.GET(new Request("https://aichive.example/feed.xml"));
  assert.equal(failed.status, 503);
  assert.doesNotMatch(await failed.text(), /synthetic-secret|password/);
});

test("RSS route does not import direct DB connections, writer tokens, or environment-supplied SQL", () => {
  assert.doesNotMatch(file, /\b(?:getNoticesCached|databaseConfig|DATABASE_URL|SUPABASE_SECRET_KEY|DB_DRIVER)\b/);
  assert.doesNotMatch(file, /\b(?:claimRefresh|runScrape|initSchema|upsertNotices)\b/);
});
