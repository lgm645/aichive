import { ListContextProvider, ContextLink as Link, ListContextField } from "../../ui/navigation-context";
import { defaultNoticePageSize, noticePageSizes, type Notice, type NoticeSource } from "../../notices/public";
import { sourcePath } from "../../notices/navigation";
import { ExternalLinkIcon, SearchIcon } from "../icons";
import styles from "./notices.module.css";

export function NoticeFeedHeader({ title }: { title: string }) {
  return <header className={styles.pageHeading}><h1>{title}</h1></header>;
}

export function NoticeSearch({ path, sources, source, category, q, limit = defaultNoticePageSize }: { path: string; sources: NoticeSource[]; source: string; category: string; q: string; limit?: number }) {
  const selected = sources.find(item => item.source_id === source);
  return <form key={JSON.stringify([path, source, category, q])} className={styles.searchForm} method="get" action={path} aria-label="공지 검색">
    {limit !== defaultNoticePageSize && <input type="hidden" name="limit" value={limit} />}
    <div className={styles.searchRow}><label htmlFor="notice-query">공지 제목 검색<input id="notice-query" name="q" type="search" enterKeyHint="search" maxLength={100} defaultValue={q} placeholder="장학금, 수강 신청 등" /></label><button type="submit"><SearchIcon />검색</button></div>
    <details className={styles.filters}><summary><span>출처·분류 필터</span>{source && <span className={styles.filterValue}>출처: {selected?.display_name ?? "선택한 출처"}</span>}{category && <span className={styles.filterValue}>분류: {category}</span>}</summary>
      <div className={styles.filterFields}><label htmlFor="notice-source">출처<select id="notice-source" name="source" defaultValue={source}><option value="">전체 출처</option>{source && !selected && <option value={source}>선택한 출처</option>}{sources.map(item => <option key={item.source_id} value={item.source_id}>{item.display_name}</option>)}</select></label>
        <label htmlFor="notice-category">분류<input id="notice-category" list="notice-categories" name="category" maxLength={80} defaultValue={category} placeholder="예: 장학, 학사" /><datalist id="notice-categories">{Array.from(new Set(["학사", "장학", "소식", "혜택", "기타", ...sources.map(item => item.category)])).filter(value => typeof value === "string" && value).map(value => <option key={value} value={value} />)}</datalist><small>출처별 분류명을 선택하거나 입력해 주세요.</small></label><button type="submit" data-variant="secondary">필터 적용</button></div>
    </details>
    {(source || category || q) && <Link className={styles.reset} href={limit === defaultNoticePageSize ? path : `${path}?limit=${limit}`}>검색 조건 지우기</Link>}
  </form>;
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Seoul" });

export function ReadableNoticeList({ notices, returnTo }: { notices: Notice[]; returnTo?:string }) {
  if (!notices.length) return null;
  return <ListContextProvider value={returnTo}><ul className={styles.noticeList} aria-label="공지 목록">{notices.map(notice => <li key={notice.notice_id} data-notice={notice.notice_id} data-fresh-kind="notice" data-fresh-id={notice.notice_id} data-fresh-at={notice.published_at ?? notice.first_seen_at}>
    <article className={styles.noticeRow}><h2>{notice.is_fixed && <span className={styles.fixed}>고정 공지</span>}{notice.url ? <a data-mark-link href={notice.url} target="_blank" rel="noopener noreferrer" aria-label={`${notice.title} 원문 새 탭에서 보기`}>{notice.title}</a> : notice.title}<span data-fresh-badge className="newPostBadge" role="img" aria-label="새 글" hidden>n</span></h2>
      <div className={styles.noticeMeta}><Link href={sourcePath(notice.source.source_id)}>{notice.source.display_name}</Link>{notice.category && <span>{notice.category}</span>}<span>{notice.published_at ? "게시일" : "최초 확인일"} <time dateTime={notice.display_at}>{dateFormat.format(new Date(notice.display_at))}</time></span>{!notice.published_at && <span>게시일 미제공</span>}{notice.has_attachment && <span>첨부 있음</span>}{!notice.url && <span>원문 링크 없음</span>}</div>
      {notice.url && <a data-mark-link className={styles.original} href={notice.url} target="_blank" rel="noopener noreferrer" aria-label={`${notice.title} 원문 새 탭에서 보기`}>원문<ExternalLinkIcon /></a>}
    </article>
  </li>)}</ul></ListContextProvider>;
}

export function NoticePageSizeForm({ path, filters, limit }: { path: string; filters: Record<string, string>; limit: number }) {
  return <form className={styles.pageSizeForm} method="get" action={path} aria-label="공지 표시 개수">
    <ListContextField/>
    {Object.entries(filters).filter(([, value]) => value).map(([name, value]) =>
      <input key={name} type="hidden" name={name} value={value} />)}
    <label>한 페이지에 <select key={limit} name="limit" defaultValue={limit}>
      {noticePageSizes.map(size => <option key={size} value={size}>{size}개</option>)}
    </select></label>
    <button type="submit" data-variant="secondary">적용</button>
  </form>;
}

export function NoticePager({ path, page, hasMore, filters, limit, visible }: { path: string; page: number; hasMore: boolean; filters: Record<string, string>; limit: number; visible: number }) {
  const href = (next: number) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    if (limit !== defaultNoticePageSize) query.set("limit", String(limit));
    query.set("page", String(next));
    return `${path}?${query}`;
  };
  const first = (page - 1) * limit + 1;
  return <footer className={styles.feedFooter}><p>{visible ? `공지 ${first}–${first + visible - 1}번째 표시` : "이 페이지에 공지가 없습니다."}</p><nav className={styles.pager} aria-label="공지 페이지 이동">
    {page > 2 && <Link href={href(1)}>처음</Link>}
    {page > 1 ? <Link href={href(page - 1)} rel="prev">이전</Link> : <span aria-disabled="true">이전</span>}
    <strong aria-current="page">{page} 페이지</strong>
    {hasMore && page < 10000 ? <Link href={href(page + 1)} rel="next">다음</Link> : <span aria-disabled="true">다음</span>}
  </nav></footer>;
}
