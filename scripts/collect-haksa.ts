import { resolve } from "node:path";
import postgres from "postgres";
import { SOURCES } from "../src/sources/config";
import { executeDbCheck, executeScrape } from "../src/scraper/cli";

export const COLLECTOR_ROLE = "aichive_notice_collect_haksa";
const HOST = "aws-0-ap-northeast-2.pooler.supabase.com";
const LIST = "https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42&pageIndex=1";
const fail = (code: string): never => { throw new Error(code); };

// Validate before opening a connection. Never print the supplied URL/error.
export function validateOperation(env: Record<string, string | undefined>): string {
  if (env.GITHUB_REF !== "refs/heads/main" || env.GITHUB_RUN_ATTEMPT !== "1" ||
      !/^[a-f0-9]{40}$/.test(env.EXPECTED_SHA ?? "") || env.EXPECTED_SHA !== env.GITHUB_SHA)
    fail("COLLECTOR_REVISION_INVALID");
  if (env.POLICY_APPROVED !== "true") fail("COLLECTOR_POLICY_NOT_APPROVED");
  if (env.DB_DRIVER !== "postgres" || env.PG_POOL_MAX !== "1") fail("COLLECTOR_DB_MODE_INVALID");
  const raw = env.DATABASE_URL ?? "";
  if ((raw.match(/@/g) ?? []).length !== 1 || raw.includes("\\")) fail("COLLECTOR_TARGET_INVALID");
  try {
    const u = new URL(raw);
    if (!["postgres:", "postgresql:"].includes(u.protocol) || u.hostname !== HOST || u.port !== "5432" ||
        decodeURIComponent(u.username) !== `${COLLECTOR_ROLE}.hxxlyxcgkioadpqzdgnj` || !u.password ||
        u.pathname !== "/postgres" || u.search || u.hash) fail("COLLECTOR_TARGET_INVALID");
  } catch { fail("COLLECTOR_TARGET_INVALID"); }
  const source = SOURCES.find(s => s.id === "knu-haksa");
  if (!source?.enabled || source.platform !== "knu-wbbs" || source.options?.pages !== 1 ||
      source.listUrl !== LIST.replace("&pageIndex=1", "")) fail("COLLECTOR_SOURCE_CHANGED");
  return raw;
}

// Existing retry logic remains in fetchHtml. Cap actual requests, prevent redirects
// and reject every URL except the reviewed first list page (no detail/attachment fetch).
export function boundedFetch(send: typeof fetch): typeof fetch {
  let requests = 0;
  return async (input, init) => {
    if (typeof input !== "string" || input !== LIST || (init?.method ?? "GET") !== "GET" || init?.body)
      fail("COLLECTOR_HTTP_SCOPE_INVALID");
    if (++requests > 3) fail("COLLECTOR_HTTP_LIMIT");
    return send(input, { ...init, redirect: "error" });
  };
}

async function checkIdentity(url: string): Promise<void> {
  const sql = postgres(url, { prepare: false, max: 1, ssl: "require", connect_timeout: 10,
    idle_timeout: 5, onnotice: () => {} });
  try {
    const [row] = await sql`select current_user as name, current_database() as db,
      rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolbypassrls,rolconnlimit,
      exists(select 1 from pg_auth_members where member=r.oid) as memberships
      from pg_roles r where rolname=current_user`;
    if (!row || row.name !== COLLECTOR_ROLE || row.db !== "postgres" || row.rolconnlimit !== 1 ||
        [row.rolsuper,row.rolcreatedb,row.rolcreaterole,row.rolinherit,row.rolreplication,row.rolbypassrls,row.memberships].some(Boolean))
      fail("COLLECTOR_ROLE_INVALID");
  } finally { await sql.end({ timeout: 5 }); }
}

const defaults = { identity: checkIdentity, check: executeDbCheck, collect: executeScrape };
export async function collectOnce(env: Record<string, string | undefined> = process.env, io = defaults): Promise<number> {
  const original = globalThis.fetch;
  try {
    const url = validateOperation(env);
    await io.identity(url);
    if (await io.check() !== 0) return 1;
    globalThis.fetch = boundedFetch(original);
    return await io.collect(["--source", "knu-haksa"]);
  } catch {
    // Fixed summary only: postgres/network errors may contain credentials or URLs.
    console.error("COLLECTOR_PREFLIGHT_OR_EXECUTION_FAILED");
    return 1;
  } finally { globalThis.fetch = original; }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve("scripts/collect-haksa.ts")) {
  void collectOnce().then(code => { process.exitCode = code; });
}
