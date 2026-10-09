import Link from "next/link";
import { notFound } from "next/navigation";
import { answerDetail, answerHistory } from "../../../../../../qna/read";
import { answerTypes, attributionLabel, QnaError } from "../../../../../../qna/public";
import { qnaPageContext } from "../../../../context";
import { Message, Pagination, RevisionHeading } from "../../../../shared";
import styles from "../../../../qna.module.css";

export default async function AnswerHistory({ params, searchParams }: { params: Promise<{ id: string; answerId: string }>; searchParams: Promise<{ page?: string }> }) {
  const { id, answerId } = await params, query = await searchParams;
  try {
    const { client } = await qnaPageContext(), history = await answerHistory(client, answerId, id, query.page), answer = await answerDetail(client, answerId, id);
    return <><h1>답변 수정 이력</h1><p className={styles.intro}>답변 유형·출처·경험 시점·근거 이미지를 각 버전의 내용과 함께 보존합니다.</p><Link href={`/qna/${id}?answers=${answer.answer_page}#answer-${answerId}`}>현재 답변 보기</Link>
      {history.revisions.map(r => <article className={styles.panel} key={r.revision_id}><RevisionHeading {...r} /><p className={styles.muted}>{attributionLabel(r.author)}</p><span className={styles.badge}>{answerTypes[r.answer_type]}</span>
        {r.experience_period && <p className={styles.muted}>경험 시점: {r.experience_period}</p>}{r.source_description && <p className={styles.muted}>출처: {r.source_description}</p>}
        <div className={styles.body}>{r.body}</div>{r.has_evidence && <img className={styles.image} src={`/qna/evidence/${answerId}?revision=${r.revision_id}`} alt={`버전 ${r.revision_number}의 공식자료 근거 이미지`} loading="lazy" />}</article>)}
      {!history.revisions.length && <p className={styles.empty}>이 페이지에 수정 이력이 없습니다.</p>}<Pagination path={`/qna/${id}/answers/${answerId}/history`} {...history} /></>;
  } catch (error) { if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}
