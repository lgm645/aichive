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
export function CollectionStatus({ sources, health, path, filters }: {
  sources: NoticeSource[]; health: HealthMap; path: string; filters: Record<string,string|number>;
}) {
  const active = sources.filter(s => s.state === "active"), now = Date.now();
  const delayed = active.filter(s => collectionDelayed(health?.get(s.source_id), now)).length;
  const failed = active.filter(s => health?.get(s.source_id)?.status === "failed").length;
  const unknown = active.filter(s => !health?.get(s.source_id)?.last_success_at).length;
  return <section className={styles.healthPanel} aria-label="공지 갱신 상태">
    <div className={styles.healthHeading}><h2>공지 갱신 상태</h2>
      <form method="get" action={path} aria-label="저장된 공지 새로고침">
        {Object.entries(filters).map(([name,value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <button type="submit">저장된 공지 새로고침</button>
      </form>
    </div>
    <p>자동 수집은 약 1시간 간격입니다. 3시간 이상 성공 기록이 갱신되지 않으면 지연으로 표시합니다.</p>
    {health !== null && <p role="status">갱신 지연 {delayed}개 · 최근 실패 {failed}개 · 성공 기록 없음 {unknown}개</p>}
    {health === null ? <p role="status">갱신 상태를 확인할 수 없습니다. 저장된 공지는 계속 제공됩니다.</p>
      : <details><summary>출처별 마지막 수집 성공 확인 ({sources.length}개)</summary>
        <ul>{sources.map(source => <li key={source.source_id}><strong>{source.display_name}</strong><SourceHealth source={source} health={health} /></li>)}</ul>
      </details>}
  </section>;
}
