import { noticeRPC, row, date, type NoticeClient } from "./read";
import { opaqueId } from "./validation";

export interface CollectionHealth {
  source_id: string;
  status: "unknown" | "running" | "success" | "failed";
  last_attempt_at: string | null;
  last_finished_at: string | null;
  last_success_at: string | null;
}
export type HealthMap = Map<string, CollectionHealth> | null;
export const staleAfterMs = 3 * 60 * 60 * 1000;
export function collectionDelayed(health: CollectionHealth | undefined, now = Date.now()): boolean {
  const baseline = health?.last_success_at ?? health?.last_attempt_at;
  return !!baseline && now - Date.parse(baseline) >= staleAfterMs;
}
export function healthLabel(health: CollectionHealth | undefined, now = Date.now()): string {
  if (!health || health.status === "unknown") return "수집 성공 기록 없음";
  const delayed = collectionDelayed(health, now);
  if (health.status === "failed") return delayed ? "갱신 지연 · 최근 수집 실패" : "최근 수집 실패 · 기존 공지 제공 중";
  if (delayed) return "갱신 지연 · 3시간 이상 성공 없음";
  if (!health.last_success_at) return "첫 수집 진행 중 · 성공 기록 없음";
  return health.status === "running" ? "수집 중 · 기존 공지 제공 중" : "정상 갱신";
}
// Health is optional operational metadata: missing rollout/RPC must not break a feed.
export async function collectionHealth(client: NoticeClient, ids: string[]): Promise<HealthMap> {
  try {
    if (ids.length > 50) return null;
    const selected = [...new Set(ids.map(id => opaqueId(id, 128)))];
    if (!selected.length) return new Map();
    const data = await noticeRPC(client, "get_notice_collection_health", { p_source_ids: selected });
    if (!Array.isArray(data) || data.length > selected.length) return null;
    const found = new Map<string,CollectionHealth>();
    for (const item of data) {
      const r = row(item);
      if (typeof r.source_id !== "string" || !selected.includes(r.source_id) || found.has(r.source_id) ||
          !["unknown","running","success","failed"].includes(String(r.status))) return null;
      const nullableDate = (value: unknown) => value === null ? null : date(value);
      found.set(r.source_id, { source_id: r.source_id, status: r.status as CollectionHealth["status"],
        last_attempt_at: nullableDate(r.last_attempt_at), last_finished_at: nullableDate(r.last_finished_at),
        last_success_at: nullableDate(r.last_success_at) });
    }
    return found;
  } catch { return null; }
}
