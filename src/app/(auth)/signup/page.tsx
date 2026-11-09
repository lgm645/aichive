import { AuthFrame, EmailField, PasswordField, type Search } from "../form";
import { EmailRequestForm } from "../email-request-form";
import styles from "../form.module.css";

export default async function Signup({ searchParams }: { searchParams: Search }) {
  const { message, next, view } = await searchParams;
  const sent = message === "signup_sent" || message === "signup_resend_requested";
  const signupForm = <EmailRequestForm next={next} operation="signup" label="확인 이메일 받기"><EmailField /><PasswordField creating /></EmailRequestForm>;
  return <AuthFrame title={sent ? "가입 메일 확인" : "회원가입"} message={message} next={next} mode="signup">
    {sent ? <section aria-label="이메일 확인 대기"><ol className={styles.mailSteps}><li>받은 편지함과 스팸함에서 AICHIVE 확인 이메일을 찾으세요.</li><li>이 브라우저에서 이메일의 확인 링크를 여세요.</li><li>확인이 끝나면 원래 하던 작업으로 돌아갑니다.</li></ol><details className={styles.entryHelp}><summary>다른 이메일로 가입하기</summary>{signupForm}</details></section> : <>
      <p className={styles.intro}>학교 이메일이 아니어도 가입할 수 있습니다.</p>
      <p className={styles.entryNote}>이메일로 확인 링크를 보내 드립니다. 링크는 가입을 요청한 이 브라우저에서 열어 주세요.</p>
      {signupForm}
    </>}
    <details className={styles.entryHelp}><summary>이메일 확인과 회원 인증은 어떻게 다른가요?</summary><p>이메일 확인은 가입한 주소가 본인 것인지 확인하는 단계입니다. 질문·답변 작성과 평가에 필요한 회원 인증은 가입 후 별도로 신청할 수 있습니다.</p></details>
    <details className={styles.entryHelp} open={view === "resend" || message === "email_rate_limited" || undefined}>
      <summary id="resend-signup">확인 이메일이 오지 않았나요?</summary>
      <p>받은 편지함과 스팸함을 확인해 주세요. 마지막 요청 후 1분 이상 지났다면 가입할 때 입력한 이메일로 다시 요청할 수 있습니다.</p>
      <EmailRequestForm next={next} operation="resend_signup" label="확인 이메일 다시 보내기"><EmailField /></EmailRequestForm>
    </details>
  </AuthFrame>;
}

export const metadata = { title: "회원가입 · AICHIVE" };
