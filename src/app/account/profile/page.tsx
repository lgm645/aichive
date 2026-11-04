import { AuthFrame, type Search } from "../../(auth)/form";
import { pageAuth } from "../../auth/context";
import { errorMessageCode } from "../../auth/messages";
import { ownProfile, requireAccount, publicIdentity } from "../../../auth/account";
import Link from "next/link";
import { ProfileGuide } from "./guide";
export const dynamic = "force-dynamic";

export default async function ProfilePage({ searchParams }: { searchParams: Search }) {
  const { message } = await searchParams;
  try {
    const client = await pageAuth(), account = await requireAccount(client), profile = await ownProfile(client);
    let isInitialAdmin = false;
    try { const { data, error } = await client.rpc("has_initial_admin_access"); isInitialAdmin = !error && data === true; }
    catch { /* A pending optional admin rollout must not break member profiles. */ }
    const identity = profile ? publicIdentity(account, profile) : null;
    return <AuthFrame title="내 프로필" message={message} signedIn>
      {identity && <p>{identity.cohort === null ? "미인증" : `${identity.cohort}학번`} · {identity.nickname}</p>}
      <ProfileGuide hasNickname={profile !== null} verification={account.member_verification} />
      <p><Link href="/account/notifications">알림함·휴대폰 푸시 설정</Link></p>
      <p><Link href="/account/sanctions">내 경고·커뮤니티 활동 제한</Link></p>
      {isInitialAdmin === true && <p><Link href="/account/admin">관리자 메뉴</Link></p>}
      <form action="/auth/actions" method="post"><input type="hidden" name="operation" value="profile" /><label>닉네임<input id="nickname" name="nickname" defaultValue={profile?.nickname ?? ""} required maxLength={256} autoComplete="nickname" /><small>공백을 다듬고 정규화한 뒤 2~20자. 문자·숫자·밑줄·하이픈을 사용할 수 있습니다.</small></label><button type="submit">닉네임 저장</button></form>
      <form action="/auth/actions" method="post"><input type="hidden" name="operation" value="logout" /><button type="submit" data-variant="secondary">로그아웃</button></form>
      <Link href="/account/withdraw">회원 탈퇴</Link>
    </AuthFrame>;
  } catch (error) { return <AuthFrame title="내 프로필" message={errorMessageCode(error)}><p>로그인 상태를 확인해 주세요.</p></AuthFrame>; }
}
