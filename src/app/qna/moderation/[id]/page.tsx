import { ReadFailure } from "../../../../ui/read-failure";
import { withListPage } from "../../../list-page";
import { ResilientForm } from "../../../../ui/resilient-form";
import { BackToList, ContextLink as Link } from "../../../../ui/navigation-context";
import { AdminFields } from "../../../admin-fields";
import { pageAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { QnaError } from "../../../../qna/public";
import { moderationCase, reportingAccess, reportReasons, type ModerationSnapshot, type ModeratorContent } from "../../../../qna/moderation";
import styles from "../../qna.module.css";
import { Feedback, Status, Time, targetLabels } from "../../reports/ui";
import { CaseForm } from "../forms";

function Snapshot({ item }: { item: ModerationSnapshot }) {
  return <>{item.title && <h3 className={styles.body}>{item.title}</h3>}{item.author_nickname && <p className={styles.body}>공개 작성자: {item.author_nickname}</p>}<p className={styles.body}>{item.body}</p>{item.source_description && <p className={styles.body}>출처 설명: {item.source_description}</p>}{item.experience_period && <p>경험 시기: {item.experience_period}</p>}
    {item.has_evidence && item.answer_id && <img className={styles.image} src={`/qna/evidence/${item.answer_id}?mode=moderator&revision=${item.revision_id}`} alt="관리자 검토용 해당 버전 근거 이미지" />}</>;
}
function Content({ item }: { item: ModeratorContent }) {
  return <article className={styles.panel}><h3>{item.answer_id ? "답변" : "질문"} 현재 내용 · {item.visibility === "visible" ? "공개" : item.visibility === "closing" ? "숨김 진행 중" : "숨김"}</h3><Snapshot item={item} />
    {item.history.length > 0 && <details><summary>이전 버전 {item.history.length}개 확인</summary>{item.history.map(revision => <section className={styles.panel} key={revision.revision_id}><h4>이전 버전</h4><Snapshot item={revision} /></section>)}</details>}
  </article>;
}
async function CasePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }> }) {
  const { id } = await params, query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); if (!(await reportingAccess(client)).is_moderator) throw new QnaError("forbidden");
    const item = await moderationCase(client, id);
    return <><h1>{targetLabels[item.target_kind]} 신고 사건</h1><Feedback code={query.message} /><p><BackToList fallback="/qna/moderation" label="검토 목록으로"/></p><div className={styles.meta}><Status value={item.status} /><Time value={item.submitted_at} /><span>신고자 계정: {item.reporter_lifecycle === "active" ? "활성" : "탈퇴"}</span><span>대상 계정: {item.target_lifecycle === "active" ? "활성" : "탈퇴"}</span></div>
      {item.target_kind === "user" && item.status === "escalated" && <p><Link href={`/admin/account-sanctions/${item.case_id}`}>회원 경고·제한 사안으로 이동</Link> · 전용 제재 관리 권한이 필요합니다.</p>}
      <h2>신고 및 보충 맥락</h2>{item.submissions.map(submission => <article className={styles.panel} key={submission.submission_id}><h3>{reportReasons[submission.reason_code]}</h3><Time value={submission.submitted_at} /><p className={styles.body}>{submission.explanation}</p><details><summary>접수 당시 공개 맥락</summary><Snapshot item={submission.context_snapshot} /></details></article>)}
      <h2>현재 내용과 이력</h2>{!item.context.available && <p>보존된 콘텐츠를 확인할 수 없습니다. 접수 당시 맥락과 기록을 검토해 주세요.</p>}{item.context.questions.map(content => <Content item={content} key={content.revision_id} />)}{item.context.answers.map(content => <Content item={content} key={content.revision_id} />)}
      <section className={styles.panel}><h2>검토 및 조치</h2>{item.pending_hide_id ? <ResilientForm confirmation="선택한 대상과 공개 사유를 확인해 주세요. 이 조치는 대상 회원의 이용 상태 또는 콘텐츠 공개 상태에 반영됩니다." action="/qna/moderation/actions" method="post" className={styles.form}><AdminFields context={item.management} /><input type="hidden" name="operation" value="finalize_hide" /><input type="hidden" name="case_id" value={item.case_id} /><input type="hidden" name="action_id" value={item.pending_hide_id} /><input type="hidden" name="expected_version" value={item.version} /><h3>숨김 처리 중 · 완료 대기</h3><p role="alert">일반 Q&A 화면과 AICHIVE의 새 이미지 요청은 제한됩니다. 이전 이미지 경로는 폐쇄가 확인될 때까지 원본을 제공할 수 있습니다.</p><p>현재·과거 버전의 이미지 전환과 이전 경로 폐쇄, 진행 중인 응답 종료가 모두 확인되어야 숨김이 완료됩니다. 변환에 실패했다면 담당 운영자가 재시도를 완료해야 합니다.</p><button type="submit">보안 처리 상태 다시 확인</button></ResilientForm> : <>
        {["pending", "escalated"].includes(item.status) && <CaseForm item={item} operation="review" label="검토 시작" />}
        {item.target_kind === "user" && ["pending", "reviewing"].includes(item.status) && <CaseForm item={item} operation="escalate" label="별도 검토로 이관" />}
        {["reviewing", "escalated"].includes(item.status) && <CaseForm item={item} operation="dismiss" label="신고 종결" />}
        {["reviewing", "action_taken"].includes(item.status) && item.target_kind !== "user" && item.target_visibility === "visible" && <CaseForm item={item} operation="hide" label="콘텐츠 숨김" />}
        {item.status === "action_taken" && item.restore_action_id && <CaseForm item={item} operation="restore" label="콘텐츠 복구" />}
        {item.status === "action_taken" && item.target_kind !== "user" && !item.restore_action_id && <p>이 사건에서 복구할 현재 숨김 조치가 없습니다. 최신 처리 이력을 확인해 주세요.</p>}
        {item.target_kind === "user" && <p>사용자 신고는 별도 검토로 이관합니다. 신고 수에 따른 계정 자동 제재는 실행하지 않습니다.</p>}
      </>}</section>
      <h2>관리자 처리 이력</h2>{item.audit.map(event => <article className={styles.panel} key={event.event_id}><p>{event.operation} · <Time value={event.occurred_at} /></p><Status value={event.status} />{event.safe_reason && <p className={styles.body}>공개 사유: {event.safe_reason}</p>}{event.internal_reason && <p className={styles.body}>관리자 내부 사유: {event.internal_reason}</p>}</article>)}</>;
  } catch (error) { return <><h1>Q&A 신고 사건</h1><ReadFailure error={error} listHref="/qna/moderation" retryHref={`/qna/moderation/${encodeURIComponent(id)}`} loginNext="/qna"/><BackToList fallback="/qna/moderation" label="검토하던 목록으로"/></>; }
}

export const metadata = { title: "Q&A 신고 사건 상세 · AICHIVE" };

export default withListPage(CasePage);
