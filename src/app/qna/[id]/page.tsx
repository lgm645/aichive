import { notFound } from "next/navigation";
import Link from "next/link";
import { questionDetail } from "../../../qna/read";
import { qnaLimits } from "../../../qna/write";
import { categories, QnaError } from "../../../qna/public";
import { qnaPageContext } from "../context";
import { AuthorTime, Eligibility, Message, Pagination } from "../shared";
import { AnswerForm } from "../answer-form";
import { AnswerCard } from "../answer-card";
import styles from "../qna.module.css";

export default async function QuestionDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ answers?: string; message?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const { client, access } = await qnaPageContext(), data = await questionDetail(client, id, query.answers), question = data.question;
    const limits = access === "eligible" ? await qnaLimits(client) : null;
    return <><Message code={query.message} /><article className={styles.panel}><span className={styles.badge}>{categories[question.category]}</span><h1>{question.title}</h1><AuthorTime {...question} /><div className={styles.body}>{question.body}</div>
      <div className={styles.actions}><Link href={`/qna/${question.question_id}/history`}>질문 수정 이력</Link>{access === "eligible" && question.is_mine && <><Link href={`/qna/${question.question_id}/edit`}>질문 수정</Link>
        {!question.has_replies && <Link href={`/qna/${question.question_id}/delete`}>질문 삭제</Link>}</>}</div></article>
      <section aria-label="답변 목록"><h2>답변 {question.answer_count}개</h2><p className={styles.muted}>질문자 채택 답변을 위에 표시하고, 나머지는 새 답변부터 20개씩 표시합니다. 채택은 질문자의 선택이며 정확성 인증이 아닙니다. 채택 후에도 답변을 남길 수 있습니다.</p>
        {data.accepted_answer && <AnswerCard answer={data.accepted_answer} accepted={data.accepted_answer} canAccept={access === "eligible" && question.is_mine} canEdit={access === "eligible"} token={data.acceptance_token} hasAccepted />}
        {data.answers.map(answer => <AnswerCard key={answer.answer_id} answer={answer} canAccept={access === "eligible" && question.is_mine} canEdit={access === "eligible"} token={data.acceptance_token} hasAccepted={!!data.accepted_answer} />)}
        {!question.answer_count && <p className={styles.empty}>아직 답변이 없습니다.</p>}<Pagination path={`/qna/${question.question_id}`} page={data.page} has_more={data.has_more} field="answers" />
      </section><section className={styles.panel}><h2>답변 남기기</h2><Eligibility access={access} next={`/qna/${question.question_id}`} />{limits && <AnswerForm questionId={question.question_id} bodyMax={limits.body_max} />}</section></>;
  } catch (error) {
    if (error instanceof QnaError && (error.code === "not_found" || error.code === "invalid_input")) notFound();
    return <Message code="unavailable" />;
  }
}
