import { ResilientForm } from "../../../ui/resilient-form";
import { ContextLink as Link } from "../../../ui/navigation-context";
import { QueueList } from "../../../ui/queue-list";
import { ReadFailure } from "../../../ui/read-failure";
import { queueQuery } from "../../../ui/queue-filter";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { sanctionAccess, sanctionQueue } from "../../../admin/sanctions";
import { appealLabels } from "../../../auth/sanctions";
import { Hidden, SafeReasons, SanctionFrame } from "../../account/sanctions/ui";
export const dynamic = "force-dynamic";
export default async function SanctionQueuePage({ searchParams }: { searchParams: Promise<{ page?: string; message?: string; q?: string; status?: string }> }) {
  const query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); const access = await sanctionAccess(client), queue = await sanctionQueue(client, query.page);
    return <SanctionFrame title="회원 경고·제한 관리" message={query.message}>
      <p>공개 맥락에서 전달된 일반 회원의 사안을 개별 검토합니다. 신고·경고 횟수에 따른 자동 제재는 없습니다.</p>
      <QueueList label="회원 경고·제한 검토 목록" path="/admin/account-sanctions" query={queueQuery(query.q)} status={query.status}
        statuses={{referral:"전달된 사안",pending:"이의제기 접수",reviewing:"이의제기 검토 중",closed:"재검토 완료"}}
        paging={{page:queue.page,hasMore:queue.referrals.length===20||queue.appeals.length===20}} groups={[
          {title:"전달된 사안",empty:"전달된 사안이 없습니다.",entries:queue.referrals.map((r,i)=>({id:r.referral_id,status:"referral",text:r.referral_id,content:<p><Link href={`/admin/account-sanctions/${r.referral_id}`}>공개 맥락 확인 · {(queue.page-1)*20+i+1} · 사안 {r.referral_id.slice(0,8)}</Link></p>}))},
          {title:"이의제기 재검토",empty:"진행 중인 이의제기가 없습니다.",entries:queue.appeals.map(a=>({id:a.appeal_id,status:a.status,text:`${a.appeal_id} ${a.explanation} ${a.safe_reason??""}`,content:<article>
        <h3>{appealLabels[a.status]}</h3><Link href={`/admin/account-sanctions/${a.action_id}?kind=action`}>제한 조치와 이력 확인</Link><p>{a.explanation}</p>
        {a.same_reviewer && <p>본인이 내린 제한 조치입니다. 가능하면 다른 담당자가 재검토해 주세요.</p>}
        {a.safe_reason && <p>최근 안내: {a.safe_reason}</p>}
        <ResilientForm confirmation="선택한 대상과 공개 사유를 확인해 주세요. 이 조치는 대상 회원의 이용 상태 또는 콘텐츠 공개 상태에 반영됩니다." action="/admin/account-sanctions/actions" method="post"><Hidden name="operation" value={a.status === "pending" ? "review" : "close"} /><Hidden name="appeal_id" value={a.appeal_id} />
          <Hidden name="expected_version" value={a.version} /><Hidden name="expected_grant_version" value={access.grant_version!} /><Hidden name="expected_actor_version" value={access.restriction_version!} /><SafeReasons />
          <small>검토 완료는 활동 제한을 해제하지 않습니다. 해제가 필요하면 해당 조치에서 별도로 처리하세요.</small><button type="submit">{a.status === "pending" ? "재검토 시작" : "재검토 완료"}</button></ResilientForm>
      </article>}))}
        ]}/>
    </SanctionFrame>;
  } catch (error) { return <SanctionFrame title="회원 경고·제한 관리"><ReadFailure error={error} listHref="/account/profile" retryHref="/admin/account-sanctions"/></SanctionFrame>; }
}

export const metadata = { title: "회원 경고와 제한 관리 · AICHIVE" };
