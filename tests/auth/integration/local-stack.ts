import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { localIntegrationTarget } from "./target";

export const projectRoot = process.cwd();
export const cliEntry = path.resolve(projectRoot, "node_modules/supabase/dist/supabase.js");
export function dockerExecutable() {
  const candidates = ["docker", path.join(process.env.LOCALAPPDATA ?? "", "Programs/DockerDesktop/resources/bin/docker.exe"), "C:/Program Files/Docker/Docker/resources/bin/docker.exe"];
  for (const exe of candidates) {
    const check = spawnSync(exe, ["version", "--format", "{{.Server.Os}}"], { encoding: "utf8", windowsHide: true });
    if (check.status === 0 && check.stdout.trim() === "linux") return exe;
  }
  throw new Error("Healthy Linux Docker runtime required");
}

export function pinnedCli(args: string[], cwd = projectRoot) {
  if (!existsSync(cliEntry)) throw new Error("Install the project-pinned Supabase CLI first");
  const docker = dockerExecutable();
  const env = { ...process.env, DO_NOT_TRACK: "1", PATH: path.isAbsolute(docker) ? `${path.dirname(docker)}${path.delimiter}${process.env.PATH ?? ""}` : process.env.PATH };
  return spawnSync(process.execPath, [cliEntry, ...args], { cwd, env, encoding: "utf8", windowsHide: true, timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
}

// Local generated values stay in memory/child environment, never printed/written.
export function localStackEnvironment() {
  const config = readFileSync("supabase/config.toml", "utf8");
  if (!/^project_id\s*=\s*"aichive-auth-development"/m.test(config)) throw new Error("Dedicated repository local project required");
  const result = pinnedCli(["status", "--output", "json"]);
  if (result.status !== 0) throw new Error("Repository local stack must be running");
  const status = JSON.parse(result.stdout);
  const env = { ...process.env,
    AUTH_INTEGRATION_LOCAL: "1", APP_ORIGIN: process.env.AUTH_TEST_APP_ORIGIN ?? "http://localhost:3100",
    NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
    SUPABASE_SECRET_KEY: status.SECRET_KEY ?? status.SERVICE_ROLE_KEY,
    AUTH_TEST_DATABASE_URL: status.DB_URL,
    AUTH_TEST_MAIL_URL: status.MAILPIT_URL ?? status.INBUCKET_URL ?? "http://127.0.0.1:54324",
    DB_DRIVER: "pglite", PGLITE_DATA: "memory://", DATABASE_URL: "", NEXT_TELEMETRY_DISABLED: "1",
  };
  localIntegrationTarget(env); // Fail closed before any test connection.
  return env;
}

export function localDatabaseContainer() {
  const docker = dockerExecutable();
  const name = "supabase_db_aichive-auth-development";
  const result = spawnSync(docker, ["inspect", name, "--format", "{{.Name}} {{.State.Running}} {{.Config.Image}}"], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0 || !result.stdout.startsWith(`/${name} true `) || !/supabase\/postgres/.test(result.stdout)) throw new Error("Dedicated running local PostgreSQL container required");
  return { docker, name };
}
