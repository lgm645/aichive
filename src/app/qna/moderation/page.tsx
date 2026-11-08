import { ContextLink as Link } from "../../../ui/navigation-context";
import { QueueList } from "../../../ui/queue-list";
import { ReadFailure } from "../../../ui/read-failure";
import { queueQuery } from "../../../ui/queue-filter";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { QnaError } from "../../../qna/public";
import { moderationQueue, reportingAccess } from "../../../qna/moderation";
import styles from "../qna.module.css";
import { Feedback, Status, Time, targetLabels } from "../reports/ui";
import { RecourseForm } from "./forms";

export default async function ModerationQueuePage({ searchParams }: { searchParams: Promise<{ page?: string; message?: string; q?: string; status?: string }> }) {
  const query=await searchParams;
  try {
    const client=await pageAuth(); await requireAccount(client);
    if(!(await reportingAccess(client)).is_moderator)throw new QnaError("forbidden");
    const queue=await moderationQueue(client,query.page);
    return <><h1>Q&A 신고 검토</h1><p className={styles.intro}>Q&A 검토 권한이 있는 관리자 전용입니다. 신고 수만으로 콘텐츠를 숨기거나 계정을 제재하지 않습니다.</p><Feedback code={query.message}/>
      <QueueList label="신고·재검토 대기열" path="/qna/moderation" query={queueQuery(query.q)} status={query.status}
        statuses={{pending:"접수됨",reviewing:"검토 중",escalated:"별도 검토로 이관",dismissed:"종결됨",action_taken:"조치됨",closed:"재검토 완료"}}
        paging={{page:queue.page,hasMore:queue.cases.length===queue.limit||queue.reconsiderations.length===queue.limit}} groups={[
          {title:"신고 사건",empty:"신고 사건이 없습니다.",entries:queue.cases.map(item=>({id:item.case_id,status:item.status,text:`${item.case_id} ${targetLabels[item.target_kind]}`,
            content:<article className={styles.panel}><h3><Link href={`/qna/moderation/${item.case_id}`}>{targetLabels[item.target_kind]} 신고 사건 {item.case_id.slice(0,8)} 검토</Link></h3><div className={styles.meta}><Status value={item.status}/><Time value={item.submitted_at}/><span>접수 및 보충 {item.submission_count}건</span></div>{item.pending_hide_id&&<p>숨김 처리 중입니다. 전환·이전 경로 폐쇄와 진행 중인 응답 종료 확인이 필요합니다.</p>}</article>}))},
          {title:"작성자 재검토 요청",empty:"재검토 요청이 없습니다.",entries:queue.reconsiderations.map(item=>({id:item.request_id,status:item.status,text:`${item.request_id} ${item.explanation} ${item.safe_reason??""}`,
            content:<article className={styles.panel} id={`reconsideration-${item.request_id}`}><h3>본인 조치 재검토 · {item.request_id.slice(0,8)}</h3><div className={styles.meta}><Status value={item.status}/><Time value={item.submitted_at}/></div><p className={styles.body}>{item.explanation}</p>{item.safe_reason&&<p className={styles.body}>공개 사유: {item.safe_reason}</p>}{item.status!=="closed"&&<RecourseForm management={queue.management} item={item} operation={item.status==="pending"?"review_reconsideration":"close_reconsideration"}/>}</article>}))}
        ]}/>
    </>;
  }catch(error){return <><h1>Q&A 신고 검토</h1><ReadFailure error={error} listHref="/qna" retryHref="/qna/moderation" loginNext="/qna"/></>;}
}
export const metadata={title:"Q&A 신고 검토 · AICHIVE"};
