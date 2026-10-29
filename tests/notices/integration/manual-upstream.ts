import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { localIntegrationTarget } from "../../auth/integration/target";
import { SOURCES } from "../../../src/sources/config";
import { sourceListUrl } from "../../../src/sources/request-fetch";
import { fixtureHtml } from "../../scraper/fixtures";

// Preload only in the separately started, explicitly guarded local test process.
localIntegrationTarget(process.env);
if (process.env.AICHIVE_MANUAL_COLLECTION_LOCAL !== "1") throw new Error("Local manual fixture opt-in required");
mkdirSync(".recon/manual-refresh", { recursive: true });
const original = globalThis.fetch, counts: Record<string, number> = {};
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return original(input, init);
  const source = SOURCES.find(s => s.enabled && sourceListUrl(s.id) === url.href);
  if (!source) throw new Error("Unexpected external fixture request blocked");
  const control = JSON.parse(readFileSync(".recon/manual-refresh/control.json", "utf8"));
  counts[source.id] = (counts[source.id] ?? 0) + 1;
  writeFileSync(".recon/manual-refresh/fetch-counts.json", JSON.stringify(counts));
  if (Number.isFinite(control.slowMs) && control.slowMs > 0) await new Promise(resolve => setTimeout(resolve, Math.min(60000, control.slowMs)));
  return new Response(control.failSources?.includes(source.id) ? "<table></table>" : fixtureHtml(source, `자동 검증 공지 버전${control.version ?? 1}`),
    { headers: { "content-type": "text/html; charset=utf-8" } });
};
