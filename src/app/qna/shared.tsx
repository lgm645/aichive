import { ContextLink as Link } from "../../ui/navigation-context";
import type { CommunityAccess } from "../../auth/community";
import type { PublicIdentity } from "../../auth/public";
import { attributionLabel } from "../../qna/public";
import styles from "./qna.module.css";

export const messages: Record<string, string> = {
  question_created: "질문이 등록되었습니다.", answer_created: "답변이 등록되었습니다.",
  question_updated: "질문이 저장되었습니다.", answer_updated: "답변이 저장되었습니다.", question_deleted: "답변이 없는 질문을 삭제했습니다.",
  acceptance_updated: "질문자 채택이 저장되었습니다.", acceptance_cancelled: "질문자 채택을 취소했습니다.",
  helpfulness_updated: "도움 평가가 저장되었습니다.",
  currentness_updated: "정보 현재성·정확성 평가가 저장되었습니다.",
  conflict: "다른 변경이 먼저 저장되었습니다. 현재 내용과 평가·질문자 채택을 다시 확인한 뒤 시도해주세요.",
  topic_confirmation_required: "첫 답변이 등록된 질문은 수정하거나 삭제할 수 없습니다.",
  question_locked: "첫 답변이 등록된 질문은 수정하거나 삭제할 수 없습니다. 추가 맥락은 새 질문으로 작성해주세요.",
  has_answers: "첫 답변이 등록된 질문은 수정하거나 삭제할 수 없습니다.",
  invalid_input: "입력 내용을 확인해주세요. 필수 항목, 글자 수와 자료 형식을 확인할 수 있습니다.",
  invalid_evidence: "정상적으로 열리는 유효한 PNG 또는 JPEG 이미지를 첨부해주세요.",
  unauthenticated: "로그인이 필요합니다.", verification_required: "질문·답변 작성, 질문자 채택, 도움 평가와 정보 평가에는 회원 인증이 필요합니다.",
  restricted: "현재 Q&A 작성, 질문자 채택, 도움 평가와 정보 평가 기능이 제한되어 있습니다.", withdrawn: "탈퇴한 계정으로는 작성하거나 채택·평가할 수 없습니다.",
  profile_required: "닉네임을 먼저 설정해주세요.", rate_limited: "짧은 시간에 여러 번 등록했습니다. 잠시 후 다시 시도해주세요.",
  forbidden: "현재 계정 상태로는 이 내용을 등록할 수 없습니다. 회원 인증과 활동 제한 상태를 확인해주세요.",
  unavailable: "Q&A를 불러올 수 없습니다. 잠시 후 다시 시도해주세요.", not_found: "질문을 찾을 수 없습니다.",
  timetable_unavailable: "첨부 시간표가 만료됐거나 불러올 수 없습니다. 첨부를 취소하고 다시 불러와주세요. 작성한 질문은 그대로 남아 있습니다.",
  hidden: "관리자 조치로 이 콘텐츠를 공개하지 않습니다.",
};
export function Tombstone() {
  return <aside className={styles.panel} aria-label="숨긴 콘텐츠"><h1>공개가 제한된 콘텐츠</h1><p>{messages.hidden}</p>
    <Link href="/qna">질문 목록</Link><p><Link href="/qna/my-actions">내 조치 확인 및 재검토 요청</Link></p></aside>;
}
export function Message({ code }: { code: unknown }) {
  if (typeof code !== "string" || !Object.hasOwn(messages, code)) return null;
  const success = /_(created|updated|deleted|cancelled)$/.test(code);
  return <p className={styles.message} data-tone={success ? "success" : "error"} role={success ? "status" : "alert"}>{messages[code]}</p>;
}
export function Eligibility({ access, next = "/qna" }: { access: CommunityAccess | "unavailable"; next?: string }) {
  if (access === "eligible") return null;
  return <aside className={styles.panel} aria-label="작성 안내">
    {access === "guest" ? <><p>공개 질문·답변과 평가 결과는 누구나 읽을 수 있습니다. 작성·평가는 회원 인증을 마친 계정으로 이용해주세요.</p><Link href={`/login?next=${encodeURIComponent(next)}`}>로그인</Link></>
      : access === "unverified" ? <><p>읽기는 계속 가능합니다. 질문·답변 작성과 도움 평가·정보 평가에는 회원 인증이 필요합니다.</p><Link href={"/account/verification?next=" + encodeURIComponent(next)}>회원 인증하기</Link></>
      : access === "revoked" ? <><p>회원 인증이 취소되어 현재 작성할 수 없습니다. 기존 질문과 답변은 계속 읽을 수 있습니다.</p><Link href="/account/verification">인증 상태 확인</Link></>
      : access === "restricted" ? <p>{messages.restricted} 공개 질문과 답변은 계속 읽을 수 있습니다.</p>
      : access === "profile_required" ? <><p>{messages.profile_required}</p><Link href={"/account/profile?next=" + encodeURIComponent(next)}>닉네임 설정</Link></>
      : <p>{access === "withdrawn" ? messages.withdrawn : "계정 상태를 확인할 수 없어 작성 기능을 잠시 사용할 수 없습니다."}</p>}
  </aside>;
}
const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" });
export function AuthorTime({ author, created_at, is_mine, edited_at }: { author: PublicIdentity; created_at: string; is_mine: boolean; edited_at?: string | null }) {
  return <div className={styles.meta}><span>{attributionLabel(author)}</span><time dateTime={created_at}>{dateFormat.format(new Date(created_at))}</time>{is_mine && <span className={styles.mine}>내가 작성함</span>}
    {edited_at && <span>수정됨 · <time dateTime={edited_at}>{dateFormat.format(new Date(edited_at))}</time></span>}</div>;
}
export function RevisionHeading({ revision_number, revision_at, is_current }: { revision_number: number; revision_at: string; is_current: boolean }) {
  return <div className={styles.meta}><strong>버전 {revision_number}{is_current ? " · 현재 버전" : ""}</strong><span>{revision_number === 1 ? "최초 게시" : "수정"} · <time dateTime={revision_at}>{dateFormat.format(new Date(revision_at))}</time></span></div>;
}
export function urlWith(path: string, values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams(); for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== "") params.set(key, String(value));
  return `${path}${params.size ? `?${params}` : ""}`;
}
export function Pagination({ path, page, has_more, field = "page", filters = {} }: { path: string; page: number; has_more: boolean; field?: string; filters?: Record<string, string | undefined> }) {
  return <nav className={styles.pagination} aria-label="페이지 이동">{page > 1 && <Link href={urlWith(path, { ...filters, [field]: page - 1 })}>이전</Link>}<span>{page} 페이지</span>{has_more && page < 10000 && <Link href={urlWith(path, { ...filters, [field]: page + 1 })}>다음</Link>}</nav>;
}
