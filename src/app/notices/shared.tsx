import Link from "next/link";
import { returnPath } from "../../auth/validation";
import { sourceStates, type Notice, type NoticeSource, type SubscriptionSource } from "../../notices/public";
import { sourcePath } from "../../notices/navigation";
export { messageCode, sourcePath } from "../../notices/navigation";
import { SubscriptionForm } from "./subscription-form";
import { Message } from "./message";
export { Message } from "./message";
import styles from "./notices.module.css";
import { ReadableNoticeList } from "./notice-feed";

export type Search = Promise<Record<string, string | string[] | undefined>>;
export function AccountPrompt({ state, next = "/notices", compact = false, actionLabel = "로그인하고 구독하기" }: { state: "guest" | "withdrawn"; next?: string; compact?: boolean; actionLabel?: string }) {
  const destination = encodeURIComponent(returnPath(next));
  return <aside className={styles.accountPrompt}>{compact && state === "guest" ? <p>관심 출처를 구독하면 내 공지에서 모아 볼 수 있습니다.</p> : <Message code={state === "guest" ? "unauthenticated" : "withdrawn"} />}{state === "guest" && <><Link href={`/login?next=${destination}`}>{actionLabel}</Link><Link href={`/signup?next=${destination}`}>회원가입</Link></>}{!compact && <Link href="/notices/all">전체 공지 보기</Link>}</aside>;
}
export function SubscriptionControl({ source, state }: { source: NoticeSource | SubscriptionSource; state: "active" | "guest" | "withdrawn" }) {
  if (state !== "active") return state === "guest" ? <Link href={`/login?next=${encodeURIComponent(sourcePath(source.source_id))}`}>로그인하고 구독하기</Link> : <Message code="withdrawn" />;
  const subscribed = "subscribed" in source && source.subscribed;
  if (!subscribed && source.state !== "active") return <p className={styles.muted}>현재 신규 구독을 받지 않습니다.</p>;
  return <SubscriptionForm sourceId={source.source_id} sourceName={source.display_name} initiallySubscribed={Boolean(subscribed)} canSubscribe={source.state === "active"} />;
}
const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });
export function NoticeTime({ notice }: { notice: Notice }) { return <span className={styles.muted}>{notice.published_at ? "게시" : "최초 관측"} <time dateTime={notice.display_at}>{dateFormat.format(new Date(notice.display_at))}</time>{!notice.published_at && " · 게시일 미제공"}</span>; }
export function NoticeList({ notices }: { notices: Notice[] }) { return <ReadableNoticeList notices={notices} />; }
export function urlWith(path: string, filters: Record<string, string | number>) { const params = new URLSearchParams(); for (const [key, value] of Object.entries(filters)) if (value !== "") params.set(key, String(value)); return `${path}?${params}`; }
export function Pagination({ path, page, has_more, filters = {} }: { path: string; page: number; has_more: boolean; filters?: Record<string, string> }) {
  return <nav className={styles.nav} aria-label="페이지 이동">{page > 1 && <Link href={urlWith(path, { ...filters, page: page - 1 })}>이전</Link>}<span>{page} 페이지</span>{has_more && page < 10000 && <Link href={urlWith(path, { ...filters, page: page + 1 })}>다음</Link>}</nav>;
}
