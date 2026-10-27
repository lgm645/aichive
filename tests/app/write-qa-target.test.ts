import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { validateWriteQATarget, WriteQATargetError, type WriteQATargetInput } from "../../src/qa/write-target";

const staging: WriteQATargetInput = {
  mode: "staging",
  appOrigin: "https://aichive-staging.example.org",
  approvedAppHost: "aichive-staging.example.org",
  projectRef: "abcdefghijklmnopqrst",
  supabaseUrl: "https://abcdefghijklmnopqrst.supabase.co",
  expectedSha: "e7dd35e7d27ac48aba2e0c273eeee2e8aa66ec44",
  runId: "qa-20261027-synthetic01",
  approvalRef: "https://github.com/lgm645/aichive/issues/62#issuecomment-12345",
  operationScope: "profile,subscription,question,answer",
};

function rejects(code: string, changed: Partial<WriteQATargetInput>) {
  assert.throws(() => validateWriteQATarget({ ...staging, ...changed }), (error: unknown) =>
    error instanceof WriteQATargetError && error.code === code && error.message === code);
}

test("a fully declared synthetic staging target passes only local consistency", () => {
  const target = validateWriteQATarget(staging);
  assert.equal(target.appOrigin, staging.appOrigin);
  assert.equal(target.projectRef, staging.projectRef);
  assert.equal(target.expectedSha, staging.expectedSha);
  assert.equal(target.runId, staging.runId);
  assert.deepEqual(target.operations, ["profile", "subscription", "question", "answer"]);
});

test("localhost staging requires explicit approved origin and constrained port", () => {
  assert.equal(validateWriteQATarget({
    ...staging, appOrigin: "http://localhost:3000", approvedAppHost: "localhost",
  }).appOrigin, "http://localhost:3000");
  rejects("QA_APP_INVALID", { appOrigin: "http://localhost:3001", approvedAppHost: "localhost" });
  rejects("QA_APP_INVALID", { appOrigin: "https://localhost:3000", approvedAppHost: "localhost" });
});

test("known production hosts and both production databases are always refused", () => {
  rejects("QA_APP_FORBIDDEN", { appOrigin: "https://aichive-eight.vercel.app", approvedAppHost: "aichive-eight.vercel.app" });
  rejects("QA_APP_FORBIDDEN", { appOrigin: "https://notice-all-h7ls.vercel.app", approvedAppHost: "notice-all-h7ls.vercel.app" });
  rejects("QA_DB_FORBIDDEN", {
    projectRef: "hxxlyxcgkioadpqzdgnj", supabaseUrl: "https://hxxlyxcgkioadpqzdgnj.supabase.co",
  });
  rejects("QA_DB_FORBIDDEN", {
    projectRef: "lghltubfcrtfiumgscpa", supabaseUrl: "https://lghltubfcrtfiumgscpa.supabase.co",
  });
});

test("mode, exact host, app scheme and path must be safe", () => {
  rejects("QA_NOT_STAGING", { mode: "production" });
  rejects("QA_NOT_STAGING", { mode: undefined });
  rejects("QA_APP_INVALID", { approvedAppHost: "different-staging.example.org" });
  rejects("QA_APP_INVALID", { appOrigin: "http://aichive-staging.example.org" });
  rejects("QA_APP_INVALID", { appOrigin: "https://aichive-staging.example.org/profile" });
  rejects("QA_APP_INVALID", { appOrigin: "https://aichive-staging.example.org?token=secret" });
  rejects("QA_APP_INVALID", { appOrigin: "https://user:password@aichive-staging.example.org" });
  rejects("QA_APP_INVALID", { appOrigin: "https://example.org", approvedAppHost: "example.org" });
});

test("Supabase URL must match a distinct pinned project without URL extras", () => {
  rejects("QA_DB_INVALID", { projectRef: "invalid" });
  rejects("QA_DB_INVALID", { supabaseUrl: "https://differentprojectabcd.supabase.co" });
  rejects("QA_DB_INVALID", { supabaseUrl: "https://abcdefghijklmnopqrst.supabase.co.evil.org" });
  rejects("QA_DB_INVALID", { supabaseUrl: "http://abcdefghijklmnopqrst.supabase.co" });
  rejects("QA_DB_INVALID", { supabaseUrl: "https://abcdefghijklmnopqrst.supabase.co/rest/v1" });
  rejects("QA_DB_INVALID", { supabaseUrl: "https://user:password@abcdefghijklmnopqrst.supabase.co" });
});

