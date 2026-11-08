import { FieldError } from "../../../ui/form-feedback";
import { ResilientForm } from "../../../ui/resilient-form";
import { AuthError } from "../../../auth/public";
import { returnPath } from "../../../auth/validation";
import { AuthFrame, type Search } from "../../(auth)/form";
import { pageAuth } from "../../auth/context";
import { errorMessageCode } from "../../auth/messages";
import { ownProfile, requireAccount, publicIdentity } from "../../../auth/account";
import Link from "next/link";
import { ProfileGuide } from "./guide";
import { BellIcon, DiscussionIcon, NoticeIcon, PersonIcon } from "../../icons";
import styles from "./profile.module.css";
export const dynamic = "force-dynamic";

const verificationLabels = { verified: "회원 인증 완료", unverified: "회원 인증 필요", revoked: "회원 인증 취소" };

export default async function ProfilePage({ searchParams }: { searchParams: Search }) {
  const { message, next } = await searchParams;
  try {
    const client = await pageAuth(), account = await requireAccount(client), profile = await ownProfile(client);
    let isInitialAdmin = false;
    try { const { data, error } = await client.rpc("has_initial_admin_access"); isInitialAdmin = !error && data === true; }
    catch { /* A pending optional admin rollout must not break member profiles. */ }
    const identity = profile ? publicIdentity(account, profile) : null;
    return <AuthFrame title="마이페이지" message={message} signedIn next={next}>
      <section className={styles.identity} aria-label="내 프로필과 인증 상태">
        <div className={styles.identityText}>
          <span className={styles.avatar}><PersonIcon /></span>
          <div>
            <h2>{identity?.nickname ?? "닉네임을 설정해 주세요"}</h2>
            <p>{verificationLabels[account.member_verification]}{identity?.cohort != null && ` · ${identity.cohort}학번`}</p>
          </div>
        </div>
        <Link href={"/account/verification" + (next ? "?next=" + encodeURIComponent(returnPath(next)) : "")} data-primary={account.member_verification === "unverified" || undefined}>
          {account.member_verification === "unverified" ? "회원 인증" : "인증 상태"}
        </Link>
      </section>

      <nav className={styles.shortcuts} aria-label="내 활동 바로가기">
        <Link href="/qna/my-posts"><DiscussionIcon /><span>내 질문·답변</span></Link>
        <Link href="/notices"><NoticeIcon /><span>내 공지</span></Link>
        <Link href="/account/notifications"><BellIcon /><span>알림함</span></Link>
      </nav>

      <section className={styles.group} aria-labelledby="my-activity">
        <h2 id="my-activity">커뮤니티</h2>
        <ul className={styles.menu}>
          <li><Link href="/notices/sources?view=subscribed">구독 관리</Link></li>
          <li><Link href="/account/notifications#push-heading">휴대폰 푸시 설정</Link></li>
          <li><Link href="/account/sanctions">내 경고·활동 제한</Link></li>
        </ul>
      </section>

      <section className={styles.group} aria-labelledby="my-settings">
        <h2 id="my-settings">계정 설정</h2>
        <details className={styles.guide} open={!profile || message === "invalid_input" || message === "nickname_taken"}>
          <summary>닉네임 {profile ? "변경" : "설정"}</summary>
          <ResilientForm className={styles.nicknameForm} action={"/auth/actions" + (next ? "?next=" + encodeURIComponent(returnPath(next)) : "")} method="post">
            <input type="hidden" name="operation" value="profile" />
            <label>닉네임<input id="nickname" name="nickname" defaultValue={profile?.nickname ?? ""} required maxLength={256} autoComplete="nickname" /><FieldError name="nickname"/>
              <small>공백을 다듬고 정규화한 뒤 2~20자. 문자·숫자·밑줄·하이픈을 사용할 수 있습니다.</small></label>
            <button type="submit">닉네임 저장</button>
          </ResilientForm>
        </details>
        {isInitialAdmin && <ul className={styles.menu}><li><Link href="/account/admin">관리자 메뉴</Link></li></ul>}
        <details className={styles.guide}><summary>AICHIVE 이용 안내</summary>
          <ProfileGuide hasNickname={profile !== null} verification={account.member_verification} />
        </details>
        <div className={styles.accountActions}>
          <ResilientForm action="/auth/actions" method="post"><input type="hidden" name="operation" value="logout" /><button type="submit" data-variant="secondary">로그아웃</button></ResilientForm>
          <Link href="/account/withdraw">회원 탈퇴</Link>
        </div>
      </section>
      {next && <p><Link href={returnPath(next)}>원래 하던 작업으로 돌아가기</Link></p>}
    </AuthFrame>;
  } catch (error) { if (error instanceof AuthError && error.code === "unauthenticated") return <AuthFrame title="마이페이지"><p>로그인하면 내 프로필과 구독, 작성한 글을 관리할 수 있습니다.</p><Link href="/login?next=%2Faccount%2Fprofile">로그인하고 마이페이지 보기</Link></AuthFrame>; return <AuthFrame title="마이페이지" message={errorMessageCode(error)}><p>로그인 상태를 확인해 주세요.</p></AuthFrame>; }
}

export const metadata = { title: "마이페이지 · AICHIVE" };
