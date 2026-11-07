import { withListPage } from "../../../../../list-page";
import { ContextLink as Link } from "../../../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { answerDetail, answerHistory } from "../../../../../../qna/read";
import { answerTypes, attributionLabel, QnaError } from "../../../../../../qna/public";
import { qnaPageContext } from "../../../../context";
import { Message, Pagination, RevisionHeading, Tombstone } from "../../../../shared";
import { CurrentnessHistory } from "../../../../currentness-view";
import { EvaluationCounts } from "../../../../helpfulness-view";
import { answerSort } from "../../../../../../qna/validation";
import styles from "../../../../qna.module.css";
import { RevisionChanges } from "../../../../revision-changes";

async function AnswerHistory({ params, searchParams }: { params: Promise<{ id: string; answerId: string }>; searchParams: Promise<{ page?: string; sort?: string }> }) {
  const { id, answerId } = await params, query = await searchParams;
  try {
    const sort = answerSort(query.sort), { client } = await qnaPageContext(), history = await answerHistory(client, answerId, id, query.page), answer = await answerDetail(client, answerId, id, sort);
    return <><h1>답변 수정 이력</h1><p className={styles.intro}>각 버전의 내용·근거와 도움 평가·정보 평가·제보 시각을 보존합니다. 새 평가는 현재 버전에서 남길 수 있습니다.</p><Link href={`/qna/${id}?answers=${answer.answer_page}${sort === "helpful" ? "&sort=helpful" : ""}#answer-${answerId}`}>현재 답변 보기</Link>
      {history.revisions.map((r,index) => { const older=history.revisions[index+1]; return <article className={styles.panel} key={r.revision_id}><RevisionHeading {...r} />{older&&r.revision_number===older.revision_number+1&&<RevisionChanges fields={[["본문",older.body,r.body],["답변 유형",older.answer_type,r.answer_type],["경험 시점",older.experience_period,r.experience_period],["출처 설명",older.source_description,r.source_description]]}/>}<p className={styles.muted}>{attributionLabel(r.author)}</p><span className={styles.badge}>{answerTypes[r.answer_type]}</span>
        {r.experience_period && <p className={styles.muted}>경험 시점: {r.experience_period}</p>}{r.source_description && <p className={styles.muted}>출처: {r.source_description}</p>}
        <div className={styles.body}>{r.body}</div>{r.has_evidence && <img className={styles.image} src={`/qna/evidence/${answerId}?revision=${r.revision_id}`} alt={`버전 ${r.revision_number}의 공식자료 근거 이미지`} loading="lazy" />}<EvaluationCounts {...r} /><CurrentnessHistory summary={r.currentness} /></article>; })}
      {!history.revisions.length && <p className={styles.empty}>이 페이지에 수정 이력이 없습니다.</p>}<Pagination path={`/qna/${id}/answers/${answerId}/history`} {...history} filters={{ sort }} /></>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <Tombstone />; if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}

export const metadata = { title: "답변 수정 이력 · AICHIVE" };

export default withListPage(AnswerHistory);