test("URL normalization cannot erase forbidden input before validation", () => {
  for (const [field, code] of [
    ["appOrigin", "QA_APP_INVALID"], ["supabaseUrl", "QA_DB_INVALID"],
  ] as const) {
    const origin = staging[field]!;
    const malformed = [
      `${origin}/.`, `${origin}/profile/..`, `${origin}/%2e`,
      `${origin}?`, `${origin}#`, `${origin}\\`,
      origin.replace("://", "://@"),
      origin.replace("https://a", "https://%61"),
      origin.replace("https://a", "https://a\t"),
      origin.replace("https://a", "https://a\n"),
    ];
    for (const value of malformed) rejects(code, { [field]: value });
    assert.equal(validateWriteQATarget({ ...staging, [field]: `${origin}/` }).appOrigin, staging.appOrigin);
  }
});

test("commit, run and declared approval reference must be exact", () => {
  rejects("QA_SHA_INVALID", { expectedSha: "main" });
  rejects("QA_SHA_INVALID", { expectedSha: "Z".repeat(40) });
  rejects("QA_RUN_INVALID", { runId: "prod" });
  rejects("QA_RUN_INVALID", { runId: "qa-20261027-..." });
  rejects("QA_APPROVAL_REQUIRED", { approvalRef: "" });
  rejects("QA_APPROVAL_REQUIRED", { approvalRef: "https://attacker.example/approval" });
});

test("operation scope must explicitly enumerate supported unique staging actions", () => {
  rejects("QA_SCOPE_INVALID", { operationScope: "" });
  rejects("QA_SCOPE_INVALID", { operationScope: "profile,profile" });
  rejects("QA_SCOPE_INVALID", { operationScope: "profile,admin_grant" });
  rejects("QA_SCOPE_INVALID", { operationScope: "profile, scrape" });
  rejects("QA_SCOPE_INVALID", { operationScope: "question," });
});

test("CLI with no explicit target fails closed and leaks no configured values", () => {
  const child = spawnSync(process.execPath, ["--import", "tsx", "scripts/write-qa-preflight.ts"], {
    cwd: process.cwd(), encoding: "utf8", timeout: 15000,
    env: { PATH: process.env.PATH ?? "", NODE_ENV: "test", AICHIVE_QA_MODE: "production",
      AICHIVE_QA_APP_ORIGIN: "https://user:very-private@aichive-eight.vercel.app" },
  });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /QA_NOT_STAGING/);
  assert(!child.stderr.includes("very-private"));
  assert.equal(child.stdout, "");
});

test("CLI success emits only the fixed offline status for a synthetic fixture", () => {
  const child = spawnSync(process.execPath, ["--import", "tsx", "scripts/write-qa-preflight.ts"], {
    cwd: process.cwd(), encoding: "utf8", timeout: 15000,
    env: {
      PATH: process.env.PATH ?? "", NODE_ENV: "test",
      AICHIVE_QA_MODE: staging.mode,
      AICHIVE_QA_APP_ORIGIN: staging.appOrigin,
      AICHIVE_QA_APPROVED_APP_HOST: staging.approvedAppHost,
      AICHIVE_QA_SUPABASE_URL: staging.supabaseUrl,
      AICHIVE_QA_PROJECT_REF: staging.projectRef,
      AICHIVE_QA_EXPECTED_SHA: staging.expectedSha,
      AICHIVE_QA_RUN_ID: staging.runId,
      AICHIVE_QA_APPROVAL_REF: staging.approvalRef,
      AICHIVE_QA_OPERATIONS: staging.operationScope,
    },
  });
  assert.equal(child.status, 0);
  assert.equal(child.stdout.trimEnd(), "QA_TARGET_PREFLIGHT_PASS — OFFLINE ONLY; NO WRITES AUTHORIZED");
  assert.equal(child.stderr, "");
});
