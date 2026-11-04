import Link from "next/link";
import type { Notice, NoticeSource } from "../../notices/public";
import { sourcePath } from "../../notices/navigation";
import { ExternalLinkIcon, SearchIcon } from "../icons";
import styles from "./notices.module.css";

export function NoticeFeedHeader({ title, personal }: { title: string; personal: boolean }) {
  return <header className={styles.pageHeading}><h1>{title}</h1><p>{personal ? "구독한 출처의 공지를 한곳에서 확인하세요." : "학교와 관심 기관의 공지를 찾아보세요."}</p></header>;
}

export function NoticeSearch({ path, sources, source, category, q }: { path: string; sources: NoticeSource[]; source: string; category: string; q: string }) {
  const selected = sources.find(item => item.source_id === source);
  return <form key={JSON.stringify([path, source, category, q])} className={styles.searchForm} method="get" action={path} aria-label="공지 검색">
    <div className={styles.searchRow}><label htmlFor="notice-query">공지 제목 검색<input id="notice-query" name="q" type="search" enterKeyHint="search" maxLength={100} defaultValue={q} placeholder="장학금, 수강 신청 등" /></label><button type="submit"><SearchIcon />검색</button></div>
    <details className={styles.filters} open={!!(source || category)}><summary><span>출처·분류 필터</span>{source && <span className={styles.filterValue}>출처: {selected?.display_name ?? "선택한 출처"}</span>}{category && <span className={styles.filterValue}>분류: {category}</span>}</summary>
      <div className={styles.filterFields}><label htmlFor="notice-source">출처<select id="notice-source" name="source" defaultValue={source}><option value="">전체 출처</option>{source && !selected && <option value={source}>선택한 출처</option>}{sources.map(item => <option key={item.source_id} value={item.source_id}>{item.display_name}</option>)}</select></label>
        <label htmlFor="notice-category">분류<input id="notice-category" name="category" maxLength={80} defaultValue={category} placeholder="예: 장학, 학사" /></label><button type="submit" data-variant="secondary">필터 적용</button></div>
    </details>
    {(source || category || q) && <Link className={styles.reset} href={path}>검색 조건 지우기</Link>}
  </form>;
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Seoul" });

export function ReadableNoticeList({ notices }: { notices: Notice[] }) {
  if (!notices.length) return null;
  return <ul className={styles.noticeList} aria-label="공지 목록">{notices.map(notice => <li key={notice.notice_id} data-notice={notice.notice_id} data-fresh-kind="notice" data-fresh-id={notice.notice_id} data-fresh-at={notice.published_at ?? notice.first_seen_at}>
    <article className={styles.noticeRow}><h2>{notice.is_fixed && <span className={styles.fixed}>고정 공지</span>}{notice.url ? <a data-mark-link href={notice.url} target="_blank" rel="noopener noreferrer" aria-label={`${notice.title} 원문 새 탭에서 보기`}>{notice.title}</a> : notice.title}<span data-fresh-badge className="newPostBadge" role="img" aria-label="새 글" hidden>n</span></h2>
      <div className={styles.noticeMeta}><Link href={sourcePath(notice.source.source_id)}>{notice.source.display_name}</Link>{notice.category && <span>{notice.category}</span>}<span>{notice.published_at ? "게시일" : "최초 확인일"} <time dateTime={notice.display_at}>{dateFormat.format(new Date(notice.display_at))}</time></span>{!notice.published_at && <span>게시일 미제공</span>}{notice.has_attachment && <span>첨부 있음</span>}{!notice.url && <span>원문 링크 없음</span>}</div>
      {notice.url && <a data-mark-link className={styles.original} href={notice.url} target="_blank" rel="noopener noreferrer" aria-label={`${notice.title} 원문 새 탭에서 보기`}>원문<ExternalLinkIcon /></a>}
    </article>
  </li>)}</ul>;
}

export function NoticePager({ path, page, hasMore, filters, visible }: { path: string; page: number; hasMore: boolean; filters: Record<string, string>; visible: number }) {
  const href = (next: number) => { const query = new URLSearchParams(); for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value); query.set("page", String(next)); return `${path}?${query}`; };
  return <footer className={styles.feedFooter}><p>이 페이지에 공지 {visible}개</p><nav className={styles.pager} aria-label="페이지 이동">
    {page > 1 ? <Link href={href(page - 1)}>이전</Link> : <span aria-disabled="true">이전</span>}<strong>{page} 페이지</strong>{hasMore && page < 10000 ? <Link href={href(page + 1)}>다음</Link> : <span aria-disabled="true">다음</span>}
  </nav></footer>;
}
