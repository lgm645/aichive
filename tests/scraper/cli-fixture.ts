// Executed only by configuration/reliability tests. No fixture is production code.
import { Socket } from "node:net";
import { initSchema } from "../../src/lib/db";
import { SOURCES } from "../../src/sources/config";
import { ADAPTERS } from "../../src/sources/registry";
import { fixtureFetch, memoryDatabase, rejectDdl } from "./fixtures";

const mode = process.argv[2];
process.argv.splice(2, 1);
process.env.DOTENV_CONFIG_PATH = ".recon/absent-collection-test-env";
process.env.GITHUB_ACTIONS = "true";
let sockets = 0;
Socket.prototype.connect = function (this: Socket) {
  sockets++;
  // No native connect/DNS call. Model a transport failure for one synthetic URL.
  process.nextTick(() => this.destroy(new Error("synthetic-password postgres://fake:synthetic-token@db.invalid/test")));
  return this;
} as typeof Socket.prototype.connect;
process.on("exit", () => console.log(`TEST_SOCKET_CALLS=${sockets}`));

async function main() {
  if (["required", "invalid", "connect-error", "init-invalid"].includes(mode)) {
    process.env.DB_DRIVER = "postgres";
    process.env.DATABASE_URL = mode === "connect-error" ? "postgres://fake:synthetic-token@db.invalid/test" :
      mode === "invalid" ? "postgres://fake:synthetic-password@/test" : "";
    if (mode === "init-invalid") await import("../../src/scraper/db-init");
    else await import("../../src/scraper/db-check");
    return;
  }
  process.env.DB_DRIVER = "pglite";
  process.env.PGLITE_DATA = "memory://";
  process.env.DATABASE_URL = "";
  if (mode !== "unready") await memoryDatabase(mode === "zero" ? [] : ["cse", "see"]);
  for (const source of SOURCES) source.options = { ...source.options, delayMs: 0 };
  const fail = new Set(mode === "partial" ? ["cse"] : ["total", "single"].includes(mode) ? ["cse", "see"] : []);
  const fetcher = fixtureFetch(fail);
  if (mode === "empty-message") ADAPTERS.gnuboard.fetchList = async () => { throw new Error(""); };
  if (mode === "metadata") await initSchema(`create function reject_test_meta() returns trigger language plpgsql as $$
    begin raise exception 'synthetic-password postgres://fake:synthetic-token@db.invalid/test'; end $$;
    create trigger reject_meta before update on app_meta for each row execute function reject_test_meta();`);
  if (mode !== "unready") await rejectDdl();
  process.on("exit", () => console.log(`TEST_FIXTURE_FETCHES=${fetcher.calls.length}`));
  await import("../../src/scraper/scrape");
}

main().catch(() => { console.error("TEST_SETUP_FAILED"); process.exitCode = 99; });
