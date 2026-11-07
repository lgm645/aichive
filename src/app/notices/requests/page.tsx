import { FieldError } from "../../../ui/form-feedback";
import Link from "next/link";
import { noticeAccess, sourceRequests } from "../../../notices/requests";
import { requestStates } from "../../../notices/public";
import { noticePageContext } from "../context";
import { AccountPrompt, Message, Pagination, messageCode, sourcePath, type Search } from "../shared";
import { PendingForm } from "../pending-form";
import styles from "../notices.module.css";
export default async function Requests({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  try {
    const { client, state } = await noticePageContext();
    if (state !== "active") return <><h1>출처 요청</h1><AccountPrompt actionLabel="로그인하고 출처 요청하기" state={state} next="/notices/requests" /><p>새 출처 요청과 현황은 인증 회원이 이용할 수 있습니다.</p></>;
    const access = await noticeAccess(client);
    if (!access.can_view_requests) return <><h1>출처 요청</h1><Message code="verification_required" /><Link href="/account/verification">회원 인증 상태·신청</Link></>;
    const data = await sourceRequests(client, params.page);
    return <><h1>출처 요청</h1><p>찾는 출처가 없으면 추가 지원을 요청해주세요. 요청자는 다른 회원에게 표시되지 않습니다.</p><Message code={params.message} />
      {access.can_manage && <p><Link href="/notices/manage">출처 요청·운영 관리</Link></p>}
      {access.can_request ? <section className={styles.panel}><h2>새 출처 요청</h2><p>참고 URL을 제출하면 운영자가 검토합니다. 제출한 URL에 자동 접근하지 않습니다.</p><PendingForm label="새 출처 요청"><input type="hidden" name="operation" value="request" />
        <label>출처 이름<input name="name" required maxLength={120} /><FieldError name="name"/></label><label>관련 URL<input name="url" type="text" inputMode="url" autoCapitalize="none" spellCheck={false} placeholder="www.example.com" required maxLength={2048} /><FieldError name="url"/></label><label>추가를 원하는 이유<textarea name="reason" required maxLength={1000} /><FieldError name="reason"/></label><label>참고사항 (선택)<textarea name="notes" maxLength={1000} /><FieldError name="notes"/></label><button type="submit">출처 요청하기</button></PendingForm></section> : <Message code="restricted" />}
      <section aria-label="출처 요청 현황">{data.requests.map(r => <article className={styles.card} key={r.request_id}><div className={styles.meta}>{requestStates[r.state]} · <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}</time>{r.own && <span>내 요청</span>}</div><h2>{r.name}</h2>{r.public_reason && <p className={styles.plain}>{r.public_reason}</p>}{r.source_id && <Link href={sourcePath(r.source_id)}>지원 출처·직접 구독하기</Link>}
        {r.own && r.reason && <p className={styles.plain}>{r.reason}</p>}{r.requester_cancelled && <p>요청자 취소가 기록되었습니다.</p>}
        {r.own && !r.requester_cancelled && ["reviewing", "planned"].includes(r.state) && <PendingForm label="내 출처 요청 취소"><input type="hidden" name="operation" value="cancel_request" /><input type="hidden" name="request_id" value={r.request_id} /><p>내 요청만 취소합니다. 운영자가 이미 결정한 지원 예정 상태는 유지됩니다.</p><button type="submit" data-variant="secondary">내 요청 취소</button></PendingForm>}</article>)}</section>
      {!data.requests.length && <p className={styles.empty}>아직 출처 요청이 없습니다.</p>}<Pagination path="/notices/requests" page={data.page} has_more={data.has_more} /></>;
  } catch (error) { return <><h1>출처 요청</h1><Message code={messageCode(error)} /><Link href="/notices/requests">다시 열기</Link></>; }
}

export const metadata = { title: "출처 요청 · AICHIVE" };
