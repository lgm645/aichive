import { withListPage } from "../../../../../list-page";
import { ContextLink as Link } from "../../../../../../ui/navigation-context";
import { notFound } from "next/navigation";
import { answerDetail } from "../../../../../../qna/read";
import { qnaLimits } from "../../../../../../qna/write";
import { QnaError } from "../../../../../../qna/public";
import { qnaPageContext } from "../../../../context";
import { AuthorTime, Eligibility, Message, Tombstone } from "../../../../shared";
import { AnswerForm } from "../../../../answer-form";
import styles from "../../../../qna.module.css";

async function EditAnswer({ params, searchParams }: { params: Promise<{ id: string; answerId: string }>; searchParams: Promise<{ message?: string }> }) {
  const { id, answerId } = await params, query = await searchParams;
  try {
    const { client, access } = await qnaPageContext(), answer = await answerDetail(client, answerId, id);
    if (access !== "eligible") return <><h1>답변 수정</h1><Eligibility access={access} next={`/qna/${id}`} /></>;
    if (!answer.is_mine) return <><h1>답변 수정</h1><Message code="forbidden" /><Link href={`/qna/${id}`}>질문으로 돌아가기</Link></>;
    const limits = await qnaLimits(client);
    return <><h1>답변 수정</h1><AuthorTime {...answer} /><Message code={query.message} /><Link href={`/qna/${id}?answers=${answer.answer_page}#answer-${answerId}`}>현재 답변 보기</Link><section className={styles.panel}><AnswerForm questionId={id} bodyMax={limits.body_max} answer={answer} /></section></>;
  } catch (error) { if (error instanceof QnaError && error.code === "hidden") return <Tombstone />; if (error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code)) notFound(); return <Message code="unavailable" />; }
}

export const metadata = { title: "답변 수정 · AICHIVE" };

export default withListPage(EditAnswer);
