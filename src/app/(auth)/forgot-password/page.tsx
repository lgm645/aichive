import { AuthFrame, EmailField, type Search } from "../form";
export default async function ForgotPassword({ searchParams }: { searchParams: Search }) {
  const { message } = await searchParams;
  return <AuthFrame title="비밀번호 재설정" message={message}><p>가입할 때 사용한 이메일로 재설정 링크를 받으세요. 다른 이메일로는 계정을 복구할 수 없습니다.</p><p>링크는 재설정을 요청한 브라우저에서 열어 주세요.</p><form action="/auth/actions" method="post"><input type="hidden" name="operation" value="recovery" /><EmailField /><button type="submit">재설정 이메일 받기</button></form></AuthFrame>;
}
