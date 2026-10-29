import Link from "next/link";
import styles from "./entry.module.css";
import { RouteNav } from "../route-nav";

// Static navigation: shared rendering never reads or caches a user's session.
export function AccountEntry() {
  return <header className={styles.header}><div className={styles.inner}>
    <Link className={styles.brand} href="/" aria-label="AICHIVE 홈"><strong>AICHIVE<span aria-hidden="true">.</span></strong><span>경북대 AI전공의 공지와 Q&A</span></Link>
    <RouteNav label="AICHIVE 메뉴" variant="primary" items={[
      { href: "/notices/all", label: "공지", activeOn: ["/notices"] },
      { href: "/qna", label: "Q&A" },
      { href: "/account/profile", label: "내 계정", activeOn: ["/account", "/admin"] },
    ]} />
  </div></header>;
}
