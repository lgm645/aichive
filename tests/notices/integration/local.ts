import { spawn } from "node:child_process";
import { localStackEnvironment } from "../../auth/integration/local-stack";
import { localIntegrationTarget } from "../../auth/integration/target";
const mode = process.argv[2];
try {
  if (mode === "manual-serve") { void import("./manual-server"); }
  else {
  if (!mode || !["serve", "provider", "http", "browser", "migrations", "manual-refresh", "manual-refresh-http"].includes(mode)) throw new Error("Choose a supported local notice integration mode");
  const env = localStackEnvironment(), target = localIntegrationTarget(env);
  const args = mode === "serve" ? ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", "3100"]
    : [...(mode.startsWith("manual-") ? ["--conditions=react-server"] : []), "--import", "tsx", `tests/notices/integration/${mode}.ts`];
  // The production test app and ingestion use exactly the same guarded local DB.
  const child = spawn(process.execPath, args, { env: { ...env, DB_DRIVER: "postgres", DATABASE_URL: target.database, ...(mode.startsWith("manual-") ? { AICHIVE_MANUAL_COLLECTION_LOCAL: "1" } : {}) }, stdio: "inherit", windowsHide: true });
  child.on("exit", code => { process.exitCode = code ?? 1; });
  }
} catch { console.error("BLOCKED local notice integration: dedicated stack/CLI/loopback required (values suppressed)"); process.exitCode = 2; }
