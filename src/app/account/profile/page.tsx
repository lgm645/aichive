import { AuthFrame, type Search } from "../../(auth)/form";
import { pageAuth } from "../../auth/context";
import { errorMessageCode } from "../../auth/messages";
import { ownProfile, requireAccount, publicIdentity } from "../../../auth/account";
import Link from "next/link";
export const dynamic = "force-dynamic";

export default async function ProfilePage({ searchParams }: { searchParams: Search }) {
  const { message } = await searchParams;
  try {
    const client = await pageAuth(), account = await requireAccount(client), profile = await ownProfile(client);
    const identity = profile ? publicIdentity(account, profile) : null;
    return <AuthFrame title="내 프로필" message={message}>
      {!profile && <p>계정 설정을 완료하려면 닉네임을 입력해 주세요.</p>}
      {identity && <p>{identity.cohort === null ? "미인증" : `${identity.cohort}학번`} · {identity.nickname}</p>}
      <p>이메일 확인과 회원 인증은 별개입니다. <Link href="/account/verification">회원 인증 상태·신청</Link></p>
      <p><Link href="/notices">내 공지</Link> · <Link href="/notices/sources">출처 구독 관리</Link></p>
      <p><Link href="/account/sanctions">내 경고·커뮤니티 활동 제한</Link></p>
      <form action="/auth/actions" method="post"><input type="hidden" name="operation" value="profile" /><label>닉네임<input name="nickname" defaultValue={profile?.nickname ?? ""} required maxLength={256} autoComplete="nickname" /><small>공백을 다듬고 정규화한 뒤 2~20자. 문자·숫자·밑줄·하이픈을 사용할 수 있습니다.</small></label><button type="submit">닉네임 저장</button></form>
      <form action="/auth/actions" method="post"><input type="hidden" name="operation" value="logout" /><button type="submit">로그아웃</button></form>
      <Link href="/account/withdraw">회원 탈퇴</Link>
    </AuthFrame>;
  } catch (error) { return <AuthFrame title="내 프로필" message={errorMessageCode(error)}><p>로그인 상태를 확인해 주세요.</p></AuthFrame>; }
}
