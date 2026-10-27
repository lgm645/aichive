import { validateWriteQATarget, WriteQATargetError } from "../src/qa/write-target";

// Offline consistency check only. Does NOT authenticate approvals or execute writes.
try {
  validateWriteQATarget({
    mode: process.env.AICHIVE_QA_MODE,
    appOrigin: process.env.AICHIVE_QA_APP_ORIGIN,
    approvedAppHost: process.env.AICHIVE_QA_APPROVED_APP_HOST,
    supabaseUrl: process.env.AICHIVE_QA_SUPABASE_URL,
    projectRef: process.env.AICHIVE_QA_PROJECT_REF,
    expectedSha: process.env.AICHIVE_QA_EXPECTED_SHA,
    runId: process.env.AICHIVE_QA_RUN_ID,
    approvalRef: process.env.AICHIVE_QA_APPROVAL_REF,
    operationScope: process.env.AICHIVE_QA_OPERATIONS,
  });
  console.log("QA_TARGET_PREFLIGHT_PASS — OFFLINE ONLY; NO WRITES AUTHORIZED");
} catch (error) {
  console.error(error instanceof WriteQATargetError ? error.code : "QA_PREFLIGHT_FAILED");
  process.exitCode = 1;
}
