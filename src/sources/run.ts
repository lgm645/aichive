import { getAdapter } from "./registry";
import { SOURCES } from "./config";
import { activeCollectorIds, checkCollectionReadiness, repairFuturePublishedDates, touchLastRefresh, upsertNotices } from "../lib/db";
import { CollectionError, type CollectionErrorCode } from "../lib/collection-errors";
import { fetchHtml, type FetchRetryPolicy } from "../lib/http";
import type { FetchContext, NoticeItem, SourceConfig } from "../lib/types";
import { IncompleteListError, maxListPages } from "./list-pagination";

// 수집 코어 — CLI(스케줄)와 API(수동 새로고침)가 공유한다.
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface RunResult {
  source: string;
  status: "success" | "failed" | "skipped";
  total?: number;
  inserted?: number;
  updated?: number;
  rejectedFutureDates?: number;
  error?: CollectionErrorCode;
  reason?: "SOURCE_DISABLED" | "SOURCE_NOT_COLLECTIBLE" | "COLLECTION_BUSY_OR_COOLDOWN";
  samples?: NoticeItem[];
}

export interface SourceFailureDiagnostic {
  source: string;
  phase: "fetch" | "parse" | "write";
  code: "SOURCE_FETCH_FAILED" | "SOURCE_EMPTY" | "SOURCE_PARSE_FAILED" | "NOTICE_WRITE_FAILED";
}

export interface CollectionReport {
  trigger: "scheduled" | "manual";
  dry: boolean;
  status: "success" | "partial_failure" | "failed" | "no_targets";
  results: RunResult[];
  failures: CollectionErrorCode[];
  totalNew: number;
  targets: number;
  succeeded: number;
  failed: number;
  rejectedFutureDates: number;
  repairedDates: number;
}

// Exit 1 = total/single failure (including preflight), 2 = partial/auxiliary
// failure, 3 = invalid CLI selection, 4 = no eligible targets. Only success is 0.
export function collectionExitCode(report: CollectionReport): number {
  return { success: 0, partial_failure: 2, failed: 1, no_targets: 4 }[report.status];
}

export function validateSourceSelection(sourceId?: string): void {
  if (sourceId === undefined) return;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sourceId)) throw new CollectionError("CLI_ARGUMENT_INVALID");
  const source = SOURCES.find(s => s.id === sourceId);
  if (!source) throw new CollectionError("SOURCE_UNKNOWN");
  if (!source.enabled) throw new CollectionError("SOURCE_DISABLED");
}

function todayKst(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
}

// 원본 사이트나 파서가 잘못된 값을 주더라도 미래 게시일은 DB에 넣지 않는다.
// 날짜를 비우면 조회 시 first_seen_at을 사용하므로 피드 정렬도 미래로 튀지 않는다.
export function rejectFuturePublishedDates(items: NoticeItem[], today = todayKst()) {
  let rejected = 0;
  const safeItems = items.map((item) => {
    const date = item.publishedDate ?? item.publishedAt?.slice(0, 10) ?? null;
    if (!date || date <= today) return item;
    rejected++;
    return { ...item, publishedAt: null, publishedDate: null };
  });
  return { items: safeItems, rejected };
}

