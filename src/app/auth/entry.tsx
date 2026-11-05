import Link from "next/link";
import styles from "./entry.module.css";
import { RouteNav } from "../route-nav";

// Static navigation: shared rendering never reads or caches a user's session.
export function AccountEntry() {
  return <header className={styles.header}><div className={styles.inner}>
    <Link className={styles.brand} href="/" aria-label="AICHIVE 홈"><strong><span>AI</span>CHIVE</strong><span>경북대학교 인공지능전공 학생을 위한 지식 아카이브</span></Link>
    <RouteNav label="AICHIVE 메뉴" variant="primary" items={[
      { href: "/notices/all", label: "공지", activeOn: ["/notices"] },
      { href: "/qna", label: "Q&A" },
      { href: "/timetable", label: "시간표" },
      { href: "/account/notifications", label: "알림함" },
      { href: "/account/profile", label: "내 계정", activeOn: ["/account", "/admin"], inactiveOn: ["/account/notifications"] },
    ]} />
  </div></header>;
}
