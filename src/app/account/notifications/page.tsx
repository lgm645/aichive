import Link from "next/link";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { AuthError } from "../../../auth/public";
import { pageNumber, publicId } from "../../../qna/validation";
import { qnaRPC } from "../../../qna/read";
import { Pagination } from "../../qna/shared";
import { PushSettings } from "./push-settings";
import { OpenEvent } from "./open-event";
import styles from "../../qna/qna.module.css";

const path = "/account/notifications";
const date = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });
type Event = { id: string; kind: "answer" | "comment"; created_at: string; read: boolean };

export const metadata = { title: "알림함 · AICHIVE", robots: { index: false, follow: false } };

export default async function Notifications({ searchParams }: { searchParams: Promise<Record<string, unknown>> }) {
  const heading = <h1>알림함</h1>;
  const query = await searchParams;
  let event: string | undefined;
  try { if (query.event !== undefined) event = publicId(query.event); } catch { /* Ignore a malformed event link. */ }
  try {
    const client = await pageAuth();
    await requireAccount(client);
    const page = pageNumber(query.page);
    const [events, settings] = await Promise.all([
      qnaRPC(client, "list_my_activity", { p_page: page }) as Promise<{ items: Event[]; has_more: boolean }>,
      qnaRPC(client, "get_my_push_settings") as Promise<{ answer: boolean; comment: boolean }>,
    ]);
    return <main id="main-content" className={styles.shell}>{heading}
      {event && <OpenEvent key={event} id={event} />}
      {query.message === "unavailable" && <p role="alert">이 알림의 글을 열 수 없습니다.</p>}
      <details className={styles.utilities}><summary id="push-settings">휴대폰 푸시 설정</summary><PushSettings initial={settings} publicKey={process.env.AICHIVE_VAPID_PUBLIC_KEY} /></details>
      <section aria-label="받은 알림"><h2>받은 알림</h2>
        {!events.items.length && <p className={styles.empty}>{page === 1 ? "아직 받은 알림이 없습니다." : "이 페이지에는 알림이 없습니다."}</p>}
        {events.items.map(item => <form className={styles.activityEvent} key={item.id} method="post" action="/account/notifications/open">
          <input type="hidden" name="event" value={item.id} />
          <button type="submit" data-variant="secondary">{item.kind === "answer" ? "내 질문에 새 답변이 달렸어요" : "내 답변에 새 댓글이 달렸어요"}</button>
          <span className={styles.meta}>{!item.read && <strong>읽지 않음</strong>}<time dateTime={item.created_at}>{date.format(new Date(item.created_at))}</time></span>
        </form>)}
        {(page > 1 || events.has_more) && <Pagination path={path} page={page} has_more={events.has_more} />}
      </section>
    </main>;
  } catch (error) {
    return <main id="main-content" className={styles.shell}>{heading}{error instanceof AuthError && error.code === "unauthenticated" ?
      <><p>로그인하면 알림을 확인할 수 있어요.</p><Link href={`/login?next=${encodeURIComponent(event ? `${path}?event=${event}` : path)}`}>로그인</Link></> :
      <><p role="alert">알림을 불러오지 못했습니다.</p><Link href={path}>다시 열기</Link></>}</main>;
  }
}
