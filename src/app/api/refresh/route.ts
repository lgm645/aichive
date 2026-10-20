import { revalidateTag } from "next/cache";
import { claimRefresh, getLastRefreshMs } from "../../../lib/db";
import { runScrape } from "../../../sources/run";
import { safeErrorCode } from "../../../lib/collection-errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // 동시 수집은 보통 ~10초지만 여유 있게

// 마지막 새로고침으로부터 최소 이 시간이 지나야 수동 새로고침 허용(무료 티어·예의 보호).
const COOLDOWN_MIN = Number(process.env.REFRESH_COOLDOWN_MIN ?? 10);

// 상태 조회 — last_refresh는 성공 시각이 아닌 공유 시도/쿨다운 시각.
export async function GET() {
  let lastRefreshMs: number | null = null;
  try {
    lastRefreshMs = await getLastRefreshMs();
  } catch {
    return Response.json({ canRefresh: false, message: "REFRESH_STATUS_FAILED" }, { status: 503 });
  }
  const now = Date.now();
  const valid = lastRefreshMs && lastRefreshMs > 0 ? lastRefreshMs : null;
  const remainingSec = valid
    ? Math.max(0, COOLDOWN_MIN * 60 - Math.floor((now - valid) / 1000))
    : 0;
  return Response.json({
    lastRefreshMs: valid,
    cooldownMin: COOLDOWN_MIN,
    remainingSec,
    canRefresh: remainingSec === 0,
    serverNowMs: now,
  });
}

// 수동 새로고침 — 쿨다운 통과 시에만 전체 소스를 동시 수집하고 캐시를 무효화.
export async function POST() {
  let claim;
  try {
    claim = await claimRefresh(COOLDOWN_MIN);
  } catch (e) {
    return Response.json(
      { ok: false, reason: "error", message: safeErrorCode(e, "REFRESH_CLAIM_FAILED") },
      { status: 500 },
    );
  }

  if (!claim.ok) {
    return Response.json(
      { ok: false, reason: "cooldown", remainingSec: claim.remainingSec, cooldownMin: COOLDOWN_MIN },
      { status: 429 },
    );
  }

  try {
    const report = await runScrape({ trigger: "manual", concurrent: true, delayMs: 0 });
    // Date repairs can change notices even when every source failed. Invalidate
    // those writes without treating repairs as successful source collection.
    if (report.succeeded > 0 || report.repairedDates > 0) {
      try { revalidateTag("notices", { expire: 0 }); }
      catch {
        report.failures.push("CACHE_REFRESH_FAILED");
        if (report.succeeded > 0) report.status = "partial_failure";
      }
    }
    return Response.json({
      ok: report.status === "success",
      trigger: "manual",
      status: report.status,
      reason: report.status === "success" ? undefined : report.status,
      sources: `${report.succeeded}/${report.targets}`,
      inserted: report.totalNew,
      rejectedFutureDates: report.rejectedFutureDates,
      repairedDates: report.repairedDates,
      failures: report.failures,
      results: report.results.map(({ source, status, error, reason }) => ({ source, status, error, reason })),
      cooldownMin: COOLDOWN_MIN,
    }, { status: report.status === "success" ? 200 : report.status === "partial_failure" ? 207 : 503 });
  } catch (e) {
    return Response.json(
      { ok: false, reason: "error", message: safeErrorCode(e, "COLLECTION_FAILED") },
      { status: 500 },
    );
  }
}
