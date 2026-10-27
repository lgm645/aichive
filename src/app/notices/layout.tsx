import Link from "next/link";
import "../designs.css";
import "./terminal-overrides.css";
import styles from "./notices.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "내 공지 · AICHIVE" };
export default function NoticeLayout({ children }: { children: React.ReactNode }) {
  return <main className={styles.shell}><nav className={styles.noticeNav} aria-label="공지 탐색"><Link href="/notices">내 공지</Link><Link href="/notices/all">전체 공지</Link><Link href="/notices/sources">출처·구독 관리</Link><Link href="/notices/requests">출처 요청</Link></nav>{children}</main>;
}
