import { withListPage } from "../../list-page";
import { notFound } from "next/navigation";
import { BackToList, ListContextField, ContextLink as Link } from "../../../ui/navigation-context";
import { qnaRPC, questionDetail } from "../../../qna/read";
import { myCurrentness } from "../../../qna/currentness";
import { qnaLimits } from "../../../qna/write";
import { categories, answerSorts, QnaError } from "../../../qna/public";
import { qnaPageContext } from "../context";
import { AuthorTime, Eligibility, Message, Pagination, Tombstone } from "../shared";
import { AnswerForm } from "../answer-form";
import { AnswerComposer } from "../answer-composer";
import { AnswerCard } from "../answer-card";
import { CommentThread, type Comment } from "../comment-thread";
import { questionTimetables } from "../../../qna/timetables";
import { TimetableAttachments } from "../../../timetable/client";
import styles from "../qna.module.css";

async function QuestionDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ answers?: string; message?: string; sort?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const { client, access } = await qnaPageContext(), data = await questionDetail(client, id, query.answers, query.sort), question = data.question;
    const limits = access === "eligible" ? await qnaLimits(client) : null;
    const visible = [...(data.accepted_answer ? [data.accepted_answer] : []), ...data.answers];
    const ids = visible.map(a => a.answer_id);
    const mineRequest: Promise<Awaited<ReturnType<typeof myCurrentness>>> = ["eligible", "unverified", "revoked", "restricted", "profile_required"].includes(access)
      ? myCurrentness(client, ids) : Promise.resolve({});
    const previewsRequest: Promise<Record<string, Comment[]>> = ids.length
      ? (qnaRPC(client, "preview_qna_comments", { p_answers: ids }) as Promise<Record<string, Comment[]>>).catch(() => ({}))
      : Promise.resolve({});
    const [mine, previews, timetables] = await Promise.all([mineRequest, previewsRequest, questionTimetables(client, id)]);
    return <><nav className={styles.actions} aria-label="현재 위치"><BackToList fallback="/qna" label="질문 목록"/><span>질문 상세</span></nav><Message code={query.message} /><article className={styles.panel} data-mark-open={question.is_mine ? undefined : true}
      data-fresh-kind="question" data-fresh-id={question.question_id} data-fresh-at={question.created_at}><h1>{question.title}</h1><div className={styles.meta}><span>{categories[question.category]}</span></div><AuthorTime {...question} /><div className={styles.body}>{question.body}</div>
      {timetables.length > 0 && <section><h2>첨부 시간표</h2><TimetableAttachments attachments={timetables} /></section>}
      {access === "eligible" && question.is_mine && !question.has_replies && <div className={styles.actions} aria-label="내 질문 관리"><Link href={`/qna/${question.question_id}/edit`}>질문 수정</Link>
        <Link href={`/qna/${question.question_id}/delete`}>질문 삭제</Link></div>}{question.has_replies && question.is_mine && <p className={styles.muted}>첫 답변이 등록되어 질문을 수정하거나 삭제할 수 없습니다.</p>}
      <details className={styles.utilities}><summary>수정 이력·신고</summary><div className={styles.actions}><Link href={`/qna/${question.question_id}/history`}>질문 수정 이력</Link>
        <Link href={`/qna/reports/new?target_kind=question&context_kind=question&context_id=${question.question_id}`}>질문 신고</Link>
        {!question.is_mine && <Link href={`/qna/reports/new?target_kind=user&context_kind=question&context_id=${question.question_id}`}>작성자 신고</Link>}</div></details></article>
      <section aria-label="답변 목록">
        <header className={styles.answerHeading}>
          <h2 id="answers-title" tabIndex={-1}>답변 {question.answer_count}개</h2>
          {question.answer_count > 0 && <form className={styles.sort} action={`/qna/${question.question_id}`} method="get" aria-label="답변 정렬"><ListContextField/><select aria-label="답변 정렬 순서" name="sort" defaultValue={data.sort}>{Object.entries(answerSorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button type="submit" data-variant="secondary">적용</button></form>}
        </header>
        {limits ? <AnswerComposer openOnError={query.message === "invalid_input" || query.message === "invalid_evidence"}>
          <AnswerForm questionId={question.question_id} bodyMax={limits.body_max} />
        </AnswerComposer> : <Eligibility access={access} next={`/qna/${question.question_id}`} />}
        {question.answer_count > 0 && <details className={styles.answerOrderGuide}><summary>채택·정렬 안내</summary><p className={styles.muted}>질문자 채택 답변을 위에 표시하고, 나머지는 선택한 순서로 20개씩 표시합니다. 채택은 질문자의 선택이며 정확성 인증이 아닙니다. 채택 후에도 답변을 남길 수 있습니다.</p></details>}
        {visible.map(answer => {
          const accepted = data.accepted_answer?.answer_id === answer.answer_id ? data.accepted_answer : undefined;
          const comments = previews[answer.answer_id] ?? [];
          return <div key={answer.answer_id}>
            <AnswerCard answer={answer} accepted={accepted} currentness={mine[answer.answer_id]} canAccept={access === "eligible" && question.is_mine} canEdit={access === "eligible"} token={data.acceptance_token} hasAccepted={!!data.accepted_answer} sort={data.sort} />
            <CommentThread questionId={question.question_id} answerId={answer.answer_id} canWrite={access === "eligible"} comments={comments.slice(0, 3)} more={comments.length > 3} />
          </div>;
        })}
        {!question.answer_count && <p className={styles.empty}>아직 답변이 없습니다.</p>}<Pagination path={`/qna/${question.question_id}`} page={data.page} has_more={data.has_more} field="answers" filters={{ sort: data.sort }} />
      </section></>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <><Tombstone /><BackToList fallback="/qna" label="보던 목록으로 돌아가기"/></>;
    if (error instanceof QnaError && (error.code === "not_found" || error.code === "invalid_input")) notFound();
    return <Message code="unavailable" />;
  }
}

export const metadata = { title: "질문과 답변 · AICHIVE" };

export default withListPage(QuestionDetail);
