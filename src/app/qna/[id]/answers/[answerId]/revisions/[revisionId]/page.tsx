import { withListPage } from "../../../../../../list-page";
import { ContextLink as Link } from "../../../../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { answerDetail, answerRevision } from "../../../../../../../qna/read";
import { answerTypes, attributionLabel, QnaError } from "../../../../../../../qna/public";
import { qnaPageContext } from "../../../../../context";
import { Message, RevisionHeading, Tombstone } from "../../../../../shared";
import { CurrentnessHistory } from "../../../../../currentness-view";
import { EvaluationCounts } from "../../../../../helpfulness-view";
import { answerSort } from "../../../../../../../qna/validation";
import styles from "../../../../../qna.module.css";
import { BodyComparison } from "../../../../../revision-changes";

async function Revision({ params, searchParams }: { params: Promise<{ id: string; answerId: string; revisionId: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { id, answerId, revisionId } = await params, query = await searchParams;
  try {
    const sort = answerSort(query.sort), { client } = await qnaPageContext(), r = await answerRevision(client, answerId, id, revisionId), answer = await answerDetail(client, answerId, id, sort);
    return <><h1>답변 버전 보기</h1><p className={styles.intro}>선택한 시점의 내용을 보존합니다. 질문자 채택은 정확성을 보증하지 않습니다.</p>
      <Link href={`/qna/${id}?answers=${answer.answer_page}${sort === "helpful" ? "&sort=helpful" : ""}#answer-${answerId}`}>현재 답변 보기</Link>
      {!r.is_current&&<BodyComparison previous={r.body} current={answer.body} previousVersion={r.revision_number} currentVersion={answer.revision_number}/>}
      <article className={styles.panel}><RevisionHeading {...r} /><p className={styles.muted}>{attributionLabel(r.author)}</p><span className={styles.badge}>{answerTypes[r.answer_type]}</span>
        {r.source_description && <p className={styles.muted}>출처: {r.source_description}</p>}{r.experience_period && <p className={styles.muted}>경험 시점: {r.experience_period}</p>}
        <div className={styles.body}>{r.body}</div>{r.has_evidence && <img className={styles.image} src={`/qna/evidence/${answerId}?revision=${r.revision_id}`} alt={`버전 ${r.revision_number}의 공식자료 근거 이미지`} />}<EvaluationCounts {...r} /><CurrentnessHistory summary={r.currentness} /></article></>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <Tombstone />; if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}

export const metadata = { title: "답변 과거 버전 · AICHIVE" };

export default withListPage(Revision);
