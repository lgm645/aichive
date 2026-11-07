import { ResilientForm } from "../../ui/resilient-form";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import styles from "./qna.module.css";
import { attributionLabel } from "../../qna/public";
import type { PublicIdentity } from "../../auth/public";

export interface Comment { id: string; body: string; created_at: string; mine: boolean; author: PublicIdentity }
const date = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });

export function CommentThread({ questionId, answerId, canWrite, comments = [], more = false, full = false }: {
  questionId: string; answerId: string; canWrite: boolean; comments?: Comment[]; more?: boolean; full?: boolean;
}) {
  const path = `/qna/${questionId}/answers/${answerId}/comments`;
  return <section className={styles.commentThread} aria-label="답변 댓글">
    {comments.map(comment => <article id={`comment-${comment.id}`} className={styles.comment} key={comment.id}>
      <div className={styles.meta}><span>{attributionLabel(comment.author)}</span><time dateTime={comment.created_at}>{date.format(new Date(comment.created_at))}</time></div>
      <p className={styles.body}>{comment.body}</p>
      {comment.mine && <ResilientForm confirmation="이 댓글을 삭제할까요? 삭제할 댓글의 내용을 확인해 주세요." method="post" action="/qna/comments/actions">
        <input type="hidden" name="operation" value="delete" /><input type="hidden" name="question" value={questionId} />
        <input type="hidden" name="answer" value={answerId} /><input type="hidden" name="comment" value={comment.id} />
        <button type="submit" data-variant="secondary">댓글 삭제</button>
      </ResilientForm>}
    </article>)}
    {(!full && more) && <Link href={path}>댓글 보기</Link>}
    {!comments.length && <p className={styles.muted}>아직 댓글이 없습니다.</p>}
    {full && !canWrite && <p className={styles.muted}>댓글 작성에는 로그인과 회원 인증이 필요합니다. <Link href={"/login?next=" + encodeURIComponent("/qna/" + questionId)}>로그인하고 원래 질문으로 돌아가기</Link></p>}
    {canWrite && <details className={styles.utilities} open={full}><summary>댓글 달기</summary>
      <ResilientForm className={styles.form} method="post" action="/qna/comments/actions">
        <input type="hidden" name="operation" value="create" /><input type="hidden" name="question" value={questionId} />
        <input type="hidden" name="answer" value={answerId} /><input type="hidden" name="request" value={randomUUID()} />
        <label>댓글 내용<textarea name="body" required maxLength={2000} /></label>
        <button type="submit">댓글 등록</button>
      </ResilientForm>
    </details>}
  </section>;
}
