import { FieldError } from "../../../../ui/form-feedback";
import { withListPage } from "../../../list-page";
import { ResilientForm } from "../../../../ui/resilient-form";
import { ContextLink as Link } from "../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { questionDetail } from "../../../../qna/read";
import { qnaLimits } from "../../../../qna/write";
import { categories, QnaError } from "../../../../qna/public";
import { qnaPageContext } from "../../context";
import { AuthorTime, Eligibility, Message, Tombstone } from "../../shared";
import styles from "../../qna.module.css";

async function EditQuestion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const { client, access } = await qnaPageContext(), { question } = await questionDetail(client, id);
    if (access !== "eligible") return <><h1>질문 수정</h1><Eligibility access={access} next={`/qna/${id}`} /></>;
    if (!question.is_mine) return <><h1>질문 수정</h1><Message code="forbidden" /><Link href={`/qna/${id}`}>질문으로 돌아가기</Link></>;
    if (question.has_replies) return <><h1>질문 수정</h1><Message code="question_locked" /><Link href={`/qna/${id}`}>질문으로 돌아가기</Link></>;
    const limits = await qnaLimits(client);
    return <><h1>질문 수정</h1><AuthorTime {...question} /><Message code={query.message} /><Link href={`/qna/${id}`}>질문으로 돌아가기</Link>
      <ResilientForm className={`${styles.panel} ${styles.form}`} method="post" action="/qna/actions" aria-label="질문 수정">
        <input type="hidden" name="operation" value="edit_question" /><input type="hidden" name="question_id" value={question.question_id} /><input type="hidden" name="expected_revision_id" value={question.revision_id} />
        <label>카테고리<select name="category" required defaultValue={question.category}>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><FieldError name="category"/></label>
        <label>제목<input name="title" required maxLength={limits.title_max} defaultValue={question.title} /><FieldError name="title"/></label>
        <label>본문<textarea name="body" required maxLength={limits.body_max} rows={12} defaultValue={question.body} /><FieldError name="body"/></label>
        <p className={styles.muted}>수정 전 내용도 공개 이력에 남습니다. 개인정보를 포함하지 않도록 확인해주세요.</p><button type="submit">질문 수정 저장</button>
      </ResilientForm></>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <Tombstone />; if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}

export const metadata = { title: "질문 수정 · AICHIVE" };

export default withListPage(EditQuestion);
