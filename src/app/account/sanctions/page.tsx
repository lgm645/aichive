import { FieldError } from "../../../ui/form-feedback";
import { ResilientForm } from "../../../ui/resilient-form";
import Link from "next/link";
import { requireAccount } from "../../../auth/account";
import { mySanctions, type SanctionAction } from "../../../auth/sanctions";
import { sanctionAccess } from "../../../admin/sanctions";
import { pageAuth } from "../../auth/context";
import { ActionSummary, Hidden, Pagination, SanctionFrame, sanctionFailure } from "./ui";
export const dynamic = "force-dynamic";

function OwnerAction({ action }: { action: SanctionAction }) {
  return <article><ActionSummary action={action} />{["restrict", "legacy_observation"].includes(action.operation) && !action.appeal &&
    <ResilientForm action="/account/sanctions/actions" method="post"><Hidden name="operation" value="appeal" /><Hidden name="action_id" value={action.action_id} />
      <label>이 제한에 대한 이의제기<textarea name="explanation" required maxLength={2000} rows={4} /><FieldError name="explanation"/></label><small>각 제한 조치마다 한 번 접수할 수 있습니다. 이미 접수된 설명은 변경되지 않습니다.</small><button type="submit">이의제기 접수</button></ResilientForm>}</article>;
}
export default async function SanctionsPage({ searchParams }: { searchParams: Promise<{ page?: string; message?: string }> }) {
  const query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); const state = await mySanctions(client, query.page), access = await sanctionAccess(client);
    return <SanctionFrame title="내 경고·커뮤니티 활동 제한" message={query.message}>
      <p>{state.restricted ? "현재 커뮤니티 활동이 제한되어 있습니다." : "현재 커뮤니티 활동 제한은 없습니다."}</p>
      <p>경고만으로 활동이 제한되지는 않습니다. 제한 중에도 로그인, 공개 글 읽기, 내 프로필과 공지 구독 관리, 계정 복구·탈퇴 및 본인 이의제기를 할 수 있습니다.</p>
      {state.restricted && <p>Q&A 작성·수정·삭제, 답변 채택, 정보 상태·도움 평가, 신고와 보충 신고, 새 공지 출처 요청 및 관리자 기능은 이용할 수 없습니다.</p>}
      {state.current_action && <section aria-label="현재 제한"><h2>현재 제한 사유</h2><OwnerAction action={state.current_action} /></section>}
      {state.restricted && !state.current_action && <p>현재 제한에 연결된 조치 기록을 확인할 수 없습니다. 기존 운영 문의 경로로 확인을 요청해 주세요.</p>}
      <h2>경고·제한 이력</h2>{state.actions.filter(a => a.action_id !== state.current_action?.action_id).map(a => <OwnerAction key={a.action_id} action={a} />)}
      {!state.actions.length && <p>기록된 조치가 없습니다.</p>}<Pagination path="/account/sanctions" page={state.page} more={state.has_more} />
      <p><Link href="/qna/my-actions">내 게시물 조치 재검토</Link></p>{access.can_manage && <p><Link href="/admin/account-sanctions">회원 경고·제한 관리</Link></p>}
    </SanctionFrame>;
  } catch (error) { return <SanctionFrame title="내 경고·커뮤니티 활동 제한" message={sanctionFailure(error)}><Link href="/login?next=/account/sanctions">로그인</Link></SanctionFrame>; }
}

export const metadata = { title: "내 경고와 제한 · AICHIVE" };
