import { appendFile } from "node:fs/promises";
import { checkCollectionReadiness, endDb } from "../lib/db";
import { CollectionError, safeErrorCode, type CollectionErrorCode } from "../lib/collection-errors";
import { log } from "../lib/logger";
import { collectionExitCode, runScrape, validateSourceSelection, type CollectionReport, type RunResult } from "../sources/run";

export function parseArgs(argv: string[]): { sourceId?: string; dry: boolean } {
  let sourceId: string | undefined, all = false, dry = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--source" && sourceId === undefined && !all) {
      sourceId = argv[++i];
      if (!sourceId || sourceId.startsWith("--")) throw new CollectionError("CLI_ARGUMENT_INVALID");
    } else if (arg === "--all" && !all && sourceId === undefined) all = true;
    else if (arg === "--dry" && !dry) dry = true;
    else throw new CollectionError("CLI_ARGUMENT_INVALID");
  }
  if (!all && sourceId === undefined) throw new CollectionError("CLI_ARGUMENT_INVALID");
  validateSourceSelection(sourceId);
  return { sourceId, dry };
}

export function githubSummary(report: CollectionReport): string {
  // Source IDs originate exclusively from the repository registry. Errors are
  // allowlisted codes; no upstream text/URL or database value enters Markdown.
  return [
    "# 공지 수집 결과", "",
    `- 실행: ${report.trigger}${report.dry ? " (network preview; 저장 안 함)" : ""}`,
    `- 결과: **${report.status}**`,
    `- 대상 ${report.targets} / 성공 ${report.succeeded} / 실패 ${report.failed}`,
    `- 신규 공지: ${report.totalNew}`,
    `- 실행 오류: ${report.failures.join(", ") || "없음"}`, "",
    "| 출처 | 상태 | 코드 | 수집 | 신규 |", "|---|---|---|---:|---:|",
    ...report.results.map(r => `| ${r.source} | ${r.status} | ${r.error ?? r.reason ?? "-"} | ${r.total ?? "-"} | ${r.inserted ?? 0} |`),
    "", "last_refresh는 공유 쿨다운/수집 시도 시각이며 수집 성공의 증거가 아닙니다.", "",
  ].join("\n");
}

function reportError(code: CollectionErrorCode): void {
  log.error(code);
  if (process.env.GITHUB_ACTIONS === "true") console.error(`::error title=Notice collection::${code}`);
}

async function appendSummary(body: string): Promise<void> {
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, body, "utf8");
}

interface CliDependencies {
  run: typeof runScrape;
  check: typeof checkCollectionReadiness;
  close: typeof endDb;
  summary: (body: string) => Promise<void>;
}

const defaults: CliDependencies = { run: runScrape, check: checkCollectionReadiness, close: endDb, summary: appendSummary };

async function finish(code: number, body: string, io: CliDependencies): Promise<number> {
  try { await io.close(); }
  catch {
    reportError("DB_CLOSE_FAILED");
    body += "\n- 종료 오류: DB_CLOSE_FAILED\n";
    code ||= 1;
  }
  try { await io.summary(body); }
  catch { reportError("SUMMARY_WRITE_FAILED"); code ||= 1; }
  return code;
}

export async function executeScrape(argv: string[], dependencies: Partial<CliDependencies> = {}): Promise<number> {
  const io = { ...defaults, ...dependencies };
  let code = 1, body: string;
  try {
    const args = parseArgs(argv);
    log.info(args.dry ? "수집 미리보기 시작 (외부 요청 있음)" : "정기 수집 시작");
    const report = await io.run({ ...args, trigger: "scheduled" }, (r: RunResult) => {
      log.info(`[${r.source}] ${r.status}; ${r.total ?? 0}건`);
      if (r.status === "failed") reportError(r.error ?? "COLLECTION_FAILED");
    });
    for (const error of report.failures) reportError(error);
    log.info(`${report.status}; 성공 ${report.succeeded}/${report.targets}; 신규 ${report.totalNew}`);
    body = githubSummary(report);
    code = collectionExitCode(report);
  } catch (error) {
    const safe = safeErrorCode(error, "COLLECTION_FAILED");
    reportError(safe);
    code = ["CLI_ARGUMENT_INVALID", "SOURCE_UNKNOWN", "SOURCE_DISABLED", "SOURCE_NOT_COLLECTIBLE"].includes(safe) ? 3 : 1;
    body = `# 공지 수집 결과\n\n- 결과: **failed**\n- 코드: ${safe}\n- 출처 수집: 실행되지 않음\n`;
  }
  return finish(code, body, io);
}

export async function executeDbCheck(dependencies: Partial<CliDependencies> = {}): Promise<number> {
  const io = { ...defaults, ...dependencies };
  let code = 0, body = "# 공지 DB 준비 검사\n\n- DB_READY (읽기 전용 검사)\n";
  try { await io.check(); log.info("DB_READY"); }
  catch (error) {
    const safe = safeErrorCode(error, "DB_CONNECTION_FAILED");
    reportError(safe);
    code = 1;
    body = `# 공지 DB 준비 검사\n\n- 결과: **failed**\n- 코드: ${safe}\n- 출처 수집: 실행되지 않음\n`;
  }
  return finish(code, body, io);
}
