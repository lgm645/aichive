// Shared presentation rules; server handlers still own authorization and validation.
const successCodes = new Set(["question_created", "answer_created", "question_updated", "answer_updated", "question_deleted", "acceptance_updated", "acceptance_cancelled", "helpfulness_updated", "currentness_updated", "comment_created", "comment_deleted", "report_received", "reconsideration_received", "moderation_updated", "reconsideration_updated", "subscribed", "unsubscribed", "request_created", "request_cancelled", "saved", "profile_saved", "signup_sent", "signup_resend_requested", "recovery_sent", "password_updated", "withdrawn_done", "updated", "appealed", "reviewed", "submitted", "cancelled", "decided", "moderation_waiting", "approved", "rejected", "revoked"]);
export const formErrors: Record<string, string> = {
  invalid_input: "필수 항목과 입력 길이를 확인해 주세요. 작성한 내용은 유지됩니다.",
  invalid_evidence: "근거 이미지는 정상적으로 열리는 PNG 또는 JPEG, 5 MB 이하여야 합니다.",
  nickname_taken: "이미 사용 중인 닉네임입니다. 다른 이름을 입력해 주세요.",
  unauthenticated: "로그인 상태가 만료되었거나 확인되지 않았습니다. 작성한 내용을 복사한 뒤 다시 로그인해 주세요.",
  forbidden: "현재 계정으로는 이 작업을 할 수 없습니다. 계정 상태와 권한을 확인해 주세요.",
  conflict: "다른 변경이 먼저 저장되었습니다. 작성한 내용은 유지됩니다. 현재 결과를 확인한 뒤 다시 시도해 주세요.",
  stale_admin_form: "권한 또는 처리 상태가 변경되었습니다. 작성한 사유를 복사하고 현재 상태를 다시 확인해 주세요.",
  rate_limited: "잠시 후 다시 시도해 주세요. 작성한 내용은 유지됩니다.",
  email_rate_limited: "이메일 요청이 많습니다. 마지막 요청 후 1분 이상 기다린 뒤 다시 시도해 주세요.",
  email_delivery_unavailable: "현재 확인 이메일을 보낼 수 없습니다. 잠시 후 다시 시도해 주세요. 문제가 계속되면 운영자에게 알려 주세요.",
  invalid_recovery: "재설정 링크가 만료되었거나 사용되었습니다. 새 재설정 이메일을 요청해 주세요.",
  question_locked: "첫 답변이 등록되어 질문을 수정하거나 삭제할 수 없습니다. 작성한 내용은 유지됩니다.",
  has_answers: "첫 답변이 등록되어 이 질문을 삭제할 수 없습니다.",
  timetable_unavailable: "첨부 시간표를 다시 확인해 주세요. 질문 내용은 유지됩니다.",
  unavailable: "처리 결과를 확인하지 못했습니다. 작성한 내용은 유지됩니다. 중복 제출 전에 현재 결과를 확인해 주세요.",
};
export function actionResult(url: string, origin: string) {
  const destination = new URL(url, origin);
  if (destination.origin !== origin) return { ok: false, code: "unavailable", path: "" };
  const code = destination.searchParams.get("message");
  return { ok: code === null || successCodes.has(code), code: code ?? "", path: destination.pathname + destination.search + destination.hash };
}

