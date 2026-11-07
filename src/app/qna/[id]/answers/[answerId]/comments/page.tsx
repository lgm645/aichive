import { withListPage } from "../../../../../list-page";
import { ContextLink as Link } from "../../../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { answerDetail, qnaRPC } from "../../../../../../qna/read";
import { QnaError } from "../../../../../../qna/public";
import { pageNumber, publicId } from "../../../../../../qna/validation";
import { qnaPageContext } from "../../../../context";
import { CommentThread, type Comment } from "../../../../comment-thread";
import { AuthorTime, Eligibility, Message, Pagination, Tombstone } from "../../../../shared";
import styles from "../../../../qna.module.css";

async function AnswerComments({ params, searchParams }: {
  params: Promise<{ id: string; answerId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    const [route, query] = await Promise.all([params, searchParams]);
    const questionId = publicId(route.id), answerId = publicId(route.answerId);
    const page = pageNumber(query.page), focus = query.focus === undefined ? null : publicId(query.focus);
    const { client, access } = await qnaPageContext();
    const answer = await answerDetail(client, answerId, questionId);
    const data = await qnaRPC(client, "list_qna_comments", { p_answer: answerId, p_page: page, p_focus: focus }) as {
      comments: Comment[]; has_more: boolean; focus: Comment | null;
    };
    const comments = data.focus && !data.comments.some(c => c.id === data.focus?.id) ? [data.focus, ...data.comments] : data.comments;
    const path = `/qna/${questionId}/answers/${answerId}/comments`;
    return <><h1>답변 댓글</h1><p><Link href={`/qna/${questionId}?answers=${answer.answer_page}#answer-${answerId}`}>원래 답변으로 돌아가기</Link></p>
      <article className={styles.panel}><h2>답변</h2><AuthorTime {...answer} /><p className={styles.body}>{answer.body}</p></article>
      {query.message === "comment_created" ? <p role="status">댓글을 등록했습니다.</p> :
        query.message === "comment_deleted" ? <p role="status">댓글을 삭제했습니다.</p> : <Message code={query.message} />}
      <CommentThread full questionId={questionId} answerId={answerId} canWrite={access === "eligible"} comments={comments} />
      {access !== "eligible" && <Eligibility access={access} next={`/qna/${questionId}`} />}
      {(page > 1 || data.has_more) && <Pagination path={path} page={page} has_more={data.has_more} />}
    </>;
  } catch (error) {
    if (error instanceof QnaError && error.code === "hidden") return <Tombstone />;
    if (error instanceof QnaError && error.code === "not_found") notFound();
    return <><h1>답변 댓글</h1><Message code={error instanceof QnaError ? error.code : "unavailable"} /><Link href="/qna">질문 목록</Link></>;
  }
}

export const metadata = { title: "답변 댓글 · AICHIVE" };

export default withListPage(AnswerComments);
