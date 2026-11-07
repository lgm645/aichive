import Link from "next/link";

const known = new Set(["unauthenticated","withdrawn","forbidden","restricted","not_found","invalid_input","conflict","stale_admin_form","unavailable"]);
export function readFailureCode(error: unknown) {
  // Existing feature errors expose only these public codes; provider diagnostics are never rendered.
  if (error instanceof Error && "code" in error && typeof error.code==="string" && known.has(error.code)) return error.code;
  return "unavailable";
}
const messages: Record<string,string>={
  unauthenticated:"로그인이 필요합니다. 로그인한 뒤 이 작업을 다시 열어 주세요.", withdrawn:"탈퇴한 계정으로는 이 화면을 이용할 수 없습니다.",
  forbidden:"이 작업에 필요한 운영 권한이 없습니다. 담당 관리자에게 권한을 확인해 주세요.", restricted:"현재 계정의 활동이 제한되어 이 작업을 할 수 없습니다.",
  not_found:"대상이 삭제됐거나 더 이상 이 목록에서 확인할 수 없습니다. 목록에서 현재 대상을 다시 선택해 주세요.",
  invalid_input:"주소나 조회 조건을 확인할 수 없습니다. 목록에서 대상을 다시 선택해 주세요.",
  conflict:"처리 상태가 변경되었습니다. 현재 상태를 다시 불러온 뒤 확인해 주세요.",
  stale_admin_form:"운영 권한 또는 대상 상태가 변경되었습니다. 현재 화면을 다시 불러와 확인해 주세요.",
  unavailable:"지금은 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
};
export function ReadFailure({ error, code, listHref, retryHref, loginNext="/account/profile" }: { error?:unknown; code?:string; listHref:string; retryHref?:string; loginNext?:string }) {
  const value=code&&known.has(code)?code:readFailureCode(error);
  return <section className="readFailure" aria-label="화면 복구 안내"><p role="alert">{messages[value]}</p><p>
    {value==="unauthenticated"&&<><Link href={"/login?next="+encodeURIComponent(loginNext)}>로그인</Link>{" · "}</>}
    {retryHref&&["unavailable","conflict","stale_admin_form"].includes(value)&&<><Link href={retryHref}>현재 상태 다시 불러오기</Link>{" · "}</>}
    <Link href={listHref}>목록으로 돌아가기</Link>
  </p></section>;
}
