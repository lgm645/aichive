import { notFound } from "next/navigation";
import Link from "next/link";
import { questionDetail } from "../../../qna/read";
import { qnaLimits } from "../../../qna/write";
import { categories, answerTypes, QnaError } from "../../../qna/public";
import { qnaPageContext } from "../context";
import { AuthorTime, Eligibility, Message, Pagination } from "../shared";
import { AnswerForm } from "../answer-form";
import styles from "../qna.module.css";

export default async function QuestionDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ answers?: string; message?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const { client, access } = await qnaPageContext(), data = await questionDetail(client, id, query.answers), question = data.question;
    const limits = access === "eligible" ? await qnaLimits(client) : null;
    return <><Message code={query.message} /><article className={styles.panel}><span className={styles.badge}>{categories[question.category]}</span><h1>{question.title}</h1><AuthorTime {...question} /><div className={styles.body}>{question.body}</div>
      <div className={styles.actions}><Link href={`/qna/${question.question_id}/history`}>질문 수정 이력</Link>{access === "eligible" && question.is_mine && <><Link href={`/qna/${question.question_id}/edit`}>질문 수정</Link>
        {!question.has_replies && <Link href={`/qna/${question.question_id}/delete`}>질문 삭제</Link>}</>}</div></article>
      <section aria-label="답변 목록"><h2>답변 {question.answer_count}개</h2><p className={styles.muted}>새 답변부터 표시합니다. 작성 당시 학번대와 닉네임을 기록으로 남깁니다.</p>
        {data.answers.map(answer => <article className={styles.answer} key={answer.answer_id} id={`answer-${answer.answer_id}`}><span className={styles.badge}>{answerTypes[answer.answer_type]}</span><AuthorTime {...answer} />
          {answer.experience_period && <p className={styles.muted}>경험 시점: {answer.experience_period}</p>}{answer.source_description && <p className={styles.muted}>출처: {answer.source_description}</p>}
          <div className={styles.body}>{answer.body}</div>{answer.has_evidence && <img className={styles.image} src={`/qna/evidence/${answer.answer_id}`} alt="답변의 공식자료 근거 이미지" loading="lazy" />}
          <div className={styles.actions}><Link href={`/qna/${question.question_id}/answers/${answer.answer_id}/history`}>답변 수정 이력</Link>{access === "eligible" && answer.is_mine && <Link href={`/qna/${question.question_id}/answers/${answer.answer_id}/edit`}>답변 수정</Link>}</div></article>)}
        {!data.answers.length && <p className={styles.empty}>아직 답변이 없습니다.</p>}<Pagination path={`/qna/${question.question_id}`} page={data.page} has_more={data.has_more} field="answers" />
      </section><section className={styles.panel}><h2>답변 남기기</h2><Eligibility access={access} next={`/qna/${question.question_id}`} />{limits && <AnswerForm questionId={question.question_id} bodyMax={limits.body_max} />}</section></>;
  } catch (error) {
    if (error instanceof QnaError && (error.code === "not_found" || error.code === "invalid_input")) notFound();
    return <Message code="unavailable" />;
  }
}
