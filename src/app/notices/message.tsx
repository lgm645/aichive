import styles from "./notices.module.css";
const messages: Record<string, string> = {
  subscribed: "구독했습니다. 내 공지에 반영되었습니다.", unsubscribed: "구독을 해제했습니다. 내 공지에 반영되었습니다.",
  request_created: "출처 요청을 접수했습니다.", request_cancelled: "요청자 취소를 기록했습니다. 지원 예정 결정은 유지됩니다.", saved: "변경 사항을 저장했습니다.",
  invalid_input: "입력 내용과 출처 상태를 확인해주세요.", not_found: "공지 또는 출처 요청을 찾을 수 없습니다.",
  unauthenticated: "로그인하면 원하는 출처를 구독하고 내 공지를 볼 수 있습니다.", withdrawn: "탈퇴한 계정으로는 구독과 개인 공지를 이용할 수 없습니다.",
  verification_required: "새 출처 요청은 인증을 마친 회원이 이용할 수 있습니다. 활동 제한 상태도 확인해주세요.",
  restricted: "현재 출처 요청 기능이 제한되어 있습니다.", forbidden: "이 작업을 수행할 권한이 없습니다.",
  rate_limited: "변경이 많습니다. 잠시 후 다시 시도해주세요.", duplicate_request: "이미 등록되었거나 검토 중인 출처입니다. 출처 목록과 요청 현황을 확인해주세요.",
  subscription_failed: "구독 변경 결과를 확인할 수 없습니다. 다시 시도해주세요.",
  unavailable: "공지를 불러올 수 없습니다. 잠시 후 다시 시도해주세요.",
  stale_admin_form: "권한 또는 처리 상태가 변경되었습니다. 페이지를 새로 열어 확인한 뒤 다시 제출해 주세요.",
};
export function Message({ code }: { code: unknown }) {
  if (typeof code !== "string" || !Object.hasOwn(messages, code)) return null;
  const success = ["subscribed", "unsubscribed", "request_created", "request_cancelled", "saved"].includes(code), info = code === "unauthenticated";
  return <p className={styles.message} data-tone={success ? "success" : info ? "info" : "error"} role={success || info ? "status" : "alert"}>{messages[code]}</p>;
}
