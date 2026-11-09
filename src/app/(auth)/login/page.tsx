import { ResilientForm } from "../../../ui/resilient-form";
import { AuthFrame, EmailField, PasswordField, type Search } from "../form";
import { returnPath } from "../../../auth/validation";
import Link from "next/link";
import styles from "../form.module.css";
export default async function Login({ searchParams }: { searchParams: Search }) {
  const { message, next } = await searchParams;
  const resendHref = "/signup?view=resend" + (next ? "&next=" + encodeURIComponent(returnPath(next)) : "") + "#resend-signup";
  return <AuthFrame title="로그인" message={message} next={next} mode="login">
    <p className={styles.intro}>내 공지와 시간표, 질문·답변을 이어서 이용하세요.</p>
    <ResilientForm action="/auth/actions" method="post" aria-label="로그인" pendingMessage="로그인 중입니다. 잠시 기다려 주세요." errorTitle="로그인하지 못했습니다"><input type="hidden" name="operation" value="login" /><input type="hidden" name="next" value={returnPath(next)} /><EmailField login /><PasswordField />
      <Link className={styles.recoveryLink} href={"/forgot-password" + (next ? "?next=" + encodeURIComponent(returnPath(next)) : "")}>비밀번호를 잊었나요?</Link>
      <button type="submit">로그인</button>
    </ResilientForm>
    <details className={styles.entryHelp}><summary>가입 후 처음 로그인하나요?</summary><p>먼저 가입할 때 받은 이메일의 확인 링크를 열어 주세요.</p><Link href={resendHref}>가입 확인 이메일 다시 요청하기</Link></details>
  </AuthFrame>;
}

export const metadata = { title: "로그인 · AICHIVE" };
