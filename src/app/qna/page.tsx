import Link from "next/link";
import { categories } from "../../qna/public";
import { listQuestions } from "../../qna/read";
import { categoryValue, normalizedText } from "../../qna/validation";
import { QnaError } from "../../qna/public";
import { qnaPageContext } from "./context";
import { AuthorTime, Eligibility, Message, Pagination } from "./shared";
import styles from "./qna.module.css";

export default async function QnaList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  try {
    const q = normalizedText(params.q ?? "", 100, true, false), category = params.category === undefined || params.category === "" ? "" : categoryValue(params.category);
    const { client, access } = await qnaPageContext(), data = await listQuestions(client, { q, category, page: params.page });
    return <><h1>Q&A 지식 아카이브</h1><p className={styles.intro}>질문과 경험을 함께 기록하고, 필요한 정보를 다시 찾아보세요.</p><Message code={params.message} />
      <Eligibility access={access} writeLink />
      <form className={styles.search} method="get" action="/qna" aria-label="질문 검색"><label>검색<input type="search" name="q" defaultValue={q} maxLength={100} placeholder="제목과 본문에서 찾기" /></label>
        <label>카테고리<select name="category" defaultValue={category}><option value="">전체</option>{Object.entries(categories).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label><button type="submit">검색</button></form>
      <div aria-label="질문 목록">{data.questions.map(question => <article className={styles.question} key={question.question_id}>
        <h2><Link href={`/qna/${question.question_id}`}>{question.title}</Link></h2><div className={styles.meta}><span>{categories[question.category]}</span></div><AuthorTime {...question} /><span className={styles.muted}>답변 {question.answer_count}개</span><p className={styles.excerpt}>{question.excerpt}</p></article>)}</div>
      {!data.questions.length && <p className={styles.empty}>{q || category ? "조건에 맞는 질문이 없습니다." : "아직 질문이 없습니다."}</p>}
      <Pagination path="/qna" page={data.page} has_more={data.has_more} filters={{ q, category }} /></>;
  } catch (error) { return <><h1>Q&A 지식 아카이브</h1><Message code={error instanceof QnaError ? error.code : "unavailable"} /><Link href="/qna">목록 다시 열기</Link></>; }
}
