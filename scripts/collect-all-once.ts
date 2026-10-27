import { resolve } from "node:path";
import postgres from "postgres";
import { SOURCES } from "../src/sources/config";
import { executeDbCheck, executeScrape } from "../src/scraper/cli";
import { checkIdentity, validateOperation } from "./collect-haksa";

// Issue #55. These eleven independent list URLs are code-pinned; source
// registry URLs, admin metadata, extracted detail links and redirects never
// enlarge the network authority of this one-time manual workflow.
const EXPECTED: Record<string, readonly [platform: string, listUrl: string]> = {
  aic: ["home-knu-cms", "https://home.knu.ac.kr/HOME/aic/sub.htm?nav_code=aic1635293208"],
  cse: ["gnuboard", "https://cse.knu.ac.kr/bbs/board.php?bo_table=sub6_1_a&lang=kor"],
  "knu-haksa": ["knu-wbbs", "https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42"],
  "knu-main": ["knu-wbbs", "https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/list.action?bbs_cde=1&menu_idx=67"],
  knussw: ["home-knu-cms", "https://home.knu.ac.kr/HOME/knussw/sub.htm?nav_code=knu1619416593"],
  kosaf: ["kosaf", "https://www.kosaf.go.kr/ko/notice.do?pg=PTKONotice_List&naviParam=DN,08,01,00"],
  library: ["home-knu-cms", "https://kudos.knu.ac.kr/pages/sub.htm?nav_code=kud1641347165"],
  see: ["see", "https://see.knu.ac.kr/content/board/notice.html"],
  seeai: ["home-knu-cms", "https://home.knu.ac.kr/HOME/seeai/sub.htm?nav_code=see1667180581"],
  startup: ["gnuboard", "https://startup.knu.ac.kr/bbs/board.php?bo_table=noti2"],
  volunteer: ["home-knu-cms", "https://home.knu.ac.kr/HOME/volunteer/sub.htm?nav_code=vol1623744108"],
};
const fail = (code: string): never => { throw new Error(code); };
const paused = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

export function batchListUrls(): string[] {
  if (SOURCES.length !== 11 || Object.keys(EXPECTED).length !== 11)
    fail("COLLECTOR_BATCH_SOURCE_INVALID");
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const source of SOURCES) {
    const expected = EXPECTED[source.id];
    if (!expected || seen.has(source.id) || !source.enabled || source.platform !== expected[0] ||
        source.listUrl !== expected[1] || Number(source.options?.pages ?? 1) !== 1)
      fail("COLLECTOR_BATCH_SOURCE_INVALID");
    seen.add(source.id);
    const page = new URL(source.listUrl);
    if (source.platform === "knu-wbbs") page.searchParams.set("pageIndex", "1");
    else if (source.platform !== "home-knu-cms") page.searchParams.set("page", "1");
    urls.push(page.toString());
  }
  if (seen.size !== 11 || new Set(urls).size !== 11)
    fail("COLLECTOR_BATCH_SOURCE_INVALID");
  return urls;
}

// Reject all arbitrary or follow-up URLs, including RSS/detail/attachment
// requests. Retry budget is per exact list URL (not per host) and global.
export function boundedBatchFetch(
  send: typeof fetch,
  listUrls: readonly string[],
  pause: (ms: number) => Promise<void> = paused,
): typeof fetch {
  const allowed = new Set(listUrls);
  const counts = new Map<string, number>();
  const nextHost = new Map<string, number>();
  let total = 0;
  return async (input, init) => {
    const requestUrl: string = typeof input === "string"
      ? input : fail("COLLECTOR_BATCH_HTTP_SCOPE_INVALID");
    if (!allowed.has(requestUrl) || (init?.method ?? "GET") !== "GET" || init?.body)
      fail("COLLECTOR_BATCH_HTTP_SCOPE_INVALID");
    const count = (counts.get(requestUrl) ?? 0) + 1;
    if (++total > 33 || count > 3) fail("COLLECTOR_BATCH_HTTP_LIMIT");
    counts.set(requestUrl, count);
    const host = new URL(requestUrl).hostname;
    // In particular cse.knu.ac.kr advertises Crawl-delay: 10.
    const delay = host === "cse.knu.ac.kr" ? 10_000
      : host === "home.knu.ac.kr" ? 5_000 : 2_000;
    const wait = Math.max(0, (nextHost.get(host) ?? 0) - Date.now());
    if (wait > 0) await pause(wait);
    nextHost.set(host, Date.now() + delay);
    return send(requestUrl, { ...init, redirect: "error" });
  };
}

