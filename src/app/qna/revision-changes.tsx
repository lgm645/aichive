import styles from "./qna.module.css";

export function RevisionChanges({ fields }: { fields: Array<[label: string, before: string | null, after: string | null]> }) {
  const changed = fields.filter(([, before, after]) => before !== after).map(([label]) => label);
  return <p className={styles.muted}>{changed.length ? `직전 버전과 달라진 항목: ${changed.join(" · ")}` : "비교한 글 항목은 직전 버전과 같습니다."}</p>;
}

export function BodyComparison({ previous, current, previousVersion, currentVersion }: { previous: string; current: string; previousVersion: number; currentVersion: number }) {
  return <details className={styles.panel}><summary>현재 답변과 본문 비교 · 버전 {previousVersion} → {currentVersion}</summary>
    {previous === current ? <p>두 버전의 본문이 같습니다. 답변 유형·출처·이미지는 각 버전에서 따로 확인해 주세요.</p> : <div className={styles.revisionComparison}><section aria-label="선택한 버전 본문"><h2>선택한 버전 {previousVersion}</h2><p className={styles.body}>{previous}</p></section><section aria-label="현재 버전 본문"><h2>현재 버전 {currentVersion}</h2><p className={styles.body}>{current}</p></section></div>}
  </details>;
}
