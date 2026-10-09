import Link from "next/link";
import { noticeAccess, sourceRequests } from "../../../notices/requests";
import { getDefaults } from "../../../notices/management";
import { listSources } from "../../../notices/read";
import { requestStates, NoticeError } from "../../../notices/public";
import { noticePageContext } from "../context";
import { AccountPrompt, Message, Pagination, sourcePath, messageCode, type Search } from "../shared";
import { PendingForm } from "../pending-form";
import styles from "../notices.module.css";
export default async function Manage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  try {
    const { client, state } = await noticePageContext();
    if (state !== "active") return <><h1>출처 운영 관리</h1><AccountPrompt state={state} next="/notices/manage" /></>;
    if (!(await noticeAccess(client)).can_manage) throw new NoticeError("forbidden");
    const [data, defaults, catalog] = await Promise.all([sourceRequests(client, params.page, true), getDefaults(client), listSources(client)]);
    // Keep saved selections even when they are outside the first catalog page.
    const defaultSources = [...catalog.sources, ...defaults.filter(id => !catalog.sources.some(s => s.source_id === id))
      .map(source_id => ({ source_id, display_name: source_id }))];
    return <><h1>출처 운영 관리</h1><Message code={params.message} /><p>지원 예정과 실제 등록을 구분합니다. 지원됨으로 변경하려면 수집 등록과 검증을 마친 활성 출처를 선택해주세요.</p><p><Link href="/notices/sources?view=all">출처 정보·중단·재활성화·지원 종료 관리</Link></p>
      <section className={styles.panel}><h2>신규 회원 기본 구독</h2><p>변경 이후 생성되는 계정에만 적용됩니다. 기존 회원의 구독은 유지됩니다.</p><PendingForm label="신규 회원 기본 구독 변경"><input type="hidden" name="operation" value="defaults" /><label>기본 구독 출처 (여러 개 선택)<select name="source_ids" multiple size={6} defaultValue={defaults}>{defaultSources.map(s => <option key={s.source_id} value={s.source_id}>{s.display_name} ({s.source_id})</option>)}</select></label><label>변경 사유<textarea name="reason" maxLength={500} required /></label><button type="submit">기본 구독 저장</button></PendingForm><p className={styles.muted}>활성 출처: {catalog.sources.map(s => `${s.display_name} (${s.source_id})`).join(", ")}</p></section>
      <section aria-label="출처 요청 관리 목록">{data.requests.map(r => <article className={styles.card} key={r.request_id}><h2>{r.name}</h2><p>{requestStates[r.state]}{r.requester_cancelled && " · 요청자 취소 기록"}</p><p className={styles.plain}>참고 후보: {r.url ?? "표시 불가"}</p><p className={styles.plain}>{r.reason}</p><p className={styles.plain}>{r.notes}</p>{r.public_reason && <p className={styles.plain}>공개 처리 사유: {r.public_reason}</p>}{r.source_id && <Link href={sourcePath(r.source_id)}>등록된 출처 보기</Link>}
        {["reviewing", "planned"].includes(r.state) && <PendingForm label="출처 요청 검토"><input type="hidden" name="operation" value="review_request" /><input type="hidden" name="request_id" value={r.request_id} /><label>결정<select name="state">{r.state === "reviewing" ? <option value="planned">지원 예정</option> : <option value="supported">지원됨</option>}<option value="rejected">반려됨</option></select></label>
          <label>실제 등록 출처 (지원됨일 때)<select name="source_id"><option value="">선택하지 않음</option>{catalog.sources.map(s => <option key={s.source_id} value={s.source_id}>{s.display_name}</option>)}</select></label><label>공개 처리 사유<textarea name="public_reason" required maxLength={500} /></label><button type="submit">검토 결과 저장</button></PendingForm>}</article>)}</section>
      {!data.requests.length && <p className={styles.empty}>검토할 요청이 없습니다.</p>}<Pagination path="/notices/manage" page={data.page} has_more={data.has_more} /></>;
  } catch (error) { return <><h1>출처 운영 관리</h1><Message code={messageCode(error)} /><Link href="/notices/sources">출처 목록</Link></>; }
}
