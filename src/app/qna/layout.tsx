import { RouteNav } from "../route-nav";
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
  return <main id="main-content" className={styles.shell}><RouteNav label="Q&A 탐색" items={[
    { href: "/qna", label: "질문 목록", exact: true, activeOn: ["/qna", "/qna/new"] }, { href: "/qna/my-posts", label: "내가 쓴 글" },
    { href: "/qna/reports", label: "내 신고" },
    { href: "/qna/my-actions", label: "내 조치" }, ...(canReview ? [{ href: "/qna/moderation", label: "신고 검토" }] : []),
  ]} />{children}</main>;
}
