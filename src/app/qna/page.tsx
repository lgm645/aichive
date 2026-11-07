import { listLocation, withListContext } from "../../ui/list-context";
import Link from "next/link";
import { listQuestions } from "../../qna/read";
import { categoryValue, normalizedText } from "../../qna/validation";
import { QnaError } from "../../qna/public";
import { qnaPageContext } from "./context";
import { Eligibility, Message, Pagination } from "./shared";
import { QuestionFeed, QuestionSearch } from "./question-feed";
import { PencilIcon } from "../icons";
import styles from "./qna.module.css";

export default async function QnaList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  try {
    const q = normalizedText(params.q ?? "", 100, true, false), category = params.category === undefined || params.category === "" ? "" : categoryValue(params.category);
    const { client, access } = await qnaPageContext(), data = await listQuestions(client, { q, category, page: params.page });
    return <><header className={styles.pageHeading}>
      <h1>Q&A</h1>
      {access === "eligible" && <Link className={`${styles.button} ${styles.floatingAction}`} href={withListContext("/qna/new",listLocation("/qna",params))}><PencilIcon />질문하기</Link>}
      {access === "guest" && <Link className={styles.button} href="/login?next=%2Fqna%2Fnew"><PencilIcon />질문하기</Link>}
      {access === "unverified" && <Link className={styles.secondaryAction} href="/account/verification">회원 인증</Link>}
      {access === "profile_required" && <Link className={styles.secondaryAction} href="/account/profile#nickname">닉네임 설정</Link>}
    </header><Message code={params.message} />
      <QuestionSearch q={q} category={category} />
      <QuestionFeed questions={data.questions} returnTo={listLocation("/qna",params)} />
      {!data.questions.length && <p className={styles.empty}>{q || category ? "조건에 맞는 질문이 없습니다." : "아직 질문이 없습니다."}</p>}
      <Pagination path="/qna" page={data.page} has_more={data.has_more} filters={{ q, category }} />
      {access !== "eligible" && <details className={styles.utilities}><summary>질문·답변 작성 안내</summary><Eligibility access={access} next="/qna/new" /></details>}
    </>;
  } catch (error) { return <><h1>Q&A 지식 아카이브</h1><Message code={error instanceof QnaError ? error.code : "unavailable"} /><Link href="/qna">목록 다시 열기</Link></>; }
}

export const metadata = { title: "질문 목록 · AICHIVE" };
