import Link from "next/link";
import styles from "./entry.module.css";

// Static navigation: shared rendering never reads or caches a user's session.
export function AccountEntry() {
  return <header className={styles.header}><div className={styles.inner}>
    <Link className={styles.brand} href="/" aria-label="AICHIVE 홈"><strong>AICHIVE</strong><span>경북대 AI전공의 공지와 Q&A</span></Link>
    <nav className={styles.links} aria-label="AICHIVE 메뉴">
      <Link href="/notices/all">전체 공지</Link><Link href="/notices">내 공지</Link>
      <Link href="/notices/sources">출처·구독</Link><Link href="/qna">Q&A</Link>
      <Link href="/account/profile">내 계정</Link>
    </nav>
  </div></header>;
}
