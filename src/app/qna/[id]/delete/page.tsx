import { withListPage } from "../../../list-page";
import { ResilientForm } from "../../../../ui/resilient-form";
import { ContextLink as Link } from "../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { questionDetail } from "../../../../qna/read";
import { QnaError } from "../../../../qna/public";
import { qnaPageContext } from "../../context";
import { Eligibility, Message, Tombstone } from "../../shared";
import styles from "../../qna.module.css";

async function DeleteQuestion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const { client, access } = await qnaPageContext(), { question } = await questionDetail(client, id);
    if (access !== "eligible") return <><h1>질문 삭제</h1><Eligibility access={access} next={`/qna/${id}`} /></>;
    return <><h1>질문 삭제</h1><Message code={query.message} /><Link href={`/qna/${id}`}>질문으로 돌아가기</Link>
      {!question.is_mine ? <Message code="forbidden" /> : question.has_replies ? <Message code="has_answers" /> : <ResilientForm confirmation="이 질문과 수정 이력은 삭제 후 복구할 수 없습니다. 삭제할 질문이 맞는지 확인해 주세요." className={`${styles.panel} ${styles.form}`} method="post" action="/qna/actions" aria-label="질문 삭제">
        <h2>{question.title}</h2><p>이 질문과 수정 이력을 삭제합니다. 삭제 후에는 복구할 수 없습니다. 첫 답변이 먼저 등록되면 삭제가 거부됩니다.</p>
        <input type="hidden" name="operation" value="delete_question" /><input type="hidden" name="question_id" value={question.question_id} /><input type="hidden" name="expected_revision_id" value={question.revision_id} /><button type="submit">답변이 없는 질문 삭제</button>
      </ResilientForm>}</>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <Tombstone />; if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}

export const metadata = { title: "질문 삭제 확인 · AICHIVE" };

export default withListPage(DeleteQuestion);
