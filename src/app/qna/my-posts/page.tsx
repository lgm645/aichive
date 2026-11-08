import { withListContext } from "../../../ui/list-context";
import Link from "next/link";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { AuthError } from "../../../auth/public";
import { QnaError, type MyPostView } from "../../../qna/public";
import { listMyPosts } from "../../../qna/read";
import { pageNumber } from "../../../qna/validation";
import { Message, Pagination, urlWith } from "../shared";
import styles from "../qna.module.css";

const path = "/qna/my-posts";
const views = { questions: "내가 쓴 질문", answers: "내가 쓴 답변" } as const;
const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

function postView(value: unknown): MyPostView {
  if (value === undefined || value === "questions") return "questions";
  if (value === "answers") return value;
  throw new QnaError("invalid_input");
}

export const metadata = { title: "내가 쓴 글 · AICHIVE", robots: { index: false, follow: false } };

export default async function MyPostsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const heading = <header className={styles.pageHeading}><div>
    <h1>내가 쓴 글</h1>
    <p className={styles.intro}>Q&A에 작성한 질문과 답변을 최신순으로 확인할 수 있어요.</p>
  </div></header>;
  let retry = path;
  try {
    const view = postView(params.view);
    const requestedPage = pageNumber(params.page);
    retry = urlWith(path, { view, page: requestedPage > 1 ? requestedPage : undefined });
    const client = await pageAuth();
    await requireAccount(client);
    const { posts, page, has_more } = await listMyPosts(client, view, requestedPage);
    const viewPath = urlWith(path, { view });
    return <>{heading}
      {params.message === "question_deleted" && <Message code={params.message} />}
      <nav className={styles.categories} aria-label="내가 쓴 글 종류">
        {Object.entries(views).map(([key, label]) => <Link key={key} href={urlWith(path, { view: key })}
          aria-current={view === key ? "page" : undefined} prefetch={false}>{label}</Link>)}
      </nav>
      {posts.length > 0 ? <section className={styles.questionList} aria-label={views[view]}>
        {posts.map(post => {
          const questionPath = `/qna/${post.question_id}`;
          const href = post.answer_id ? `${questionPath}/answers/${post.answer_id}` : questionPath;
          return <article className={styles.question} key={post.answer_id ?? post.question_id}>
            <div className={styles.questionContent}>
              <h2><Link href={withListContext(href,retry)} prefetch={false}>{post.title}</Link></h2>
              <time className={styles.badge} dateTime={post.created_at}>{dateFormat.format(new Date(post.created_at))}</time>
              <p className={styles.excerpt}>{post.excerpt}</p>
            </div>
          </article>;
        })}
      </section> : <section className={styles.empty} aria-label={views[view]}>
        <p>{page > 1 ? "이 페이지에 표시할 글이 없습니다."
          : view === "questions" ? "공개된 내 질문이 없습니다." : "공개된 내 답변이 없습니다."}</p>
        <Link href={page > 1 ? viewPath : "/qna"}>{page > 1 ? "첫 페이지로 이동" : "질문 목록 보기"}</Link>
      </section>}
      {(page > 1 || has_more) && <Pagination path={path} page={page} has_more={has_more} filters={{ view }} />}
      <p className={styles.muted}>내 글에 적용된 운영 조치는 <Link href="/qna/my-actions">내 조치</Link>에서 확인할 수 있어요.</p>
    </>;
  } catch (error) {
    if (error instanceof AuthError && error.code === "unauthenticated") {
      const next = params.view === "answers" ? `${path}?view=answers` : path;
      return <>{heading}<aside className={styles.panel}>
        <p>로그인하면 내가 쓴 질문과 답변을 볼 수 있어요.</p>
        <Link className={styles.button} href={`/login?next=${encodeURIComponent(next)}`}>로그인</Link>
      </aside></>;
    }
    if (error instanceof AuthError && error.code === "withdrawn") {
      return <>{heading}<p className={styles.message} role="alert">탈퇴한 계정의 작성 목록은 열 수 없습니다.</p><Link href="/qna">질문 목록 보기</Link></>;
    }
    const invalid = error instanceof QnaError && error.code === "invalid_input";
    if (invalid) retry = urlWith(path, { view: params.view === "answers" ? "answers" : undefined });
    return <>{heading}<p className={styles.message} role="alert">
      {invalid ? "요청한 목록이나 페이지를 찾을 수 없습니다." : "내가 쓴 글을 불러오지 못했습니다. 잠시 후 다시 시도해주세요."}
    </p><Link href={retry}>{invalid ? "첫 페이지로 이동" : "목록 다시 열기"}</Link></>;
  }
}
