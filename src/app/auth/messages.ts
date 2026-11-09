import { AuthError } from "../../auth/public";
import { formErrors } from "../../ui/action-result";

export const messages: Record<string, string> = {
  unavailable: "현재 계정 기능을 이용할 수 없습니다. 잠시 후 다시 시도해 주세요.",
  unauthenticated: "이메일 확인을 완료한 계정으로 로그인해 주세요. 이메일과 비밀번호도 확인해 주세요.",
  withdrawn: "탈퇴한 계정은 이용할 수 없습니다.",
  invalid_input: "입력 내용을 확인해 주세요.",
  nickname_taken: "이미 사용 중이거나 보존 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.",
  invalid_recovery: "이 링크를 사용할 수 없습니다. 비밀번호 재설정 이메일을 다시 요청해 주세요.",
  forbidden: "요청을 처리할 수 없습니다. 페이지를 새로 열어 다시 시도해 주세요.",
  stale_admin_form: "권한 또는 처리 상태가 변경되었습니다. 페이지를 새로 열어 확인한 뒤 다시 제출해 주세요.",
  signup_sent: "가입 가능한 주소라면 확인 이메일이 발송됩니다. 받은 편지함과 스팸함을 확인해 주세요.",
  signup_resend_requested: "재요청을 접수했습니다. 이메일 확인이 남아 있고 발송할 수 있는 주소라면 메일이 도착합니다. 최근에 요청했다면 1분 이상 기다려 주세요.",
  email_rate_limited: "이메일 요청이 잠시 제한되었습니다. 받은 편지함과 스팸함을 확인하고, 메일이 없다면 1분 이상 지난 뒤 다시 요청해 주세요.",
  email_delivery_unavailable: formErrors.email_delivery_unavailable,
  recovery_sent: "등록된 주소라면 재설정 이메일을 보냈습니다. 받은 편지함을 확인해 주세요.",
  password_updated: "비밀번호를 변경했습니다. 새 비밀번호로 로그인해 주세요.",
  profile_saved: "닉네임을 저장했습니다.",
  withdrawn_done: "탈퇴 처리되었습니다. 계정 이용이 중단되었습니다.",
};
export function errorMessageCode(error: unknown): string {
  return error instanceof AuthError ? error.code : "unavailable";
}
