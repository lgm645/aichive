import { AuthFrame, EmailField, PasswordField, type Search } from "../form";
export default async function Signup({ searchParams }: { searchParams: Search }) {
  const { message } = await searchParams;
  return <AuthFrame title="회원가입" message={message}><p>학교 이메일이 아니어도 가입할 수 있습니다. 이메일 확인과 학생 인증은 별개입니다.</p><p>확인 이메일의 링크는 가입을 요청한 브라우저에서 열어 주세요.</p><form action="/auth/actions" method="post"><input type="hidden" name="operation" value="signup" /><EmailField /><PasswordField creating /><button type="submit">확인 이메일 받기</button></form></AuthFrame>;
}
