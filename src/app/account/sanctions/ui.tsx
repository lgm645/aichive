import { FieldError } from "../../../ui/form-feedback";
import Link from "next/link";
import { ContextLink } from "../../../ui/navigation-context";
import { AuthError } from "../../../auth/public";
import { SanctionError, sanctionLabels, appealLabels, type SanctionAction } from "../../../auth/sanctions";
import styles from "./ui.module.css";

const messages: Record<string, string> = { updated: "조치를 기록했습니다.", appealed: "이의제기를 접수했습니다.", reviewed: "재검토 결과를 기록했습니다. 제한 해제는 별도의 수동 조치입니다.", invalid_input: "입력을 확인해 주세요.", unauthenticated: "로그인이 필요합니다. 로그인한 뒤 다시 열어 주세요.", withdrawn: "탈퇴한 계정으로는 이용할 수 없습니다.", forbidden: "이 작업을 수행할 권한이 없습니다.", conflict: "상태나 권한이 변경되었습니다. 화면을 새로 열고 현재 상태를 확인해 주세요.", unavailable: "화면을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.", limited: "잠시 뒤 다시 시도해 주세요." };
export function sanctionFailure(error: unknown) { return error instanceof SanctionError ? error.code : error instanceof AuthError && ["unauthenticated", "withdrawn", "forbidden"].includes(error.code) ? error.code : "unavailable"; }
export function SanctionFrame({ title, message, children }: { title: string; message?: string; children: React.ReactNode }) {
  return <main id="main-content" className={styles.frame}><h1>{title}</h1>{message && Object.hasOwn(messages, message) && <p role={["updated", "appealed", "reviewed"].includes(message) ? "status" : "alert"}>{messages[message]}</p>}{children}<nav aria-label="계정 제재 메뉴"><Link href="/account/profile">내 프로필</Link><Link href="/account/sanctions">내 경고·제한</Link><Link href="/qna">Q&A</Link></nav></main>;
}
export function Hidden({ name, value }: { name: string; value: string }) { return <input type="hidden" name={name} value={value} />; }
export function SafeReasons() { return <><label>회원에게 보이는 사유<textarea name="safe_reason" required maxLength={500} rows={3} /><FieldError name="safe_reason"/></label><small>신고자, 타인의 개인정보나 비공개 자료를 포함하지 마세요.</small><label>관리자 내부 근거<textarea name="internal_reason" required maxLength={2000} rows={4} /><FieldError name="internal_reason"/></label></>; }
export function ActionSummary({ action }: { action: SanctionAction }) {
  return <><h3>{sanctionLabels[action.operation]}{action.reversed ? " · 철회/해제됨" : ""}</h3>
    {action.occurred_at ? <p><time dateTime={action.occurred_at}>{new Date(action.occurred_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })} (KST)</time></p> : <p>기존 제한을 확인한 기록입니다. 원래 조치 시각과 담당자·사유는 기록되어 있지 않습니다.</p>}
    <p>{action.safe_reason ?? "기존 제한의 사유가 기록되어 있지 않습니다. 이의제기로 확인을 요청할 수 있습니다."}</p>
    {action.appeal && <p>이의제기: {appealLabels[action.appeal.status]}{action.appeal.safe_reason && <> · {action.appeal.safe_reason}</>}</p>}</>;
}
export function Pagination({ path, page, more }: { path: string; page: number; more: boolean }) {
  const separator = path.includes("?") ? "&" : "?";
  return <nav aria-label="이력 페이지">{page > 1 && <ContextLink href={`${path}${separator}page=${page - 1}`}>이전</ContextLink>}<span>{page} 페이지</span>{more && page < 10000 && <ContextLink href={`${path}${separator}page=${page + 1}`}>다음</ContextLink>}</nav>;
}
