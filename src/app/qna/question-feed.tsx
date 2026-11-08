import { ListContextProvider, ContextLink as Link } from "../../ui/navigation-context";
import { categories, type Category, type QuestionSummary } from "../../qna/public";
import { AuthorTime, urlWith } from "./shared";
import { DiscussionIcon } from "../icons";
import styles from "./qna.module.css";

export function QuestionSearch({ q, category }: { q: string; category: Category | "" }) {
  return <><form className={styles.feedSearch} method="get" action="/qna" aria-label="질문 검색">
    <label htmlFor="question-query">질문 검색<input id="question-query" type="search" name="q" defaultValue={q} maxLength={100} enterKeyHint="search" placeholder="제목과 본문에서 궁금한 내용을 찾아보세요" /></label>
    <input type="hidden" name="category" value={category} /><button type="submit">검색</button>
  </form>{(q || category) && <Link className={styles.resetSearch} href="/qna">모든 검색 조건 초기화</Link>}<nav className={styles.categories} aria-label="질문 분야">
    <Link href={urlWith("/qna", { q })} aria-current={category === "" ? "page" : undefined}>전체</Link>
    {Object.entries(categories).map(([key, name]) => <Link key={key} href={urlWith("/qna", { q, category: key })} aria-current={category === key ? "page" : undefined}>{name}</Link>)}
  </nav></>;
}

export function QuestionFeed({ questions, returnTo }: { questions: QuestionSummary[]; returnTo?:string }) {
  return <ListContextProvider value={returnTo}><div className={styles.questionList} aria-label="질문 목록">{questions.map(question => <article className={styles.question} key={question.question_id} data-fresh-kind={question.is_mine ? undefined : "question"} data-fresh-id={question.question_id} data-fresh-at={question.created_at}>
    <div className={styles.questionContent}><h2><Link href={`/qna/${question.question_id}`}>{question.title}</Link>{!question.is_mine && <span data-fresh-badge className="newPostBadge" role="img" aria-label="새 글" hidden>n</span>}</h2>
      <p className={styles.excerpt}>{question.excerpt}</p>
      <div className={styles.questionFacts}>
        <span className={styles.badge}>{categories[question.category]}</span>
        <AuthorTime {...question} />
      </div>
      <Link className={styles.answerCount} href={`/qna/${question.question_id}#answers-title`} aria-label={`${question.title} · ${question.answer_count === 0 ? "답변 대기" : `답변 ${question.answer_count}개 보기`}`} data-waiting={question.answer_count === 0}>
        <DiscussionIcon />{question.answer_count === 0 ? "답변 대기" : `답변 ${question.answer_count}개`}
      </Link>
    </div>
  </article>)}</div></ListContextProvider>;
}
