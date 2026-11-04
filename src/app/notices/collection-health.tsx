import type { NoticeSource } from "../../notices/public";
import { collectionDelayed, healthLabel, type HealthMap } from "../../notices/collection-health";
import styles from "./notices.module.css";

const kst = new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" });
export function SourceHealth({ source, health, now }: { source: NoticeSource; health: HealthMap; now?: number }) {
  if (source.state !== "active") return <p className={styles.healthLine}>신규 수집 중단 · 저장된 공지는 계속 제공됩니다.</p>;
  if (health === null) return <p className={styles.healthLine}>갱신 상태를 확인할 수 없습니다. 저장된 공지는 계속 제공됩니다.</p>;
  const record = health.get(source.source_id);
  return <p className={styles.healthLine}>
    <strong>{healthLabel(record, now)}</strong><span>마지막 수집 성공: {record?.last_success_at
      ? <time dateTime={record.last_success_at}>{kst.format(new Date(record.last_success_at))} KST</time> : "기록 없음"}</span>
  </p>;
}
export function CollectionStatus({ sources, health, path, filters, children, scopeLabel = "전체 등록 출처 기준" }: {
  sources: NoticeSource[]; health: HealthMap; path: string; filters: Record<string,string|number>; children: React.ReactNode; scopeLabel?: string;
}) {
  const active = sources.filter(s => s.state === "active"), now = Date.now();
  const delayed = active.filter(s => collectionDelayed(health?.get(s.source_id), now)).length;
  const failed = active.filter(s => health?.get(s.source_id)?.status === "failed").length;
  const unknown = active.filter(s => !health?.get(s.source_id)?.last_success_at).length;
  return <section className={styles.healthPanel} aria-label="공지 갱신 상태" data-attention={health === null || delayed || failed || unknown ? "true" : undefined}>
    <details><summary><strong>공지 갱신 상태</strong><span role="status">{health === null ? "상태 확인 불가" : delayed || failed || unknown ? `갱신 지연 ${delayed}개 · 최근 실패 ${failed}개 · 성공 기록 없음 ${unknown}개` : "최근 수집 기록 확인됨"}</span></summary>
    <div className={styles.healthDetail}>{children}<p>{scopeLabel}. 자동 수집은 약 1시간 간격입니다. 3시간 이상 성공 기록이 갱신되지 않으면 지연으로 표시합니다.</p>
      <form method="get" action={path} aria-label="저장된 공지 새로고침">
        {Object.entries(filters).map(([name,value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <button type="submit" data-variant="secondary">저장된 공지 새로고침</button><span>저장된 데이터를 다시 읽습니다. 수집을 새로 시작하지 않습니다.</span>
      </form>
    {health === null ? <p role="status">갱신 상태를 확인할 수 없습니다. 저장된 공지는 계속 제공됩니다.</p>
      : <><h3>출처별 마지막 수집 성공 ({sources.length}개)</h3>
        <ul>{sources.map(source => <li key={source.source_id}><strong>{source.display_name}</strong><SourceHealth source={source} health={health} /></li>)}</ul>
      </>}
    </div></details>
  </section>;
}
