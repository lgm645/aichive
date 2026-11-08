import { ReadFailure } from "../../../../ui/read-failure";
import { withListPage } from "../../../list-page";
import { ResilientForm } from "../../../../ui/resilient-form";
import { listContext, withListContext } from "../../../../ui/list-context";
import { BackToList, ContextLink as Link } from "../../../../ui/navigation-context";
import { pageAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { SanctionError, sanctionLabels, sanctionPage } from "../../../../auth/sanctions";
import { sanctionAccess, sanctionDetail, type managerAction } from "../../../../admin/sanctions";
import { ActionSummary, Hidden, Pagination, SafeReasons, SanctionFrame } from "../../../account/sanctions/ui";
export const dynamic = "force-dynamic";
async function SanctionDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kind?: string; page?: string; message?: string; returnTo?: string }> }) {
  const { id } = await params, query = await searchParams;
  const listHref = listContext(query.returnTo, "/admin/account-sanctions");
  let retryHref: string | undefined;
  try {
    if (query.kind && query.kind !== "action") throw new SanctionError("invalid_input");
    if (query.page !== undefined && typeof query.page !== "string") throw new SanctionError("invalid_input");
    const kind = query.kind === "action" ? "action" : "case";
    const page = sanctionPage(query.page);
    const retryQuery = new URLSearchParams();
    if (kind === "action") retryQuery.set("kind", kind);
    if (query.page !== undefined) retryQuery.set("page", String(page));
    retryHref = withListContext(`/admin/account-sanctions/${encodeURIComponent(id)}${retryQuery.size ? "?" + retryQuery : ""}`, query.returnTo);
    const client = await pageAuth(); await requireAccount(client); const access = await sanctionAccess(client), detail = await sanctionDetail(client, id, kind, query.page);
    function form(operation: "warn" | "restrict" | "retract" | "release", reference: string) { return <ResilientForm confirmation="선택한 대상과 공개 사유를 확인해 주세요. 이 조치는 대상 회원의 이용 상태 또는 콘텐츠 공개 상태에 반영됩니다." action="/admin/account-sanctions/actions" method="post">
      <Hidden name="operation" value={operation} /><Hidden name="reference_id" value={reference} /><Hidden name="expected_version" value={detail.version} />
      <Hidden name="expected_grant_version" value={access.grant_version!} /><Hidden name="expected_actor_version" value={access.restriction_version!} />
      {(operation === "warn" || operation === "restrict") && <Hidden name="expected_referral_version" value={detail.referral_version!} />}<SafeReasons />
      <button type="submit">{sanctionLabels[operation]} 기록</button></ResilientForm>; }
    function record(a: ReturnType<typeof managerAction>) { return <article key={a.action_id}><ActionSummary action={a} /><p>내부 근거: {a.internal_reason ?? "기록 없음"}</p>
      {detail.eligible && a.operation === "warn" && !a.reversed && form("retract", a.action_id)}
      {detail.eligible && detail.restricted && detail.active_action_id === a.action_id && form("release", a.action_id)}</article>; }
    const extra = [detail.current_action, detail.selected_action].filter((a, i, all): a is ReturnType<typeof managerAction> => !!a && !detail.actions.some(x => x.action_id === a.action_id) && all.findIndex(x => x?.action_id === a.action_id) === i);
    return <SanctionFrame title="회원 경고·제한 사안" message={query.message}><BackToList fallback="/admin/account-sanctions" label="관리 목록"/>
      <p>현재 상태: {detail.restricted ? "커뮤니티 활동 제한 중" : "활동 제한 없음"}</p>
      {detail.context ? <p>공개 작성자: {detail.context.nickname} · <Link href={`/qna/${detail.context.question_id}${detail.context.kind === "answer" ? `#answer-${detail.context.id}` : ""}`}>공개 Q&A 확인</Link></p> : <p>현재 조회할 수 있는 공개 맥락이 없습니다.</p>}
      {!detail.eligible && <p>이 대상은 현재 조치할 수 없습니다. 본인·탈퇴·관리 권한 보유 계정에는 제재를 적용하지 않습니다.</p>}
      {detail.can_apply && detail.referral_id && <><h2>새 경고</h2><p>경고는 커뮤니티 이용 권한을 변경하지 않습니다.</p>{form("warn", detail.referral_id)}
        {!detail.restricted && <><h2>수동 활동 제한</h2><p>Q&A 참여, 신고, 새 공지 출처 요청 및 관리자 기능이 제한됩니다. 자동 해제 기한은 없습니다.</p>{form("restrict", detail.referral_id)}</>}</>}
      <h2>조치 이력</h2>{extra.map(record)}{detail.actions.map(record)}{!detail.actions.length && <p>기록된 조치가 없습니다.</p>}
      <Pagination path={`/admin/account-sanctions/${id}${kind === "action" ? "?kind=action" : ""}`} page={detail.page} more={detail.has_more} />
    </SanctionFrame>;
  } catch (error) { return <SanctionFrame title="회원 경고·제한 사안"><ReadFailure error={error} listHref={listHref} retryHref={retryHref}/></SanctionFrame>; }
}

export const metadata = { title: "회원 조치 상세 · AICHIVE" };

export default withListPage(SanctionDetailPage);
