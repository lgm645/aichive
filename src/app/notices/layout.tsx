import { RouteNav } from "../route-nav";
import styles from "./notices.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "공지 · AICHIVE" };
export default function NoticeLayout({ children }: { children: React.ReactNode }) {
  return <main id="main-content" className={styles.shell}><RouteNav label="공지 탐색" items={[
    { href: "/notices/all", label: "전체 공지", exact: true },
    { href: "/notices", label: "내 공지", exact: true },
    { href: "/notices/sources", label: "출처·구독" },
    { href: "/notices/requests", label: "출처 요청" },
  ]} />{children}</main>;
}
