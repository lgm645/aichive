import { RevealLink } from "../../../ui/reveal-link";
import Link from "next/link";
import type { Account } from "../../../auth/public";
import styles from "./guide.module.css";

export function ProfileGuide({ hasNickname, verification }: {
  hasNickname: boolean;
  verification: Account["member_verification"];
}) {
  return <section className={styles.guide} aria-labelledby="profile-guide-title">
    <h2 id="profile-guide-title">AICHIVE 시작하기</h2>
    <ol>
      <li><strong>닉네임 설정{hasNickname && " · 완료"}</strong>
        {!hasNickname && <p>질문과 답변에 표시할 이름을 <RevealLink target="nickname">닉네임을 설정해 주세요.</RevealLink></p>}</li>
      <li><strong>회원 인증{verification === "verified" ? " · 완료" : verification === "revoked" ? " · 취소됨" : " · 확인 필요"}</strong>
        <p>이메일 확인과 별개로, 인공지능전공 재학생 또는 입학·등록이 확인된 신입생인지 검토합니다.</p>
        <Link href="/account/verification">{verification === "unverified" ? "회원 인증 상태·신청" : "회원 인증 상태 확인"}</Link>
        {verification === "revoked" && <p>인증이 취소되어 현재 Q&A 작성에 참여할 수 없습니다.</p>}</li>
      <li><strong>공지와 Q&A 이용</strong>
        <p>회원 인증 전에도 관심 출처를 구독하고 공지를 모아볼 수 있습니다.</p>
        <div className={styles.links}><Link href="/notices/sources">출처 선택·구독</Link><Link href="/notices">내 공지 보기</Link><Link href="/qna">Q&A 둘러보기</Link></div>
        <p>질문·답변 작성에는 닉네임과 회원 인증이 필요하며, 활동 제한 상태에 따라 이용이 제한될 수 있습니다.</p></li>
    </ol>
  </section>;
}
