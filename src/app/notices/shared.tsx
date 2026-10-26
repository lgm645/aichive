import Link from "next/link";
import { sourceStates, type Notice, type NoticeSource, type SubscriptionSource } from "../../notices/public";
import { sourcePath } from "../../notices/navigation";
export { messageCode, sourcePath } from "../../notices/navigation";
import { PendingForm } from "./pending-form";
import styles from "./notices.module.css";

export type Search = Promise<Record<string, string | string[] | undefined>>;
const messages: Record<string, string> = {
  subscribed: "구독했습니다. 내 공지에 반영되었습니다.", unsubscribed: "구독을 해제했습니다. 내 공지에 반영되었습니다.",
  request_created: "출처 요청을 접수했습니다.", request_cancelled: "요청자 취소를 기록했습니다. 지원 예정 결정은 유지됩니다.", saved: "변경 사항을 저장했습니다.",
  invalid_input: "입력 내용과 출처 상태를 확인해주세요.", not_found: "공지 또는 출처 요청을 찾을 수 없습니다.",
  unauthenticated: "로그인하면 원하는 출처를 구독하고 내 공지를 볼 수 있습니다.", withdrawn: "탈퇴한 계정으로는 구독과 개인 공지를 이용할 수 없습니다.",
  verification_required: "새 출처 요청은 인증을 마친 회원이 이용할 수 있습니다. 활동 제한 상태도 확인해주세요.",
  restricted: "현재 출처 요청 기능이 제한되어 있습니다.", forbidden: "이 작업을 수행할 권한이 없습니다.",
  rate_limited: "변경이 많습니다. 잠시 후 다시 시도해주세요.", duplicate_request: "이미 등록되었거나 검토 중인 출처입니다. 출처 목록과 요청 현황을 확인해주세요.",
  unavailable: "공지를 불러올 수 없습니다. 잠시 후 다시 시도해주세요.",
  stale_admin_form: "권한 또는 처리 상태가 변경되었습니다. 페이지를 새로 열어 확인한 뒤 다시 제출해 주세요.",
};
export function Message({ code }: { code: unknown }) {
  if (typeof code !== "string" || !Object.hasOwn(messages, code)) return null;
  return <p className={styles.message} role={["subscribed", "unsubscribed", "request_created", "request_cancelled", "saved"].includes(code) ? "status" : "alert"}>{messages[code]}</p>;
}
export function AccountPrompt({ state, next = "/notices" }: { state: "guest" | "withdrawn"; next?: string }) {
  return <aside className={styles.panel}><Message code={state === "guest" ? "unauthenticated" : "withdrawn"} />{state === "guest" && <><Link href={`/login?next=${encodeURIComponent(next)}`}>로그인하고 구독하기</Link> · <Link href="/signup">회원가입</Link></>} <Link href="/notices/all">전체 공지 보기</Link></aside>;
}
export function SubscriptionControl({ source, state }: { source: NoticeSource | SubscriptionSource; state: "active" | "guest" | "withdrawn" }) {
  if (state !== "active") return state === "guest" ? <Link href={`/login?next=${encodeURIComponent(sourcePath(source.source_id))}`}>로그인하고 구독하기</Link> : <Message code="withdrawn" />;
  const subscribed = "subscribed" in source && source.subscribed;
  if (!subscribed && source.state !== "active") return <p className={styles.muted}>현재 신규 구독을 받지 않습니다.</p>;
  return <PendingForm label={`${source.display_name} 구독 변경`} source={source.source_id}><input type="hidden" name="operation" value={subscribed ? "unsubscribe" : "subscribe"} /><input type="hidden" name="source_id" value={source.source_id} />
    <button type="submit">{subscribed ? "구독 해제" : "구독하기"}</button><span className={styles.muted}> {subscribed ? "구독 중" : "구독 안 함"}</span></PendingForm>;
}
const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });
export function NoticeTime({ notice }: { notice: Notice }) { return <span className={styles.muted}>{notice.published_at ? "게시" : "최초 관측"} <time dateTime={notice.display_at}>{dateFormat.format(new Date(notice.display_at))}</time>{!notice.published_at && " · 게시일 미제공"}</span>; }
export function NoticeList({ notices }: { notices: Notice[] }) {
  return <section aria-label="공지 목록">{notices.map(n => <article key={n.notice_id} className={styles.card} data-notice={n.notice_id}><div className={styles.meta}><Link href={sourcePath(n.source.source_id)}>{n.source.display_name}</Link><span>{n.category}</span><span>{sourceStates[n.source.state]}</span>{n.is_fixed && <span>고정</span>}{n.has_attachment && <span>첨부 있음</span>}</div>
    <h2><Link href={`/notices/detail/${encodeURIComponent(n.notice_id)}`}>{n.title}</Link></h2><NoticeTime notice={n} />{n.url && <p><a href={n.url} target="_blank" rel="noopener noreferrer">원문 보기 ↗</a></p>}</article>)}</section>;
}
export function urlWith(path: string, filters: Record<string, string | number>) { const params = new URLSearchParams(); for (const [key, value] of Object.entries(filters)) if (value !== "") params.set(key, String(value)); return `${path}?${params}`; }
export function Pagination({ path, page, has_more, filters = {} }: { path: string; page: number; has_more: boolean; filters?: Record<string, string> }) {
  return <nav className={styles.nav} aria-label="페이지 이동">{page > 1 && <Link href={urlWith(path, { ...filters, page: page - 1 })}>이전</Link>}<span>{page} 페이지</span>{has_more && page < 10000 && <Link href={urlWith(path, { ...filters, page: page + 1 })}>다음</Link>}</nav>;
}
