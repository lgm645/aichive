import { ResilientForm } from "../../../ui/resilient-form";
import { cookies } from "next/headers";
import { AuthFrame, PasswordField, type Search } from "../../(auth)/form";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { returnPath } from "../../../auth/validation";
import { recoveryCookie, recoveryHash } from "../../../auth/flows";
export const dynamic = "force-dynamic";
export default async function ResetPassword({ searchParams }: { searchParams: Search }) {
  const { message, next: requested } = await searchParams;
  const next = returnPath(requested ?? (await cookies()).get("aichive-return")?.value);
  let ready = false;
  try { recoveryHash((await cookies()).get(recoveryCookie)?.value); await requireAccount(await pageAuth()); ready = true; } catch { /* Display a safe recovery retry link. */ }
  return <AuthFrame title="새 비밀번호" message={message} signedIn={ready} next={next}>{ready ? <ResilientForm action={"/auth/actions?next=" + encodeURIComponent(next)} method="post"><input type="hidden" name="operation" value="password" /><PasswordField creating /><button type="submit">비밀번호 변경</button></ResilientForm> : <p>재설정 이메일의 링크를 먼저 열어 주세요. 링크가 만료되었다면 재설정 이메일을 다시 요청해 주세요.</p>}</AuthFrame>;
}

export const metadata = { title: "새 비밀번호 · AICHIVE" };
