import { withListPage } from "../../../list-page";
import { BackToList, ContextLink as Link } from "../../../../ui/navigation-context";
import { noticeDetail } from "../../../../notices/read";
import { noticePageContext } from "../../context";
import { Message, NoticeTime, messageCode, sourcePath } from "../../shared";
import { sourceStates } from "../../../../notices/public";
import styles from "../../notices.module.css";
import { routeIdentifier } from "../../../../notices/validation";
import { ExternalLinkIcon } from "../../../icons";
async function Detail({ params }: { params: Promise<{ id: string }>; searchParams?:Promise<unknown> }) {
  try {
    const { client } = await noticePageContext(), { id } = await params, notice = await noticeDetail(client, routeIdentifier(id));
    return <article className={styles.card} data-mark-open={notice.url ? undefined : true} data-fresh-kind="notice" data-fresh-id={notice.notice_id} data-fresh-at={notice.published_at ?? notice.first_seen_at}><div className={styles.meta}><Link href={sourcePath(notice.source.source_id)}>{notice.source.display_name}</Link><span>{notice.category}</span><span>출처 상태: {sourceStates[notice.source.state]}</span></div><h1>{notice.title}</h1><NoticeTime notice={notice} /><p>{notice.has_attachment && "원문 첨부 있음"} {notice.is_fixed && "고정 공지"}</p>
      <p className={styles.muted}>공지 본문과 첨부파일은 원문에서 확인할 수 있습니다.</p>{notice.url ? <p><a data-mark-link className={styles.detailAction} href={notice.url} target="_blank" rel="noopener noreferrer">원문 보기<ExternalLinkIcon /></a></p> : <p>원문 링크를 표시할 수 없습니다.</p>}<div className={styles.detailLinks}><BackToList fallback="/notices/all" label="공지 목록으로 돌아가기"/><Link href={sourcePath(notice.source.source_id)}>이 출처의 최근 공지·구독</Link><Link href="/notices">내 공지</Link></div></article>;
  } catch (error) { return <><h1>공지 상세</h1><Message code={messageCode(error)} /><Link href="/notices/all">전체 공지</Link></>; }
}

export const metadata = { title: "공지 상세 · AICHIVE" };

export default withListPage(Detail);
