import { AuthFrame, EmailField, type Search } from "../form";
import { EmailRequestForm } from "../email-request-form";
export default async function ForgotPassword({ searchParams }: { searchParams: Search }) {
  const { message, next } = await searchParams;
  const form = <EmailRequestForm next={next} operation="recovery" label="재설정 이메일 받기"><EmailField /></EmailRequestForm>;
  return <AuthFrame title="비밀번호 재설정" message={message} next={next} mode="recovery"><p>가입할 때 사용한 이메일로 재설정 링크를 받으세요. 다른 이메일로는 계정을 복구할 수 없습니다.</p><p>링크는 재설정을 요청한 브라우저에서 열어 주세요.</p>{message === "recovery_sent" ? <section aria-label="재설정 이메일 확인 대기"><h2>받은 편지함을 확인해 주세요</h2><p>해당 이메일로 가입한 계정이 있으면 재설정 링크가 발송됩니다. 스팸함도 확인하고, 이 브라우저에서 링크를 열어 새 비밀번호를 설정하세요.</p><details><summary>이메일 주소 확인·다시 요청하기</summary><p>반복 요청 전에 1분 이상 기다려 주세요.</p>{form}</details></section> : form}</AuthFrame>;
}

export const metadata = { title: "비밀번호 재설정 · AICHIVE" };
