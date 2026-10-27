/**
 * Pure, offline preflight for a separately approved synthetic staging write run.
 * This function does not create accounts, perform requests or authorize writes.
 */
export type WriteQAOperation =
  | "profile" | "subscription" | "source_request" | "question"
  | "question_revision" | "answer" | "answer_revision"
  | "acceptance" | "helpfulness" | "currentness" | "report";

const operations: ReadonlySet<string> = new Set<WriteQAOperation>([
  "profile", "subscription", "source_request", "question", "question_revision",
  "answer", "answer_revision", "acceptance", "helpfulness", "currentness", "report",
]);

const forbiddenHosts = new Set(["aichive-eight.vercel.app", "notice-all-h7ls.vercel.app"]);
const forbiddenProjects = new Set(["hxxlyxcgkioadpqzdgnj", "lghltubfcrtfiumgscpa"]);
const approvalPattern = /^https:\/\/github\.com\/lgm645\/aichive\/issues\/[1-9][0-9]*#issuecomment-[1-9][0-9]*$/;
const shaPattern = /^[a-f0-9]{40}$/;
const runIdPattern = /^qa-[0-9]{8}-[a-z0-9](?:[a-z0-9-]{4,46}[a-z0-9])$/;
const refPattern = /^[a-z0-9]{20}$/;

export interface WriteQATargetInput {
  mode?: string;
  appOrigin?: string;
  approvedAppHost?: string;
  supabaseUrl?: string;
  projectRef?: string;
  expectedSha?: string;
  runId?: string;
  approvalRef?: string;
  operationScope?: string;
}

export interface WriteQATarget {
  appOrigin: string;
  projectRef: string;
  expectedSha: string;
  runId: string;
  operations: WriteQAOperation[];
}

export type WriteQAErrorCode =
  | "QA_NOT_STAGING" | "QA_APP_INVALID" | "QA_APP_FORBIDDEN"
  | "QA_DB_INVALID" | "QA_DB_FORBIDDEN" | "QA_SHA_INVALID"
  | "QA_RUN_INVALID" | "QA_APPROVAL_REQUIRED" | "QA_SCOPE_INVALID";

export class WriteQATargetError extends Error {
  constructor(public readonly code: WriteQAErrorCode) { super(code); }
}

function parseOrigin(value: string | undefined, code: WriteQAErrorCode): URL {
  if (!value || value.trim() !== value || value.length > 300) throw new WriteQATargetError(code);
  let parsed: URL;
  try { parsed = new URL(value); }
  catch { throw new WriteQATargetError(code); }
  if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== "/") {
    throw new WriteQATargetError(code);
  }
  // URL parsing can erase dot segments, empty delimiters and control characters.
  // Accept only the exact canonical origin, with an optional root slash.
  if (value !== parsed.origin && value !== `${parsed.origin}/`) {
    throw new WriteQATargetError(code);
  }
  return parsed;
}

/** A passing result verifies only local consistency. Owner approval is checked separately. */
export function validateWriteQATarget(value: WriteQATargetInput): WriteQATarget {
  if (value.mode !== "staging") throw new WriteQATargetError("QA_NOT_STAGING");

  const app = parseOrigin(value.appOrigin, "QA_APP_INVALID");
  const host = app.hostname.toLowerCase();
  if (forbiddenHosts.has(host) || host.endsWith(".notice-all-h7ls.vercel.app")) {
    throw new WriteQATargetError("QA_APP_FORBIDDEN");
  }
  if (!value.approvedAppHost || value.approvedAppHost !== host) {
    throw new WriteQATargetError("QA_APP_INVALID");
  }
  const loopback = host === "localhost" || host === "127.0.0.1";
  if (loopback) {
    if (app.protocol !== "http:" || !["3000", "3100"].includes(app.port)) throw new WriteQATargetError("QA_APP_INVALID");
  } else if (
    app.protocol !== "https:" ||
    !host.includes("staging") && !host.includes("preview") ||
    !/^[a-z0-9.-]+$/.test(host) || host.startsWith(".") || host.endsWith(".")
  ) {
    throw new WriteQATargetError("QA_APP_INVALID");
  }

  if (!value.projectRef || !refPattern.test(value.projectRef)) throw new WriteQATargetError("QA_DB_INVALID");
  if (forbiddenProjects.has(value.projectRef)) throw new WriteQATargetError("QA_DB_FORBIDDEN");
  const db = parseOrigin(value.supabaseUrl, "QA_DB_INVALID");
  if (db.protocol !== "https:" || db.port || db.hostname !== `${value.projectRef}.supabase.co`) {
    throw new WriteQATargetError("QA_DB_INVALID");
  }

  if (!value.expectedSha || !shaPattern.test(value.expectedSha)) throw new WriteQATargetError("QA_SHA_INVALID");
  if (!value.runId || !runIdPattern.test(value.runId)) throw new WriteQATargetError("QA_RUN_INVALID");
  if (!value.approvalRef || !approvalPattern.test(value.approvalRef)) throw new WriteQATargetError("QA_APPROVAL_REQUIRED");

  const scope = value.operationScope?.split(",") ?? [];
  if (!scope.length || scope.some(op => !operations.has(op)) || new Set(scope).size !== scope.length) {
    throw new WriteQATargetError("QA_SCOPE_INVALID");
  }

  return {
    appOrigin: app.origin,
    projectRef: value.projectRef,
    expectedSha: value.expectedSha,
    runId: value.runId,
    operations: scope as WriteQAOperation[],
  };
}
