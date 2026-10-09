import Link from "next/link";
import { noticeDetail } from "../../../../notices/read";
import { noticePageContext } from "../../context";
import { Message, NoticeTime, messageCode, sourcePath } from "../../shared";
import { sourceStates } from "../../../../notices/public";
import styles from "../../notices.module.css";
import { routeIdentifier } from "../../../../notices/validation";
export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  try {
    const { client } = await noticePageContext(), { id } = await params, notice = await noticeDetail(client, routeIdentifier(id));
    return <article className={styles.card}><div className={styles.meta}><Link href={sourcePath(notice.source.source_id)}>{notice.source.display_name}</Link><span>{notice.category}</span><span>{sourceStates[notice.source.state]}</span></div><h1>{notice.title}</h1><NoticeTime notice={notice} /><p>{notice.has_attachment && "원문 첨부 있음"} {notice.is_fixed && "고정 공지"}</p>
      {notice.url ? <p><a href={notice.url} target="_blank" rel="noopener noreferrer">원문 보기 ↗</a></p> : <p>원문 링크를 표시할 수 없습니다.</p>}<Link href={sourcePath(notice.source.source_id)}>이 출처의 최근 공지·구독</Link> · <Link href="/notices">내 공지</Link></article>;
  } catch (error) { return <><h1>공지 상세</h1><Message code={messageCode(error)} /><Link href="/notices/all">전체 공지</Link></>; }
}
