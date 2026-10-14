import { existsSync, readFileSync, realpathSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { localIntegrationTarget } from "./target";

export const projectRoot = process.cwd();
export const cliEntry = path.resolve(projectRoot, "node_modules/supabase/dist/supabase.js");
export function canonicalLocalMigrationVersions() {
  const versions = readdirSync(path.join(projectRoot, "supabase/migrations")).filter(n => n.endsWith(".sql")).sort().map(n => n.split("_")[0]);
  // Only the separately generated stack records the existing notice bootstrap.
  if (process.env.AUTH_TEST_STACK) { stackLocation(); versions.unshift("202610060000"); }
  return versions;
}
// Optional, freshly generated Issue 28 stack; never select an arbitrary project
// or reuse the developer's existing database volumes.
export function stackLocation() {
  const tag = process.env.AUTH_TEST_STACK;
  if (!tag) return { root: projectRoot, id: "aichive-auth-development" };
  if (!/^issue28-[a-f0-9]{12}$/.test(tag)) throw new Error("Invalid isolated stack tag");
  const root = path.join(projectRoot, ".recon", tag);
  if (realpathSync(root) !== root) throw new Error("Stack path must not redirect");
  return { root, id: `aichive-${tag}` };
}
export function dockerExecutable() {
  const candidates = ["docker", path.join(process.env.LOCALAPPDATA ?? "", "Programs/DockerDesktop/resources/bin/docker.exe"), "C:/Program Files/Docker/Docker/resources/bin/docker.exe"];
  for (const exe of candidates) {
    const check = spawnSync(exe, ["version", "--format", "{{.Server.Os}}"], { encoding: "utf8", windowsHide: true });
    if (check.status === 0 && check.stdout.trim() === "linux") return exe;
  }
  throw new Error("Healthy Linux Docker runtime required");
}

export function pinnedCli(args: string[], cwd = stackLocation().root) {
  if (!existsSync(cliEntry)) throw new Error("Install the project-pinned Supabase CLI first");
  const docker = dockerExecutable();
  const env = { ...process.env, DO_NOT_TRACK: "1", PATH: path.isAbsolute(docker) ? `${path.dirname(docker)}${path.delimiter}${process.env.PATH ?? ""}` : process.env.PATH };
  return spawnSync(process.execPath, [cliEntry, ...args], { cwd, env, encoding: "utf8", windowsHide: true, timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
}

// Local generated values stay in memory/child environment, never printed/written.
export function localStackEnvironment() {
  const stack = stackLocation(), config = readFileSync(path.join(stack.root, "supabase/config.toml"), "utf8");
  if (config.match(/^project_id\s*=\s*"([^"]+)"/m)?.[1] !== stack.id) throw new Error("Dedicated repository local project required");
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
  const name = `supabase_db_${stackLocation().id}`;
  const result = spawnSync(docker, ["inspect", name, "--format", "{{.Name}} {{.State.Running}} {{.Config.Image}}"], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0 || !result.stdout.startsWith(`/${name} true `) || !/supabase\/postgres/.test(result.stdout)) throw new Error("Dedicated running local PostgreSQL container required");
  return { docker, name };
}
