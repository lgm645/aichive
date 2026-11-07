import { resolve } from "node:path";
import { batchListUrls, boundedBatchFetch } from "./collect-all-once";
import { checkIdentity, validateOperation } from "./collect-haksa";
import { executeDbCheck, executeScrape } from "../src/scraper/cli";
import { activeCollectorIds, beginCollectionAttempt, checkCollectionHealth, endDb, finishCollectionAttempt } from "../src/lib/db";
import { SOURCES } from "../src/sources/config";
import { runScrape, type RunResult } from "../src/sources/run";
import { requestFetcher } from "../src/sources/request-fetch";
import { withCollectorTransport } from "./collector-transport";

export function validateHourly(env: Record<string,string|undefined>): string {
  const diagnostic = env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.COLLECTOR_DIAGNOSTIC_ONLY === "true";
  if (env.GITHUB_REPOSITORY !== "lgm645/aichive" ||
      !["schedule","workflow_dispatch"].includes(env.GITHUB_EVENT_NAME ?? "") ||
      (!diagnostic && env.AICHIVE_COLLECTION_ENABLED !== "true")) throw new Error("HOURLY_DISABLED_OR_EVENT_INVALID");
  if (!["true","false"].includes(env.COLLECTOR_DIAGNOSTIC_ONLY ?? "")) throw new Error("HOURLY_MODE_INVALID");
  // The revision variable pins the reviewed executable even if main later moves.
  // Run only that checkout; cron's event SHA is not evidence of review approval.
  if (env.COLLECTOR_CHECKOUT_SHA !== env.EXPECTED_SHA) throw new Error("HOURLY_CHECKOUT_INVALID");
  return validateOperation({ ...env, GITHUB_SHA: env.COLLECTOR_CHECKOUT_SHA });
}

const defaults = {
  identity: checkIdentity, readiness: executeDbCheck,
  scope: async (_url: string) => {
    const active = await activeCollectorIds(true);
    if (!active || !active.size || [...active].some(id => !SOURCES.some(s => s.id === id))) throw new Error("HOURLY_SCOPE_INVALID");
  },
  health: checkCollectionHealth, close: endDb,
  collect: (expandedSources: readonly string[]) => withCollectorTransport(async transportSend => {
    const send=expandedSources.length?transportSend:boundedBatchFetch(transportSend,batchListUrls());
    const network=requestFetcher({timeoutMs:600000,sourceTimeoutMs:180000,requestTimeoutMs:30000,expandedSources,io:{send},
      onDiagnostic:record=>console.log("[collector-http] "+JSON.stringify(record))});
    return executeScrape(["--all"], {
    run: (opts, onResult) => runScrape({ ...opts, expandedSources, fenceWrites:true,concurrentHosts:true,
      onSourceFailure:record=>console.log("[collector-source] "+JSON.stringify(record)),
      sourceFetcher:network.forSource,
      retryPolicy:(source,token)=>({delaysMs:[10000,30000],signal:network.signalForSource(source,token),
        timeoutManagedByFetcher:true}),lifecycle: {
      start: beginCollectionAttempt,
      finish: (source: string, token: string, r: RunResult) =>
        finishCollectionAttempt(source, token, r.status === "success" ? null : r.error ?? "COLLECTION_HEALTH_FAILED"),
    } }, onResult),
  }); }),
};
export async function collectHourly(env: Record<string,string|undefined> = process.env, io = defaults): Promise<number> {
  let stage = "VALIDATION";
  let code = 1;
  try {
    const url = validateHourly(env); batchListUrls();
    const expandedSources = env.AICHIVE_COLLECTION_PAGINATED_SOURCES?.trim()
      ? env.AICHIVE_COLLECTION_PAGINATED_SOURCES.split(",").map(id=>id.trim()) : [];
    if (new Set(expandedSources).size !== expandedSources.length ||
        expandedSources.some(id=>!SOURCES.some(s=>s.id===id&&s.enabled))) throw new Error("HOURLY_PAGINATION_SCOPE_INVALID");
    stage = "IDENTITY"; await io.identity(url);
    stage = "READINESS"; if (await io.readiness() !== 0) throw new Error();
    stage = "SCOPE"; await io.scope(url);
    stage = "HEALTH"; await io.health();
    if (env.COLLECTOR_DIAGNOSTIC_ONLY === "true") {
      console.log("HOURLY_READONLY_DIAGNOSTIC_READY"); code = 0;
    } else {
      stage = "COLLECTION";
      code = await io.collect(expandedSources);
    }
  } catch {
    console.error(`HOURLY_${stage}_FAILED`); code = 1;
  } finally {
    await io.close().catch(() => { console.error("HOURLY_CLOSE_FAILED"); code = 1; });
  }
  return code;
}
if (process.argv[1] && resolve(process.argv[1]) === resolve("scripts/collect-hourly.ts")) {
  void collectHourly().then(code => { process.exitCode = code; });
}
