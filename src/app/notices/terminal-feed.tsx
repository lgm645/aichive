import Link from "next/link";
import type { Notice } from "../../notices/public";
import { sourcePath } from "../../notices/navigation";
import { urlWith } from "./shared";

const compactSources: Record<string, string> = {
  cse: "경대컴학공지",
  seeai: "경대AI공지",
  "knu-haksa": "경대학사공지",
  "knu-main": "경대공지",
  see: "경대전자공지",
  kosaf: "장학재단공지",
  aic: "AICOSS공지",
  knussw: "경대장학공지",
  startup: "경대창업공지",
  volunteer: "경대봉사공지",
  library: "경대도서관공지",
};
function colorIndex(value: string, count: number): number {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % count;
}
const kstDate = new Intl.DateTimeFormat("ko-KR", { year: "2-digit", month: "2-digit", day: "2-digit", timeZone: "Asia/Seoul" });
function dateParts(value: string) {
  const parts = Object.fromEntries(kstDate.formatToParts(new Date(value)).map(part => [part.type, part.value]));
  return { year: parts.year, date: `${parts.month}/${parts.day}` };
}

export function TerminalHeader({ title, visible, sourceCount, categories, page, pageSize }: {
  title: string; visible: number; sourceCount: number; categories: number; page: number; pageSize: number;
}) {
  const from = visible ? (page - 1) * pageSize + 1 : 0;
  const to = visible ? from + visible - 1 : 0;
  return <>
    <header className="dt-topbar">
      <div className="dt-brand"><span className="dt-led" aria-hidden="true" /><h1 className="dt-brand-name" aria-label={`${title} · AICHIVE 공지 터미널`}>AICHIVE·TERM</h1><span className="dt-brand-sub">{title} · 경북대 공지 터미널</span></div>
      <div className="dt-clock"><span className="dt-clock-mkt">KST</span><span className="dt-clock-live">FEED</span></div>
    </header>
    <div className="dt-statusbar" aria-label="공지 목록 현황">
      <div className="dt-stats">
        <span className="dt-stat"><span className="dt-k">현재 페이지 공지</span><strong className="dt-v">{visible}</strong></span>
        <span className="dt-stat"><span className="dt-k">지원 출처</span><strong className="dt-v">{sourceCount}</strong></span>
        <span className="dt-stat"><span className="dt-k">현재 페이지 분류</span><strong className="dt-v">{categories}</strong></span>
        <span className="dt-stat"><span className="dt-k">PAGE</span><strong className="dt-v">{page}</strong></span>
        <span className="dt-stat dt-stat-range"><span className="dt-k">ROWS</span><strong className="dt-v">{from}–{to}</strong></span>
      </div>
    </div>
  </>;
}

export function TerminalNoticeTable({ notices }: { notices: Notice[] }) {
  if (!notices.length) return null;
  return <section className="dt-scroll" aria-label="공지 목록">
    <table className="dt-table">
      <thead><tr className="dt-headrow"><th className="dt-c-date" scope="col">날짜</th><th className="dt-c-src" scope="col">출처</th><th className="dt-c-cat" scope="col">분류</th><th className="dt-c-title" scope="col">제목</th><th className="dt-c-att" scope="col">첨부</th></tr></thead>
      <tbody>{notices.map(notice => {
        const sourceColor = colorIndex(notice.source.source_id, 8), categoryColor = colorIndex(notice.category, 6);
        const date = dateParts(notice.display_at);
        return <tr key={notice.notice_id} className={`dt-row${notice.is_fixed ? " dt-row-fixed" : ""}`} data-notice={notice.notice_id}>
          <td className="dt-c-date"><time className="dt-date" dateTime={notice.display_at} title={notice.published_at ? "게시일" : "최초 관측일"}><span className="dt-date-yy">{date.year}/</span>{date.date}</time></td>
          <td className="dt-c-src"><Link href={sourcePath(notice.source.source_id)} className={`dt-src dt-src-${sourceColor}`} title={notice.source.display_name}><span className="dt-src-dot" aria-hidden="true" /><span className="dt-src-tick">{compactSources[notice.source.source_id] ?? notice.source.display_name}</span></Link></td>
          <td className="dt-c-cat"><span className={`dt-cat dt-cat-${categoryColor}`}>{notice.category || "기타"}</span></td>
          <td className="dt-c-title"><div className="dt-title-cell">{notice.is_fixed && <span className="dt-fixed">고정</span>}<span className="dt-title-wrap"><Link href={`/notices/detail/${encodeURIComponent(notice.notice_id)}`} className="dt-title">{notice.title}</Link>{notice.url && <a href={notice.url} target="_blank" rel="noopener noreferrer" className="dt-original" aria-label={`${notice.title} 원문 새 탭에서 보기`} title="원문 보기">↗</a>}</span></div></td>
          <td className="dt-c-att"><span className={notice.has_attachment ? "dt-clip" : "dt-clip-off"} aria-label={notice.has_attachment ? "첨부 있음" : "첨부 없음"}>{notice.has_attachment ? "▣" : "·"}</span></td>
        </tr>;
      })}</tbody>
    </table>
  </section>;
}

export function TerminalPagination({ path, page, hasMore, filters, visible }: {
  path: string; page: number; hasMore: boolean; filters: Record<string, string>; visible: number;
}) {
  return <footer className="dt-footbar">
    <nav className="dt-pager" aria-label="페이지 이동">
      {page > 1 ? <Link className="dt-pg" href={urlWith(path, { ...filters, page: page - 1 })}>◂ 이전</Link> : <span className="dt-pg dt-pg-off" aria-disabled="true">◂ 이전</span>}
      <span className="dt-pageno">PAGE {page}</span>
      {hasMore && page < 10000 ? <Link className="dt-pg" href={urlWith(path, { ...filters, page: page + 1 })}>다음 ▸</Link> : <span className="dt-pg dt-pg-off" aria-disabled="true">다음 ▸</span>}
    </nav>
    <span className="dt-foot-stat">AICHIVE / {visible} ROWS SHOWN</span>
  </footer>;
}
