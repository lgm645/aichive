import { ResilientForm } from "../../ui/resilient-form";
import { currentnessOptions, type Answer, type AnswerSort, type CurrentnessSummary } from "../../qna/public";
import type { MyCurrentness } from "../../qna/currentness";
import styles from "./qna.module.css";

const reportDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });
function ReportTime({ at }: { at: string }) { return <time dateTime={at}>{reportDate.format(new Date(at))}</time>; }
function Choices({ summary, mine, interactive = false }: { summary: CurrentnessSummary; mine?: MyCurrentness; interactive?: boolean }) {
  return <ul className={styles.currentnessChoices}>{Object.entries(currentnessOptions).map(([key, label]) => {
    const status = key as keyof typeof currentnessOptions, count = summary[`${status}_count`], latest = summary[`${status}_latest_at`];
    return <li key={status} data-currentness-status={status}>{interactive ? <button type="submit" name="value" value={status} aria-pressed={mine?.value === status}>{label} {count}명</button>
      : <span>{label} {count}명</span>}{latest && <small>최근 평가: <ReportTime at={latest} /></small>}</li>;
  })}</ul>;
}
function ReportHistory({ summary }: { summary: CurrentnessSummary }) {
  return <details className={styles.reportHistory}><summary>변경 제보 이력</summary>
    {summary.first_changed_report_at && summary.last_changed_report_at ? <><p>첫 변경 제보: <ReportTime at={summary.first_changed_report_at} /></p><p>최근 변경 제보: <ReportTime at={summary.last_changed_report_at} /></p></>
      : <p>아직 변경 제보가 없습니다.</p>}
    <p className={styles.muted}>사용자가 “지금은 달라요”를 선택한 시각입니다. 이후 평가를 변경하거나 취소해도 이력은 남으며, 실제 학교 제도 변경일을 뜻하지 않습니다.</p>
  </details>;
}
export function CurrentnessHistory({ summary }: { summary: CurrentnessSummary }) {
  return <section className={styles.currentness} aria-label="정보 현재성·정확성 평가"><h3>정보 현재성·정확성</h3><h4>이 버전의 활성 평가 현황</h4>
    <Choices summary={summary} /><ReportHistory summary={summary} /></section>;
}
export function CurrentnessControls({ answer, mine, canVote, sort }: { answer: Answer; mine?: MyCurrentness; canVote: boolean; sort: AnswerSort }) {
  const interactive = canVote && !answer.is_mine && mine?.revision_id === answer.revision_id;
  const total = answer.currentness.valid_count + answer.currentness.changed_count + answer.currentness.inaccurate_count;
  return <details className={styles.currentness} aria-label="정보 현재성·정확성 평가"><summary><strong>정보 현재성·정확성</strong><span>평가 {total}명{mine?.value ? ` · 내 평가: ${currentnessOptions[mine.value]}` : interactive ? " · 결과 확인·평가하기" : " · 결과 확인"}</span></summary>
    <p className={styles.muted}>정보가 현재도 적용되는지와 사실 오류를 평가합니다. 도움 평가와 별개이며 공식 검증을 뜻하지 않습니다.</p><h4>현재 평가 현황</h4>
    {interactive ? <ResilientForm refreshOnSuccess action="/qna/actions" method="post" aria-label="정보 현재성·정확성 평가 선택">
      <input type="hidden" name="operation" value="set_currentness" /><input type="hidden" name="question_id" value={answer.question_id} />
      <input type="hidden" name="answer_id" value={answer.answer_id} /><input type="hidden" name="expected_revision_id" value={answer.revision_id} />
      <input type="hidden" name="expected_token" value={mine.token ?? ""} /><input type="hidden" name="sort" value={sort} />
      <Choices summary={answer.currentness} mine={mine} interactive />{mine.value && <button type="submit" name="value" value="">정보 평가 취소</button>}
    </ResilientForm> : <Choices summary={answer.currentness} />}
    {mine?.revision_id === answer.revision_id && mine.value && <p className={styles.muted}>내 정보 평가: {currentnessOptions[mine.value]}</p>}
    {canVote && answer.is_mine && <p className={styles.muted}>내 답변의 정보는 평가할 수 없습니다.</p>}
    {canVote && !answer.is_mine && !interactive && <p className={styles.muted}>답변과 평가 상태를 새로고침한 뒤 평가해주세요.</p>}
    {!canVote && <p className={styles.muted}>평가 결과는 누구나 읽을 수 있습니다. 선택·변경·취소에는 회원 인증이 필요합니다.</p>}
    <ReportHistory summary={answer.currentness} />
  </details>;
}