async function scrapeOne(
  s: SourceConfig,
  delayOverride: number | undefined,
  dry: boolean,
  fetcher?: typeof fetch,
  fence?: { source: string; token: string },
  retryPolicy?: FetchRetryPolicy,
  onFailure?: (record: SourceFailureDiagnostic) => void,
): Promise<RunResult> {
  let fetchFailed = false;
  const diagnose = (phase: SourceFailureDiagnostic["phase"], code: SourceFailureDiagnostic["code"]) => {
    try { onFailure?.({source:s.id,phase,code}); } catch { /* Logs are best effort. */ }
  };
  const delayMs = delayOverride ?? Number(s.options?.delayMs ?? 1500);
  const ctx: FetchContext = {
    fetchHtml: async (url) => {
      let html: string;
      try { html = await fetchHtml(url, {fetcher, retryPolicy}); }
      catch (error) { fetchFailed = true; throw error; }
      if (delayMs) await sleep(delayMs); // 정중한 크롤링: 요청 사이 지연
      return html;
    },
    delay: () => sleep(delayMs),
  };
  let phase: CollectionErrorCode = "SOURCE_FETCH_FAILED";
  try {
    let incomplete = false;
    const parsed = await getAdapter(s.platform).fetchList(s, ctx).catch(error => {
      if (!(error instanceof IncompleteListError)) throw error;
      incomplete = true;
      return error.items;
    });
    const { items, rejected } = rejectFuturePublishedDates(parsed);
    if (items.length === 0) {
      diagnose("parse", "SOURCE_EMPTY");
      return { source: s.id, status: "failed", error: "SOURCE_EMPTY" };
    }
    if (dry) return { source: s.id, status: "success", total: items.length, rejectedFutureDates: rejected, samples: items.slice(0, 5) };
    phase = "NOTICE_WRITE_FAILED";
    const r = await upsertNotices(items, fence);
    if (incomplete) diagnose("fetch", "SOURCE_FETCH_FAILED");
    return { source: s.id, ...(incomplete ? { status: "failed", error: "SOURCE_FETCH_FAILED" } as const : { status: "success" } as const),
      rejectedFutureDates: rejected, ...r };
  } catch {
    diagnose(phase === "NOTICE_WRITE_FAILED" ? "write" : fetchFailed ? "fetch" : "parse",
      phase === "NOTICE_WRITE_FAILED" ? "NOTICE_WRITE_FAILED" : fetchFailed ? "SOURCE_FETCH_FAILED" : "SOURCE_PARSE_FAILED");
    // 소스별 에러 격리: 한 사이트가 깨져도 나머지는 계속.
    return { source: s.id, status: "failed", error: phase };
  }
}

export interface RunOpts {
  trigger?: "scheduled" | "manual";
  sourceId?: string;
  sourceIds?: readonly string[];
  expandedSources?: readonly string[];
  fetcher?: typeof fetch;
  sourceFetcher?: (source: string, token: string) => typeof fetch;
  retryPolicy?: (source: string, token: string) => FetchRetryPolicy;
  onSourceFailure?: (record: SourceFailureDiagnostic) => void;
  fenceWrites?: boolean;
  concurrent?: boolean; // true = 소스 동시 수집(수동 새로고침: 빠르게, 서버리스 시간제한 내)
  concurrentHosts?: boolean; // Scheduled: one source at a time per registered host.
  delayMs?: number; // 요청 사이 지연 강제(동시 수집 시 0 권장)
  dry?: boolean;
  lifecycle?: {
    start(source: string): Promise<string | null>;
    finish(source: string, token: string, result: RunResult): Promise<void>;
  };
}

