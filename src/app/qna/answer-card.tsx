import { ResilientForm } from "../../ui/resilient-form";
import { ContextLink as Link } from "../../ui/navigation-context";
import { answerTypes, type Answer, type AcceptedAnswer, type AnswerSort } from "../../qna/public";
import { AuthorTime } from "./shared";
import { HelpfulnessControls } from "./helpfulness-view";
import { CurrentnessControls } from "./currentness-view";
import type { MyCurrentness } from "../../qna/currentness";
import { PersonIcon } from "../icons";
import styles from "./qna.module.css";

export function AnswerCard({ answer, accepted, canAccept, canEdit, token, hasAccepted, sort, currentness }: {
  answer: Answer; accepted?: AcceptedAnswer; canAccept: boolean; canEdit: boolean; token: string | null; hasAccepted: boolean; sort: AnswerSort;
  currentness?: MyCurrentness;
}) {
  const sortQuery = sort === "helpful" ? "?sort=helpful" : "";
  return <article className={styles.answer} id={`answer-${answer.answer_id}`} data-accepted={accepted ? "true" : undefined}>
    {accepted && <div className={styles.acceptance}><strong>질문자 채택</strong><span>질문 작성자가 가장 도움이 되었다고 선택한 답변입니다.</span>
      <span>채택 시점: <time dateTime={accepted.accepted_at}>{new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" }).format(new Date(accepted.accepted_at))}</time></span>
      {accepted.changed_since_acceptance && <span>채택 이후 내용이 변경되었습니다.</span>}
      <Link href={`/qna/${answer.question_id}/answers/${answer.answer_id}/revisions/${accepted.accepted_revision_id}${sortQuery}`}>채택 당시 내용 보기</Link></div>}
    <header className={styles.answerHeader}>
      <span className={styles.answerAvatar}><PersonIcon /></span>
      <div><AuthorTime {...answer} /><span className={styles.badge}>{answerTypes[answer.answer_type]}</span></div>
    </header>
    {answer.experience_period && <p className={styles.muted}>경험 시점: {answer.experience_period}</p>}{answer.source_description && <p className={styles.muted}>출처: {answer.source_description}</p>}
    <div className={styles.body}>{answer.body}</div>{answer.has_evidence && <img className={styles.image} src={`/qna/evidence/${answer.answer_id}`} alt="답변의 공식자료 근거 이미지" loading="lazy" />}
    <HelpfulnessControls answer={answer} canVote={canEdit} sort={sort} />
    <CurrentnessControls answer={answer} mine={currentness} canVote={canEdit} sort={sort} />
    {answer.revision_number > 1 && <p className={styles.muted}>수정된 답변 · 버전 {answer.revision_number}의 평가입니다. <Link href={`/qna/${answer.question_id}/answers/${answer.answer_id}/history${sortQuery}`}>이전 버전 평가 확인</Link></p>}
    <div className={styles.actions} aria-label="답변 작성자·질문자 동작">
      {canEdit && answer.is_mine && <Link href={`/qna/${answer.question_id}/answers/${answer.answer_id}/edit`}>답변 수정</Link>}
      {canAccept && <ResilientForm refreshOnSuccess action="/qna/actions" method="post"><input type="hidden" name="operation" value={accepted ? "cancel_acceptance" : "accept_answer"} />
        <input type="hidden" name="question_id" value={answer.question_id} /><input type="hidden" name="expected_event_id" value={token ?? ""} />
        <input type="hidden" name="sort" value={sort} />
        {!accepted && <input type="hidden" name="answer_id" value={answer.answer_id} />}
        <button type="submit" data-variant={accepted ? "secondary" : undefined} aria-label={accepted ? "질문자 채택 취소" : "이 답변을 질문자 채택"}>{accepted ? "채택 취소" : hasAccepted ? "이 답변으로 채택 변경" : "이 답변 채택"}</button></ResilientForm>}
    </div><details className={styles.utilities}><summary>수정 이력·신고</summary><div className={styles.actions}>
      <Link href={`/qna/${answer.question_id}/answers/${answer.answer_id}/history${sortQuery}`}>답변 수정 이력</Link>
      <Link href={`/qna/reports/new?target_kind=answer&context_kind=answer&context_id=${answer.answer_id}`}>답변 신고</Link>
      {!answer.is_mine && <Link href={`/qna/reports/new?target_kind=user&context_kind=answer&context_id=${answer.answer_id}`}>작성자 신고</Link>}
    </div></details>
  </article>;
}
