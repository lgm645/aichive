import { BackToList, ContextLink as Link } from "../../../../ui/navigation-context";
import styles from "./reviewer.module.css";

export function ReviewBreadcrumbs({ detail = false }: { detail?: boolean }) {
  return <nav className={styles.breadcrumbs} aria-label="현재 위치">
    <ol>
      <li><Link href="/account/admin">관리자</Link></li>
      {detail ? <>
        <li><BackToList fallback="/account/verification/reviewer" label="회원 인증 심사"/></li>
        <li aria-current="page">신청 상세</li>
      </> : <li aria-current="page">회원 인증 심사</li>}
    </ol>
  </nav>;
}
