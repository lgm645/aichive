import { mkdirSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import postgres from "postgres";
import { localStackEnvironment } from "../../auth/integration/local-stack";
import { localIntegrationTarget } from "../../auth/integration/target";

async function run() {
  const env = localStackEnvironment(), target = localIntegrationTarget(env), origin = new URL(target.origin);
  const sql = postgres(target.database, { max: 1 });
  // Public synthetic credential, valid only in the guarded disposable local DB.
  const password = "Synthetic-QA81-Local-Only!", writer = new URL(target.database);
  writer.username = "aichive_notice_manual"; writer.password = password;
  try {
    const [row] = await sql`select format('alter role aichive_notice_manual login password %L',${password}::text) statement`;
    await sql.unsafe(row.statement);
    mkdirSync(".recon/manual-refresh", { recursive: true });
    writeFileSync(".recon/manual-refresh/control.json", JSON.stringify({ version: 1 }));
    const child = spawn(process.execPath, ["--import", "tsx", "--import", "./tests/notices/integration/manual-upstream.ts",
      "node_modules/next/dist/bin/next", "start", "--hostname", origin.hostname, "--port", origin.port],
      { env: { ...env, DB_DRIVER: "postgres", DATABASE_URL: target.database, AICHIVE_MANUAL_COLLECTION_LOCAL: "1",
        AICHIVE_MANUAL_COLLECTION_ENABLED: "true", AICHIVE_MANUAL_COLLECTOR_DATABASE_URL: writer.toString() }, stdio: "inherit", windowsHide: true });
    const code = await new Promise<number>(resolve => child.on("exit", value => resolve(value ?? 1)));
    process.exitCode = code;
  } finally {
    try { await sql`alter role aichive_notice_manual nologin password null`; } finally { await sql.end(); }
  }
}
run().catch(() => { console.error("BLOCKED local synthetic manual server (values suppressed)"); process.exitCode = 2; });
