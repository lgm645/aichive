import { AuthFrame, EmailField, PasswordField, type Search } from "../form";
import { EmailRequestForm } from "../email-request-form";

export default async function Signup({ searchParams }: { searchParams: Search }) {
  const { message, next } = await searchParams;
  return <AuthFrame title="회원가입" message={message} next={next}>
    <p>학교 이메일이 아니어도 가입할 수 있습니다. 이메일 확인과 학생 인증은 별개입니다.</p>
    <p>확인 이메일의 링크는 이메일을 요청한 브라우저에서 열어 주세요.</p>
    <EmailRequestForm next={next} operation="signup" label="확인 이메일 받기">
      <EmailField /><PasswordField creating />
    </EmailRequestForm>
    <details open={["signup_sent", "signup_resend_requested", "email_rate_limited"].includes(message ?? "") || undefined}>
      <summary>확인 이메일이 오지 않았나요?</summary>
      <p>받은 편지함과 스팸함을 확인해 주세요. 마지막 요청 후 1분 이상 지났다면 가입할 때 입력한 이메일로 다시 요청할 수 있습니다.</p>
      <EmailRequestForm next={next} operation="resend_signup" label="확인 이메일 다시 보내기"><EmailField /></EmailRequestForm>
    </details>
  </AuthFrame>;
}
