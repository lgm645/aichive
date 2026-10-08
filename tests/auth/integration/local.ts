import { spawn } from "node:child_process";
import path from "node:path";
import { localStackEnvironment } from "./local-stack";

const mode = process.argv[2];
const files: Record<string, string> = { provider: "run.ts", http: "http.ts", migrations: "migrations.ts", browser: "browser.ts", 'proof-browser': "proof-browser.ts", normalization: "normalization.ts" };
try {
  if (mode !== "serve" && !Object.hasOwn(files, mode ?? "")) throw new Error("Choose provider/http/migrations/browser/proof-browser/normalization/serve");
  const env = localStackEnvironment();
  const args = mode === "serve" ? ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", "3100"]
    : ["--import", "tsx", path.join("tests/auth/integration", files[mode!])];
  const child = spawn(process.execPath, args, { env, stdio: "inherit", windowsHide: true });
  child.on("exit", code => { process.exitCode = code ?? 1; });
} catch { console.error("BLOCKED repository local integration: confirm stack/CLI/loopback configuration (values suppressed)"); process.exitCode = 2; }
