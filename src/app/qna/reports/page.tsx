import Link from "next/link";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { myReportReceipts } from "../../../qna/moderation";
import { BackToList } from "../../../ui/navigation-context";
import { withListPage } from "../../list-page";
import styles from "../qna.module.css";
import { Failure, Feedback, Status, Time } from "./ui";

async function ReportsPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); const receipts = await myReportReceipts(client);
    return <><h1>내 신고 접수 내역</h1><p className={styles.intro}>접수 여부와 개략적인 처리 상태를 확인할 수 있습니다. 신고자 신원과 관리자 내부 메모는 공개하지 않습니다.</p><Feedback code={query.message} />
      <p>새 신고와 보충 내용은 공개 질문이나 답변의 신고 링크에서 제출해 주세요. 미처리 중 같은 대상을 신고하면 하나의 사건에 보충됩니다.</p>
      {receipts.length ? receipts.map(receipt => <article className={styles.panel} key={receipt.receipt_id}><h2>접수 {receipt.receipt_id.slice(0, 8)}</h2><p className={styles.body}>접수 번호: {receipt.receipt_id}</p><div className={styles.meta}><Status value={receipt.status} /><Time value={receipt.submitted_at} /></div></article>) : <p className={styles.empty}>접수된 신고가 없습니다.</p>}
      <p><BackToList fallback="/qna" label="보던 목록으로" /> · <Link href="/qna/my-actions">본인 조치 및 재검토 요청</Link></p></>;
  } catch (error) { return <><h1>내 신고 접수 내역</h1><Failure error={error} /></>; }
}

export const metadata = { title: "내 신고 접수 내역 · AICHIVE" };
export default withListPage(ReportsPage);
