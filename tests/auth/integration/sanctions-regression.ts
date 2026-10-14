import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { localStackEnvironment } from "./local-stack";

// Sequential suites share a generated loopback stack and restore their owned
// fixtures. Store concise outcomes only; never credentials or raw full logs.
const groups: Record<string, string[]> = {
  provider: ["auth/run", "qna/provider", "qna/revisions", "qna/acceptance", "qna/helpfulness", "qna/currentness", "qna/moderation", "notices/provider"],
  http: ["auth/http", "auth/verification", "qna/http", "qna/revisions-http", "qna/acceptance-http", "qna/helpfulness-http", "qna/currentness-http", "qna/moderation-http", "notices/http"],
  browser: ["auth/browser", "auth/proof-browser", "qna/browser", "qna/revisions-browser", "qna/acceptance-browser", "qna/helpfulness-browser", "qna/currentness-browser", "qna/moderation-browser", "notices/browser"],
  security: ["qna/vault", "qna/partial-conversion-guard", "qna/closure-matrix", "qna/cross-case-restore", "qna/cross-case-races", "qna/response-fence-races", "qna/evidence-visibility-http", "qna/evidence-concurrency-policy-b"],
  migrations: ["auth/migrations", "notices/migrations", "qna/revision-migrations", "qna/acceptance-migrations", "qna/helpfulness-migrations", "qna/currentness-migrations", "qna/moderation-migrations", "auth/sanctions-migrations"],
};
const group = process.argv[2]; if (!Object.hasOwn(groups, group ?? "")) throw new Error("Choose a known regression group");
const env = localStackEnvironment(), selected = process.argv[3];
if (selected && !groups[group].includes(selected)) throw new Error("Unknown regression suite");
const head = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", windowsHide: true }).stdout.trim();
const summaries: { suite: string; status: number | null; checks: string[] }[] = [];
for (const suite of selected ? [selected] : groups[group]) {
  const [feature, name] = suite.split("/"), file = `tests/${feature}/integration/${name}.ts`;
  console.log("RUN isolated regression: " + suite);
  const r = spawnSync(process.execPath, ["--conditions=react-server", "--import", "tsx", file], { env: { ...env, DB_DRIVER: "postgres", DATABASE_URL: env.AUTH_TEST_DATABASE_URL }, encoding: "utf8", windowsHide: true, timeout: 600000, maxBuffer: 4 * 1024 * 1024 });
  const clean = (s: string) => s.split(env.SUPABASE_SECRET_KEY).join("[redacted]").split(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).join("[redacted]").replace(/postgres(?:ql)?:\/\/\S+|eyJ\S+|sb_(?:secret|publishable)_\S+/g, "[redacted]");
  const checks = clean(r.stdout).split(/\r?\n/).filter(l => /^(PASS|FAIL|BLOCKED|\{"result")/.test(l)).slice(-50);
  summaries.push({ suite, status: r.status, checks }); console.log(JSON.stringify({ suite, status: r.status, result: r.status === 0 ? "PASS" : "FAIL", observedGroups: checks.length }));
  if (r.status !== 0) { console.log(clean(r.stderr).slice(-4000)); process.exitCode = 1; }
}
const file = `.recon/issue28-regression-${group}-${Date.now()}.json`;
writeFileSync(file, JSON.stringify({ head, recorded_at: new Date().toISOString(), group, summaries }, null, 2) + "\n", { flag: "wx" });
console.log("Concise regression receipt: " + file);