export async function verifyBatchScope(url: string): Promise<void> {
  const sql = postgres(url, { prepare: false, max: 1, ssl: "require", connect_timeout: 10,
    idle_timeout: 5, onnotice: () => {} });
  try {
    const rows = await sql`select s.source_id as id from public.notice_sources s
      join notice_private.collectors c using (source_id)
      where s.state='active' order by s.source_id`;
    const names = rows.map(r => String(r.id));
    const expected = Object.keys(EXPECTED).sort();
    if (names.length !== expected.length || names.some((name, i) => name !== expected[i]))
      fail("COLLECTOR_BATCH_SCOPE_INVALID");
  } finally { await sql.end({ timeout: 5 }); }
}

type Stage = "VALIDATION" | "IDENTITY" | "DB_CHECK" | "SCOPE" | "COLLECTION";
const safeMessages = new Set([
  "COLLECTOR_DIAGNOSTIC_INVALID", "COLLECTOR_REVISION_INVALID",
  "COLLECTOR_POLICY_NOT_APPROVED", "COLLECTOR_DB_MODE_INVALID",
  "COLLECTOR_TARGET_INVALID", "COLLECTOR_SOURCE_CHANGED",
  "COLLECTOR_ROLE_INVALID", "COLLECTOR_BATCH_SOURCE_INVALID",
  "COLLECTOR_BATCH_SCOPE_INVALID",
  "COLLECTOR_BATCH_HTTP_SCOPE_INVALID", "COLLECTOR_BATCH_HTTP_LIMIT",
]);
const safeCodes = new Set(["28P01", "28000", "3D000", "42501", "ENOTFOUND", "ECONNREFUSED", "ETIMEDOUT", "EAI_AGAIN"]);
function safeReason(error: unknown): string {
  if (error instanceof Error && safeMessages.has(error.message)) return error.message;
  if (error && typeof error === "object" && "code" in error &&
      typeof error.code === "string" && safeCodes.has(error.code)) return error.code;
  return "UNKNOWN";
}

const defaults = { identity: checkIdentity, check: executeDbCheck,
  scope: verifyBatchScope, collect: executeScrape };
export async function collectAllOnce(
  env: Record<string, string | undefined> = process.env,
  io = defaults,
): Promise<number> {
  const original = globalThis.fetch;
  let stage: Stage = "VALIDATION";
  try {
    if (env.COLLECTOR_DIAGNOSTIC_ONLY !== undefined &&
        !["true", "false"].includes(env.COLLECTOR_DIAGNOSTIC_ONLY))
      fail("COLLECTOR_DIAGNOSTIC_INVALID");
    // Inherits the proven exact-SHA/main/attempt-1/role/Secret/PG target guard.
    const url = validateOperation(env);
    const permitted = batchListUrls();
    stage = "IDENTITY";
    await io.identity(url);
    stage = "DB_CHECK";
    if (await io.check() !== 0) return 1;
    stage = "SCOPE";
    await io.scope(url);
    // Only an explicit false may authorize source requests and database writes.
    // Missing input is read-only, even for direct script execution.
    if (env.COLLECTOR_DIAGNOSTIC_ONLY !== "false") {
      console.log("COLLECTOR_BATCH_READONLY_DIAGNOSTIC_READY");
      return 0;
    }
    stage = "COLLECTION";
    globalThis.fetch = boundedBatchFetch(original, permitted);
    return await io.collect(["--all"]);
  } catch (error) {
    // Do not stringify foreign SQL/upstream errors, URLs or credentials.
    console.error("COLLECTOR_BATCH_" + stage + "_FAILED_" + safeReason(error));
    return 1;
  } finally {
    globalThis.fetch = original;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve("scripts/collect-all-once.ts")) {
  void collectAllOnce().then(code => { process.exitCode = code; });
}
