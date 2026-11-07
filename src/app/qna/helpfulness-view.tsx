import { ResilientForm } from "../../ui/resilient-form";
import type { Answer, AnswerSort, HelpfulnessCounts } from "../../qna/public";
import styles from "./qna.module.css";

export function EvaluationCounts({ helpful_count, not_helpful_count }: HelpfulnessCounts) {
  return <div className={styles.counts} aria-label="답변 도움 평가 집계"><span>도움돼요 {helpful_count}</span><span>도움되지 않았어요 {not_helpful_count}</span></div>;
}

export function HelpfulnessControls({ answer, canVote, sort }: { answer: Answer; canVote: boolean; sort: AnswerSort }) {
  return <div className={styles.helpfulness}>
    {canVote && !answer.is_mine ? <ResilientForm refreshOnSuccess action="/qna/actions" method="post" aria-label="답변 도움 평가">
      <input type="hidden" name="operation" value="set_helpfulness" /><input type="hidden" name="question_id" value={answer.question_id} />
      <input type="hidden" name="answer_id" value={answer.answer_id} /><input type="hidden" name="expected_revision_id" value={answer.revision_id} />
      <input type="hidden" name="expected_event_id" value={answer.helpfulness_token ?? ""} /><input type="hidden" name="sort" value={sort} />
      <div className={styles.counts}><button type="submit" name="value" value="helpful" aria-pressed={answer.my_helpfulness === "helpful"}>도움돼요 {answer.helpful_count}</button>
        <button type="submit" name="value" value="not_helpful" aria-pressed={answer.my_helpfulness === "not_helpful"}>도움되지 않았어요 {answer.not_helpful_count}</button>
        {answer.my_helpfulness && <button type="submit" name="value" value="">평가 취소</button>}</div>
    </ResilientForm> : <EvaluationCounts {...answer} />}
    {answer.my_helpfulness && <p className={styles.muted}>내 평가: {answer.my_helpfulness === "helpful" ? "도움돼요" : "도움되지 않았어요"}</p>}
    {canVote && answer.is_mine && <p className={styles.muted}>내 답변에는 평가할 수 없습니다.</p>}
  </div>;
}
