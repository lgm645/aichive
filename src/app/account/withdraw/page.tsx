import { FieldError } from "../../../ui/form-feedback";
import Link from "next/link";
import { ResilientForm } from "../../../ui/resilient-form";
import { AuthFrame, type Search } from "../../(auth)/form";
import { pageAuth } from "../../auth/context";
import { errorMessageCode } from "../../auth/messages";
import { requireAccount } from "../../../auth/account";
export const dynamic = "force-dynamic";
export default async function WithdrawPage({ searchParams }: { searchParams: Search }) {
  const { message } = await searchParams;
  try {
    await requireAccount(await pageAuth());
    return <AuthFrame title="회원 탈퇴" message={message} signedIn><p>탈퇴하면 계정 이용이 즉시 중단됩니다. 기존 공개 기록의 작성자 표시는 보존될 수 있습니다.</p><ResilientForm confirmation="탈퇴하면 계정 이용이 중단됩니다. 기존 공개 기록은 안내된 정책에 따라 남을 수 있습니다. 탈퇴를 진행할까요?" action="/auth/actions" method="post"><input type="hidden" name="operation" value="withdraw" /><label><input type="checkbox" name="confirm" value="withdraw" required />탈퇴 후 계정 이용이 중단됨을 확인했습니다.</label><FieldError name="confirm"/><Link href="/account/profile">마이페이지로 돌아가기</Link><button type="submit" data-variant="danger">회원 탈퇴하기</button></ResilientForm></AuthFrame>;
  } catch (error) { return <AuthFrame title="회원 탈퇴" message={errorMessageCode(error)}><p>로그인 상태를 확인해 주세요.</p></AuthFrame>; }
}

export const metadata = { title: "회원 탈퇴 · AICHIVE" };
