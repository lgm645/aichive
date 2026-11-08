import { FieldError } from "../../../ui/form-feedback";
import { ResilientForm } from "../../../ui/resilient-form";
import Link from "next/link";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { myModerationActions } from "../../../qna/moderation";
import styles from "../qna.module.css";
import { Failure, Feedback, Status, Time, targetLabels } from "../reports/ui";

export default async function MyActionsPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); const actions = await myModerationActions(client);
    return <><h1>본인 조치 및 재검토 요청</h1><p className={styles.intro}>자신에게 적용된 조치의 종류, 시각과 공개 사유를 확인할 수 있습니다. 활성 계정은 학생 인증 취소나 운영상 제한 상태에서도 본인 조치의 재검토를 요청할 수 있습니다.</p><Feedback code={query.message} />
      {actions.length ? actions.map(action => <article className={styles.panel} id={`action-${action.action_id}`} key={action.action_id}>
        <h2>{targetLabels[action.target_kind]} {action.operation === "hide" ? "숨김" : "복구"}</h2><p><Time value={action.occurred_at} /></p><p className={styles.body}>공개 사유: {action.safe_reason}</p>
        {action.reconsideration && <section aria-label="재검토 접수"><h3>재검토 요청</h3><p><Status value={action.reconsideration.status} /> <Time value={action.reconsideration.submitted_at} /></p>{action.reconsideration.safe_reason && <p className={styles.body}>{action.reconsideration.safe_reason}</p>}</section>}
        {!action.reconsideration && <ResilientForm action="/qna/my-actions/actions" method="post" className={styles.form}>
          <input type="hidden" name="operation" value="reconsider" /><input type="hidden" name="action_id" value={action.action_id} />
          <label>재검토 요청 내용<textarea name="explanation" required maxLength={2000} rows={5} /><FieldError name="explanation"/></label><p className={styles.muted}>2,000자 이내로 작성해 주세요. 재검토 요청은 새로운 신고와 별도로 처리합니다.</p><button type="submit">본인 조치 재검토 요청</button>
        </ResilientForm>}
      </article>) : <p className={styles.empty}>본인에게 적용된 조치가 없습니다.</p>}<p><Link href="/qna/reports">내 신고 접수 내역</Link></p></>;
  } catch (error) { return <><h1>본인 조치 및 재검토 요청</h1><Failure error={error} /></>; }
}

export const metadata = { title: "내 글 조치 내역 · AICHIVE" };
