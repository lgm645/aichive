import { withListPage } from "../../../list-page";
import { ContextLink as Link } from "../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { questionHistory } from "../../../../qna/read";
import { categories, attributionLabel, QnaError } from "../../../../qna/public";
import { qnaPageContext } from "../../context";
import { Message, Pagination, RevisionHeading, Tombstone } from "../../shared";
import styles from "../../qna.module.css";
import { RevisionChanges } from "../../revision-changes";

async function QuestionHistory({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const { client } = await qnaPageContext(), history = await questionHistory(client, id, query.page);
    return <><h1>질문 수정 이력</h1><p className={styles.intro}>최초 게시 내용과 이후 수정 내용을 최신 버전부터 확인할 수 있습니다.</p><Link href={`/qna/${id}`}>현재 질문 보기</Link>
      {history.revisions.map((r, index) => { const older=history.revisions[index+1]; return <article className={styles.panel} key={r.revision_id}><RevisionHeading {...r} />{older&&r.revision_number===older.revision_number+1&&<RevisionChanges fields={[["제목",older.title,r.title],["본문",older.body,r.body],["카테고리",older.category,r.category]]}/>}<p className={styles.muted}>{attributionLabel(r.author)}</p><span className={styles.badge}>{categories[r.category]}</span><h2>{r.title}</h2><div className={styles.body}>{r.body}</div></article>; })}
      {!history.revisions.length && <p className={styles.empty}>이 페이지에 수정 이력이 없습니다.</p>}<Pagination path={`/qna/${id}/history`} {...history} /></>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <Tombstone />; if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}

export const metadata = { title: "질문 수정 이력 · AICHIVE" };

export default withListPage(QuestionHistory);
