import { FieldError } from "../../../ui/form-feedback";
import { ResilientForm } from "../../../ui/resilient-form";
import { AdminFields } from "../../admin-fields";
import type { AdminContext } from "../../../auth/admin-freshness";
import type { ModerationCase, ReconsiderationItem } from "../../../qna/moderation";
import styles from "../qna.module.css";

export function CaseForm({ item, operation, label }: { item: ModerationCase; operation: "review" | "escalate" | "dismiss" | "hide" | "restore"; label: string }) {
  const requiresReason = ["dismiss", "hide", "restore"].includes(operation);
  return <ResilientForm confirmation={`${label} 작업을 진행할까요? ${requiresReason ? "대상 콘텐츠와 작성자에게 표시할 공개 사유를 확인해 주세요." : "신고 사건의 검토 상태가 변경됩니다."}`} action="/qna/moderation/actions" method="post" className={styles.form} aria-label={label}><AdminFields context={item.management} />
    <input type="hidden" name="operation" value={operation} /><input type="hidden" name="case_id" value={item.case_id} /><input type="hidden" name="expected_version" value={item.version} />
    {["hide", "restore"].includes(operation) && <input type="hidden" name="expected_visibility_version" value={item.target_visibility_version ?? ""} />}
    {operation === "restore" && <input type="hidden" name="hide_action_id" value={item.restore_action_id ?? ""} />}
    {requiresReason && <label>작성자에게 표시할 안전한 공개 사유<textarea name="safe_reason" required maxLength={500} rows={3} /><FieldError name="safe_reason"/></label>}
    <label>관리자 내부 메모<textarea name="internal_reason" maxLength={2000} rows={3} /><FieldError name="internal_reason"/></label>
    <p className={styles.muted}>내부 메모는 신고자나 작성자에게 표시하지 않습니다. 공개 사유에 신고자 신원이나 개인정보를 포함하지 마세요.</p><button type="submit">{label}</button>
  </ResilientForm>;
}
export function RecourseForm({ item, operation, management }: { management: AdminContext; item: ReconsiderationItem; operation: "review_reconsideration" | "close_reconsideration" }) {
  return <ResilientForm confirmation="재검토 요청의 처리 상태를 변경할까요? 재검토 종결만으로 기존 콘텐츠 조치가 해제되지는 않습니다." action="/qna/moderation/actions" method="post" className={styles.form}><AdminFields context={management} />
    <input type="hidden" name="operation" value={operation} /><input type="hidden" name="request_id" value={item.request_id} /><input type="hidden" name="expected_version" value={item.version} />
    {operation === "close_reconsideration" && <label>요청자에게 표시할 안전한 공개 사유<textarea name="safe_reason" required maxLength={500} rows={3} /><FieldError name="safe_reason"/></label>}
    <label>관리자 내부 메모<textarea name="internal_reason" maxLength={2000} rows={3} /><FieldError name="internal_reason"/></label><button type="submit">{operation === "review_reconsideration" ? "재검토 시작" : "재검토 결과 전달 및 종결"}</button>
  </ResilientForm>;
}
