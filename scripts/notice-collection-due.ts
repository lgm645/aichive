import { appendFile } from "node:fs/promises";
import { resolve } from "node:path";

const prefix = "repos/lgm645/aichive/actions/";
const minimumIntervalMs = 50 * 60_000;
type Run = { id: number; event: string };
type Job = { name: string; steps?: { name: string; started_at?: string; conclusion?: string | null }[] };
export interface DueIO { get: (path: string) => Promise<unknown>; now: () => number }

// A successful workflow may contain only a deferred collection. Inspect actual
// started collection steps, never use workflow conclusion as freshness proof.
export async function collectionDue(runId: string, io: DueIO): Promise<boolean> {
  if (!/^[1-9]\d*$/.test(runId)) throw new Error("COLLECTOR_DUE_CONTEXT_INVALID");
  const response = await io.get(prefix + "workflows/notice-hourly.yml/runs?per_page=20") as { workflow_runs?: Run[] };
  if (!Array.isArray(response.workflow_runs)) throw new Error("COLLECTOR_DUE_RESPONSE_INVALID");
  const runs = response.workflow_runs.filter(run => run.event === "schedule" && String(run.id) !== runId).slice(0, 10);
  for (const run of runs) {
    if (!Number.isSafeInteger(run.id) || run.id < 1) throw new Error("COLLECTOR_DUE_RESPONSE_INVALID");
    const response = await io.get(prefix + `runs/${run.id}/jobs?per_page=100`) as { jobs?: Job[] };
    if (!Array.isArray(response.jobs)) throw new Error("COLLECTOR_DUE_RESPONSE_INVALID");
    for (const job of response.jobs) {
      if (job.name !== "collect") continue;
      if (!Array.isArray(job.steps)) throw new Error("COLLECTOR_DUE_RESPONSE_INVALID");
      for (const step of job.steps) {
        if (step.name !== "Collect approved notice list pages" || step.conclusion === "skipped" || !step.started_at) continue;
        const started = Date.parse(step.started_at), age = io.now() - started;
        if (!Number.isFinite(started) || age < -300_000) throw new Error("COLLECTOR_DUE_RESPONSE_INVALID");
        if (age < minimumIntervalMs) return false;
      }
    }
  }
  return true;
}

export async function writeCollectionDue(env: Record<string, string | undefined> = process.env, send: typeof fetch = fetch): Promise<void> {
  const diagnostic = env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.COLLECTOR_DIAGNOSTIC_ONLY === "true";
  if (env.GITHUB_REPOSITORY !== "lgm645/aichive" || (env.GITHUB_EVENT_NAME !== "schedule" && !diagnostic) ||
      env.GITHUB_REF !== "refs/heads/main" || env.GITHUB_RUN_ATTEMPT !== "1" ||
      !env.GITHUB_TOKEN || !env.GITHUB_OUTPUT) throw new Error("COLLECTOR_DUE_CONTEXT_INVALID");
  const due = await collectionDue(env.GITHUB_RUN_ID ?? "", {
    now: Date.now,
    get: async path => {
      const response = await send("https://api.github.com/" + path, {
        headers: { authorization: "Bearer " + env.GITHUB_TOKEN, accept: "application/vnd.github+json" },
        redirect: "error", signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) { await response.body?.cancel(); throw new Error("COLLECTOR_DUE_READ_FAILED"); }
      return response.json();
    },
  });
  await appendFile(env.GITHUB_OUTPUT, `collect_due=${due}\n`);
  console.log(due ? "COLLECTOR_DUE" : "COLLECTOR_DEFERRED_RECENT_BATCH");
}
if (process.argv[1] && resolve(process.argv[1]) === resolve("scripts/notice-collection-due.ts")) {
  void writeCollectionDue().catch(() => { console.error("COLLECTOR_DUE_CHECK_FAILED"); process.exitCode = 1; });
}
