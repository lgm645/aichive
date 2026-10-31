import Link from "next/link";
import { listQuestions } from "../../qna/read";
import { categoryValue, normalizedText } from "../../qna/validation";
import { QnaError } from "../../qna/public";
import { qnaPageContext } from "./context";
import { Eligibility, Message, Pagination } from "./shared";
import { QuestionFeed, QuestionSearch } from "./question-feed";
import styles from "./qna.module.css";

export default async function QnaList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  try {
    const q = normalizedText(params.q ?? "", 100, true, false), category = params.category === undefined || params.category === "" ? "" : categoryValue(params.category);
    const { client, access } = await qnaPageContext(), data = await listQuestions(client, { q, category, page: params.page });
    return <><header className={styles.pageHeading}><div><h1>Q&A 지식 아카이브</h1><p className={styles.intro}>궁금한 건 묻고, 경험과 근거를 함께 나눠요.</p></div>
      {access === "eligible" && <Eligibility access={access} writeLink />}</header><Message code={params.message} />
      {access !== "eligible" && <Eligibility access={access} />}
      <QuestionSearch q={q} category={category} />
      <QuestionFeed questions={data.questions} />
      {!data.questions.length && <p className={styles.empty}>{q || category ? "조건에 맞는 질문이 없습니다." : "아직 질문이 없습니다."}</p>}
      <Pagination path="/qna" page={data.page} has_more={data.has_more} filters={{ q, category }} /></>;
  } catch (error) { return <><h1>Q&A 지식 아카이브</h1><Message code={error instanceof QnaError ? error.code : "unavailable"} /><Link href="/qna">목록 다시 열기</Link></>; }
}
