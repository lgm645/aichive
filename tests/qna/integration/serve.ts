import { spawn } from "node:child_process";
import { localStackEnvironment } from "../../auth/integration/local-stack";
import { localIntegrationTarget } from "../../auth/integration/target";

try {
  const env = localStackEnvironment(), target = localIntegrationTarget(env), origin = new URL(target.origin);
  // Only a test-app listener can vary for OS-reserved ports. Supabase, database
  // and mail targets retain the repository's pinned loopback-only guard.
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", origin.hostname, "--port", origin.port || "80"],
    { env: { ...env, DB_DRIVER: "postgres", DATABASE_URL: target.database }, stdio: "inherit", windowsHide: true });
  child.on("exit", code => { process.exitCode = code ?? 1; });
} catch { console.error("BLOCKED Q&A local HTTP server: guarded isolated targets required; values suppressed"); process.exitCode = 2; }
