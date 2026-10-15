import Link from "next/link";
import { AuthError } from "../../../auth/public";
import { QnaError } from "../../../qna/public";
import type { CaseStatus, ReceiptStatus, ReconsiderationStatus, ReportTarget } from "../../../qna/moderation";
import styles from "../qna.module.css";

const messages: Record<string, string> = {
  report_received: "신고 또는 보충 내용이 접수되었습니다. 접수 내역에서 처리 상태를 확인할 수 있습니다.",
  reconsideration_received: "재검토 요청이 접수되었습니다. 본인 조치 내역에서 진행 상태를 확인할 수 있습니다.",
  moderation_updated: "검토 상태가 변경되었습니다.",
  moderation_waiting: "숨김 처리 중이며 아직 완료되지 않았습니다. 이전 이미지 경로 폐쇄와 전환 검증, 진행 중인 이미지 응답 종료를 확인한 뒤 완료할 수 있습니다.",
  reconsideration_updated: "재검토 요청의 처리 상태가 변경되었습니다.",
  unauthenticated: "로그인하고 이메일 소유 확인을 완료한 활성 계정으로 이용해 주세요.",
  withdrawn: "탈퇴한 계정으로는 이용할 수 없습니다.",
  restricted: "운영상 제한된 계정은 신규 신고와 보충 내용을 제출할 수 없습니다. 본인 조치에 대한 재검토는 조치 내역에서 요청할 수 있습니다.",
  forbidden: "이 작업을 수행할 권한이 없습니다.",
  invalid_input: "입력을 확인해 주세요. 허용된 대상과 항목만 제출할 수 있습니다.",
  not_found: "확인할 수 있는 대상이 없습니다.", hidden: "공개 접근이 제한된 내용입니다.",
  rate_limited: "신고와 보충 제출은 합산하여 10분에 5건, 24시간에 20건까지 가능합니다. 잠시 후 다시 시도해 주세요.",
  conflict: "권한 또는 처리 상태가 변경되었습니다. 페이지를 새로 열어 확인한 뒤 다시 제출해 주세요.",
  unavailable: "지금은 처리할 수 없습니다. 잠시 후 다시 시도해 주세요.",
};
export function failureCode(error: unknown): string {
  return error instanceof AuthError || error instanceof QnaError ? (Object.hasOwn(messages, error.code) ? error.code : "unavailable") : "unavailable";
}
export function Feedback({ code }: { code?: unknown }) {
  const value = typeof code === "string" && Object.hasOwn(messages, code) ? messages[code] : undefined;
  return value ? <p className={styles.message} role={code === "report_received" || code === "reconsideration_received" || code === "moderation_updated" || code === "reconsideration_updated" ? "status" : "alert"}>{value}</p> : null;
}
export function Failure({ error }: { error: unknown }) {
  const code = failureCode(error);
  return <><Feedback code={code} />{code === "unauthenticated" && <Link href="/login?next=/qna">로그인</Link>}<p><Link href="/qna">공개 Q&A로 돌아가기</Link></p></>;
}
export const targetLabels: Record<ReportTarget, string> = { question: "질문", answer: "답변", user: "사용자" };
const statusLabels: Record<CaseStatus | ReceiptStatus | ReconsiderationStatus, string> = {
  received: "접수됨", reviewing: "검토 중", completed: "처리 완료", pending: "접수됨", escalated: "별도 검토로 이관됨", dismissed: "종결됨", action_taken: "조치됨", closed: "재검토 완료",
};
export function Status({ value }: { value: string }) { return <span className={styles.badge}>{Object.hasOwn(statusLabels, value) ? statusLabels[value as keyof typeof statusLabels] : "상태 변경됨"}</span>; }
export function Time({ value }: { value: string }) { return <time dateTime={value}>{new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" }).format(new Date(value))}</time>; }
