import { FieldError } from "../../../ui/form-feedback";
import { ContextLink as Link } from "../../../ui/navigation-context";
import { QueueList } from "../../../ui/queue-list";
import { ReadFailure } from "../../../ui/read-failure";
import { queueQuery } from "../../../ui/queue-filter";
import { AdminFields } from "../../admin-fields";
import { noticeAccess, sourceRequests } from "../../../notices/requests";
import { getDefaults } from "../../../notices/management";
import { listSources } from "../../../notices/read";
import { requestStates, NoticeError } from "../../../notices/public";
import { noticePageContext } from "../context";
import { AccountPrompt, Message, sourcePath, messageCode, type Search } from "../shared";
import { PendingForm } from "../pending-form";
import { DefaultSourceSelector } from "./default-source-selector";
import styles from "../notices.module.css";
export default async function Manage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  try {
    const { client, state } = await noticePageContext();
    if (state !== "active") return <><h1>출처 운영 관리</h1><AccountPrompt state={state} next="/notices/manage" /></>;
    const access = await noticeAccess(client);
    if (!access.can_manage || !access.management) throw new NoticeError("forbidden");
    const [data, defaults, catalog] = await Promise.all([sourceRequests(client, params.page, true), getDefaults(client), listSources(client)]);
    return <><h1>출처 운영 관리</h1><Message code={params.message} /><p>지원 예정과 실제 등록을 구분합니다. 지원됨으로 변경하려면 수집 등록과 검증을 마친 활성 출처를 선택해주세요.</p><p><Link href="/notices/sources?view=all">출처 정보·중단·재활성화·지원 종료 관리</Link></p>
      <section className={styles.panel}><h2>신규 회원 기본 구독</h2><p>변경 이후 생성되는 계정에만 적용됩니다. 기존 회원의 구독은 유지됩니다.</p><PendingForm label="신규 회원 기본 구독 변경"><AdminFields context={access.management} /><input type="hidden" name="operation" value="defaults" /><DefaultSourceSelector initialCatalog={catalog} defaults={defaults} /><label>변경 사유<textarea name="reason" maxLength={500} required /><FieldError name="reason"/></label><button type="submit">기본 구독 저장</button></PendingForm><p className={styles.muted}>활성 출처: {catalog.sources.map(s => `${s.display_name} (${s.source_id})`).join(", ")}</p></section>
      <QueueList label="출처 요청 관리 목록" path="/notices/manage" query={queueQuery(params.q)} status={typeof params.status==="string"?params.status:undefined} statuses={requestStates} paging={{page:data.page,hasMore:data.has_more}} groups={[{title:"출처 요청",empty:"검토할 요청이 없습니다.",entries:data.requests.map(r=>({id:r.request_id,status:r.state,text:`${r.request_id} ${r.name} ${r.reason} ${r.notes} ${r.public_reason??""}`,content:<article className={styles.card}><h2>{r.name}</h2><p>{requestStates[r.state]}{r.requester_cancelled && " · 요청자 취소 기록"}</p><p className={styles.plain}>참고 후보: {r.url ?? "표시 불가"}</p><p className={styles.plain}>{r.reason}</p><p className={styles.plain}>{r.notes}</p>{r.public_reason && <p className={styles.plain}>공개 처리 사유: {r.public_reason}</p>}{r.source_id && <Link href={sourcePath(r.source_id)}>등록된 출처 보기</Link>}
        {["reviewing", "planned"].includes(r.state) && r.management && <PendingForm label="출처 요청 검토"><AdminFields context={r.management} /><input type="hidden" name="operation" value="review_request" /><input type="hidden" name="request_id" value={r.request_id} /><label>결정<select name="state">{r.state === "reviewing" ? <option value="planned">지원 예정</option> : <option value="supported">지원됨</option>}<option value="rejected">반려됨</option></select><FieldError name="state"/></label>
          <label>실제 등록 출처 (지원됨일 때)<select name="source_id"><option value="">선택하지 않음</option>{catalog.sources.map(s => <option key={s.source_id} value={s.source_id}>{s.display_name}</option>)}</select><FieldError name="source_id"/></label><label>공개 처리 사유<textarea name="public_reason" required maxLength={500} /><FieldError name="public_reason"/></label><button type="submit">검토 결과 저장</button></PendingForm>}</article>}))}]}/>
</>;
  } catch (error) { return <><h1>출처 운영 관리</h1><ReadFailure error={error} listHref="/notices/sources" retryHref="/notices/manage" loginNext="/notices/manage"/></>; }
}

export const metadata = { title: "출처 운영 관리 · AICHIVE" };
