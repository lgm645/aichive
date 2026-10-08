import Link from "next/link";
import styles from "./qna.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Q&A 지식 아카이브 · AICHIVE" };
export default function QnaLayout({ children }: { children: React.ReactNode }) {
  return <main className={styles.shell}><nav className={styles.nav} aria-label="Q&A 탐색"><Link href="/qna">Q&A 지식 아카이브</Link><Link href="/">공지</Link><Link href="/account/profile">내 계정</Link></nav>{children}</main>;
}
