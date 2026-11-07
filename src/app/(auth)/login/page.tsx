import { ResilientForm } from "../../../ui/resilient-form";
import { AuthFrame, EmailField, PasswordField, type Search } from "../form";
import { returnPath } from "../../../auth/validation";
export default async function Login({ searchParams }: { searchParams: Search }) {
  const { message, next } = await searchParams;
  return <AuthFrame title="로그인" message={message} next={next}><ResilientForm action="/auth/actions" method="post"><input type="hidden" name="operation" value="login" /><input type="hidden" name="next" value={returnPath(next)} /><EmailField /><PasswordField /><button type="submit">로그인</button></ResilientForm></AuthFrame>;
}

export const metadata = { title: "로그인 · AICHIVE" };