export async function runScrape(opts: RunOpts = {}, onResult?: (r: RunResult) => void): Promise<CollectionReport> {
  validateSourceSelection(opts.sourceId);
  if (opts.sourceIds) {
    if (opts.sourceId !== undefined || opts.sourceIds.length > 11 || new Set(opts.sourceIds).size !== opts.sourceIds.length) throw new CollectionError("CLI_ARGUMENT_INVALID");
    for (const id of opts.sourceIds) validateSourceSelection(id);
  }
  await checkCollectionReadiness();
  const selected = opts.sourceIds ? SOURCES.filter(s => opts.sourceIds!.includes(s.id)) : opts.sourceId === undefined ? SOURCES : SOURCES.filter(s => s.id === opts.sourceId);
  const active = await activeCollectorIds();
  if (opts.sourceId !== undefined && active && !active.has(opts.sourceId)) throw new CollectionError("SOURCE_NOT_COLLECTIBLE");
  const targets = selected.filter(s => s.enabled && (!active || active.has(s.id)));
  const skipped: RunResult[] = selected.filter(s => !targets.includes(s)).map(s => ({
    source: s.id, status: "skipped", reason: !s.enabled ? "SOURCE_DISABLED" : "SOURCE_NOT_COLLECTIBLE",
  }));
  skipped.forEach(r => onResult?.(r));

  const collect = async (s: SourceConfig): Promise<RunResult> => {
    let token: string | null | undefined;
    // Diagnostic/dry runs never write operational success metadata.
    const lifecycle = opts.dry ? undefined : opts.lifecycle;
    try {
      token = await lifecycle?.start(s.id);
      if (lifecycle && token === null) return {source:s.id,status:"skipped",reason:"COLLECTION_BUSY_OR_COOLDOWN"};
      if (lifecycle && !token) throw new Error();
    }
    catch { return { source: s.id, status: "failed", error: "COLLECTION_HEALTH_FAILED" }; }
    let result: RunResult;
    try {
      const config = opts.expandedSources?.includes(s.id) ? { ...s, options: { ...s.options, pages: maxListPages } } : s;
      result = await scrapeOne(config, opts.delayMs, !!opts.dry,
        token && opts.sourceFetcher ? opts.sourceFetcher(s.id, token) : opts.fetcher,
        opts.fenceWrites && token ? { source: s.id, token } : undefined,
        token ? opts.retryPolicy?.(s.id, token) : undefined, opts.onSourceFailure);
    } catch {
      // A fetch-context setup failure must release the same finite ownership too.
      result = { source: s.id, status: "failed", error: "SOURCE_FETCH_FAILED" };
    }
    try { if (lifecycle && token) await lifecycle.finish(s.id, token, result); }
    catch { return { ...result, status: "failed", error: "COLLECTION_HEALTH_FAILED" }; }
    return result;
  };

  let results: RunResult[];
  if (opts.concurrent) {
    results = await Promise.all(
      targets.map((s) =>
        collect(s).then((r) => {
          onResult?.(r);
          return r;
        }),
      ),
    );
  } else if (opts.concurrentHosts) {
    const hosts = new Map<string, SourceConfig[]>();
    for (const source of targets) {
      const host = new URL(source.listUrl).hostname;
      const group = hosts.get(host) ?? [];
      group.push(source); hosts.set(host, group);
    }
    const batches = await Promise.all([...hosts.values()].map(async sources => {
      const batch: RunResult[] = [];
      for (const source of sources) {
        const result = await collect(source);
        onResult?.(result); batch.push(result);
        await sleep(800);
      }
      return batch;
    }));
    const bySource = new Map(batches.flat().map(result => [result.source, result]));
    results = targets.map(source => bySource.get(source.id)!);
  } else {
    results = [];
    for (const s of targets) {
      const r = await collect(s);
      onResult?.(r);
      results.push(r);
      await sleep(800); // 소스 간 간격
    }
  }

  let repairedDates = 0;
  const failures: CollectionErrorCode[] = [];
  const attempted = results.filter(r=>r.status!=="skipped").length;
  if (!opts.dry && attempted) {
    try { repairedDates = await repairFuturePublishedDates(); }
    catch { failures.push("DATE_REPAIR_FAILED"); }
    // Preserve attempt/cooldown semantics even if every source failed or repair failed.
    try { await touchLastRefresh(); }
    catch { failures.push("REFRESH_METADATA_FAILED"); }
  }

  const totalNew = results.reduce((a, r) => a + (r.inserted ?? 0), 0);
  const rejectedFutureDates = results.reduce((a, r) => a + (r.rejectedFutureDates ?? 0), 0);
  const succeeded = results.filter(r => r.status === "success").length;
  const failed = results.filter(r => r.status === "failed").length;
  const status = !targets.length ? "no_targets" : !attempted ? "success" : succeeded === 0 ? "failed" :
    failed || failures.length ? "partial_failure" : "success";
  if (!targets.length) failures.push("NO_TARGETS");
  return {
    trigger: opts.trigger ?? "manual", dry: !!opts.dry, status, results: [...results, ...skipped], failures,
    totalNew, targets: targets.length, succeeded, failed, rejectedFutureDates, repairedDates,
  };
}
