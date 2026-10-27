import Link from "next/link";
import { pageAuth } from "../auth/context";
import { requireAccount } from "../../auth/account";
import { reportingAccess } from "../../qna/moderation";
import styles from "./qna.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Q&A 지식 아카이브 · AICHIVE" };

export default async function QnaLayout({ children }: { children: React.ReactNode }) {
  let canReview = false;
  try {
    const client = await pageAuth();
    await requireAccount(client);
    canReview = (await reportingAccess(client)).is_moderator;
  } catch {
    // Navigation visibility is advisory; the moderation page still enforces authorization.
  }
  return <main className={styles.shell}><nav className={styles.nav} aria-label="Q&A 탐색"><Link href="/qna">Q&A 지식 아카이브</Link><Link href="/qna/reports">내 신고</Link><Link href="/qna/my-actions">내 조치</Link>{canReview && <Link href="/qna/moderation">신고 검토</Link>}<Link href="/">공지</Link><Link href="/account/profile">내 계정</Link></nav>{children}</main>;
}
