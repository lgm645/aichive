import { resolve } from "node:path";
import postgres from "postgres";
import { SOURCES } from "../src/sources/config";
import { executeDbCheck, executeScrape } from "../src/scraper/cli";

export const COLLECTOR_ROLE = "aichive_notice_collect_haksa";
const HOST = "aws-0-ap-northeast-2.pooler.supabase.com";
const LIST = "https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42&pageIndex=1";
const fail = (code: string): never => { throw new Error(code); };

type Stage = "VALIDATION" | "IDENTITY" | "DB_CHECK" | "COLLECTION";
const knownCodes = new Set([
  "COLLECTOR_REVISION_INVALID", "COLLECTOR_POLICY_NOT_APPROVED", "COLLECTOR_DB_MODE_INVALID",
  "COLLECTOR_TARGET_INVALID", "COLLECTOR_SOURCE_CHANGED", "COLLECTOR_ROLE_INVALID",
  "COLLECTOR_HTTP_SCOPE_INVALID", "COLLECTOR_HTTP_LIMIT", "COLLECTOR_DIAGNOSTIC_INVALID",
  "DB_CONNECTION_FAILED", "DB_SCHEMA_NOT_READY", "DB_METADATA_NOT_READY", "DB_REGISTRY_NOT_READY",
]);
const connectionCodes = new Set(["28P01", "28000", "3D000", "42501", "ENOTFOUND", "ECONNREFUSED", "ETIMEDOUT", "EAI_AGAIN"]);
function sanitizedReason(error: unknown): string {
  if (error instanceof Error && knownCodes.has(error.message)) return error.message;
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string"
      && connectionCodes.has(error.code)) return error.code;
  return "UNKNOWN";
}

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

export async function checkIdentity(url: string): Promise<void> {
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
  let stage: Stage = "VALIDATION";
  try {
    if (env.COLLECTOR_DIAGNOSTIC_ONLY !== undefined &&
        !["true", "false"].includes(env.COLLECTOR_DIAGNOSTIC_ONLY))
      fail("COLLECTOR_DIAGNOSTIC_INVALID");
    const url = validateOperation(env);
    stage = "IDENTITY";
    await io.identity(url);
    stage = "DB_CHECK";
    if (await io.check() !== 0) return 1;
    // Explicit read-only diagnostic: never call the HTTP adapter or write metadata/notices.
    if (env.COLLECTOR_DIAGNOSTIC_ONLY === "true") {
      console.log("COLLECTOR_READONLY_DIAGNOSTIC_READY");
      return 0;
    }
    stage = "COLLECTION";
    globalThis.fetch = boundedFetch(original);
    return await io.collect(["--source", "knu-haksa"]);
  } catch (error) {
    // Never serialize foreign errors: they may contain a connection URL or password.
    console.error(`COLLECTOR_${stage}_FAILED_${sanitizedReason(error)}`);
    return 1;
  } finally { globalThis.fetch = original; }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve("scripts/collect-haksa.ts")) {
  void collectOnce().then(code => { process.exitCode = code; });
}
