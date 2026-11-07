import Link from "next/link";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { QnaError } from "../../../qna/public";
import { moderationQueue, reportingAccess } from "../../../qna/moderation";
import styles from "../qna.module.css";
import { Feedback, Failure, Status, Time, targetLabels } from "../reports/ui";
import { RecourseForm } from "./forms";

export default async function ModerationQueuePage({ searchParams }: { searchParams: Promise<{ page?: string; message?: string }> }) {
  const query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); if (!(await reportingAccess(client)).is_moderator) throw new QnaError("forbidden");
    const queue = await moderationQueue(client, query.page);
    return <><h1>Q&A 신고 검토</h1><p className={styles.intro}>Q&A 검토 권한이 있는 관리자 전용입니다. 신고 수만으로 콘텐츠를 숨기거나 계정을 제재하지 않습니다.</p><Feedback code={query.message} />
      <h2>신고 사건</h2>{queue.cases.length ? queue.cases.map(item => <article className={styles.panel} key={item.case_id}><h3><Link href={`/qna/moderation/${item.case_id}`}>{targetLabels[item.target_kind]} 신고 사건 {item.case_id.slice(0,8)} 검토</Link></h3><div className={styles.meta}><Status value={item.status} /><Time value={item.submitted_at} /><span>접수 및 보충 {item.submission_count}건</span></div>{item.pending_hide_id && <p>숨김 처리 중입니다. 이미지 전환·이전 경로 폐쇄와 진행 중인 응답 종료를 모두 확인해야 합니다.</p>}</article>) : <p className={styles.empty}>신고 사건이 없습니다.</p>}
      <h2>작성자 재검토 요청</h2>{queue.reconsiderations.length ? queue.reconsiderations.map(item => <article className={styles.panel} id={`reconsideration-${item.request_id}`} key={item.request_id}><h3>본인 조치 재검토</h3><div className={styles.meta}><Status value={item.status} /><Time value={item.submitted_at} /></div><p className={styles.body}>{item.explanation}</p>{item.safe_reason && <p className={styles.body}>공개 사유: {item.safe_reason}</p>}{item.status !== "closed" && <RecourseForm management={queue.management} item={item} operation={item.status === "pending" ? "review_reconsideration" : "close_reconsideration"} />}</article>) : <p className={styles.empty}>재검토 요청이 없습니다.</p>}
      <nav className={styles.pagination} aria-label="검토 페이지 이동">{queue.page > 1 && <Link href={`/qna/moderation?page=${queue.page - 1}`}>이전 페이지</Link>}<span>{queue.page} 페이지</span>{(queue.cases.length === queue.limit || queue.reconsiderations.length === queue.limit) && <Link href={`/qna/moderation?page=${queue.page + 1}`}>다음 페이지</Link>}</nav></>;
  } catch (error) { return <><h1>Q&A 신고 검토</h1><Failure error={error} /></>; }
}

export const metadata = { title: "Q&A 신고 검토 · AICHIVE" };
