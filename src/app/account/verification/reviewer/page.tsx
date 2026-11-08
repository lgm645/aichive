import Link from "next/link";
import { ContextLink } from "../../../../ui/navigation-context";
import { QueueList } from "../../../../ui/queue-list";
import { ReadFailure } from "../../../../ui/read-failure";
import { queueQuery } from "../../../../ui/queue-filter";
import { pageAuth } from "../../../auth/context";
import { reviewerApplications } from "../../../../auth/verification";
import { AuthFrame } from "../../../(auth)/form";
import { messages } from "../labels";
import { ReviewBreadcrumbs } from "./review-breadcrumbs";
export const dynamic="force-dynamic";
export default async function Queue({searchParams}:{searchParams:Promise<{message?:string;q?:string;status?:string}>}){
  const query=await searchParams;
  try{
    const rows=await reviewerApplications(await pageAuth());
    return <AuthFrame title="회원 인증 심사" beforeTitle={<ReviewBreadcrumbs/>} signedIn wide>
      {query.message&&messages[query.message]&&<p role={["submitted","cancelled","decided"].includes(query.message)?"status":"alert"}>{messages[query.message]}</p>}
      <p>제출을 마치고 심사를 기다리는 신청입니다. 신입생에게 학생증을 필수로 요구하지 마세요.</p>
      <QueueList label="회원 인증 심사 대기열" path="/account/verification/reviewer" statusLabel="구성원 유형" query={queueQuery(query.q)} status={query.status}
        statuses={{current_student:"재학생",incoming_student:"신입생"}} groups={[{title:"심사 대기 신청",empty:"심사 대기 중인 신청이 없습니다.",entries:rows.map(a=>({id:a.application_id,status:a.eligibility,text:`${a.application_id} ${a.nickname??"프로필 미설정"}`,
          content:<p><ContextLink href={`/account/verification/reviewer/${a.application_id}`}>{a.nickname??"프로필 미설정"} · {a.eligibility==="incoming_student"?"신입생":"재학생"} · {new Date(a.submitted_at).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"})} · 신청 {a.application_id.slice(0,8)}</ContextLink></p>}))}]}/>
      <Link href="/account/verification">내 인증 상태</Link>
    </AuthFrame>;
  }catch(error){return <AuthFrame title="회원 인증 심사"><ReadFailure error={error} listHref="/account/profile" retryHref="/account/verification/reviewer"/></AuthFrame>;}
}
export const metadata={title:"회원 인증 심사 대기열 · AICHIVE"};
