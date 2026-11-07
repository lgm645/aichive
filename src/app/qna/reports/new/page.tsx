import { ResilientForm } from "../../../../ui/resilient-form";
import Link from "next/link";
import { pageAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { QnaError } from "../../../../qna/public";
import { questionDetail, answerDetail } from "../../../../qna/read";
import { reportReasons, reportingAccess, type ReportTarget, type ContextKind } from "../../../../qna/moderation";
import { publicId } from "../../../../qna/validation";
import styles from "../../qna.module.css";
import { Failure, Feedback, targetLabels } from "../ui";

export default async function NewReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  try {
    const client = await pageAuth(); await requireAccount(client); const access = await reportingAccess(client);
    if (!access.can_report) throw new QnaError("restricted");
    const target = query.target_kind, context = query.context_kind;
    if (typeof target !== "string" || !["question", "answer", "user"].includes(target) || typeof context !== "string" || !["question", "answer"].includes(context) || (target !== "user" && target !== context)) throw new QnaError("invalid_input");
    const contextId = publicId(query.context_id);
    const item = context === "question" ? (await questionDetail(client, contextId)).question : await answerDetail(client, contextId);
    const questionId = item.question_id;
    const link = `/qna/${questionId}${context === "answer" ? `#answer-${contextId}` : ""}`;
    return <><h1>{targetLabels[target as ReportTarget]} 신고</h1><p className={styles.intro}>로그인, 이메일 소유 확인, 활성 계정, 운영상 제한 없음이 신고 조건입니다. 학생 인증 여부와 관계없이 신고할 수 있습니다.</p><Feedback code={query.message} />
      <section className={styles.panel} aria-label="신고 대상의 공개 맥락"><h2>{context === "question" ? "질문 맥락" : "답변 맥락"}</h2>{"title" in item && <h3 className={styles.body}>{item.title}</h3>}<p className={styles.body}>공개 작성자: {item.author.nickname}</p><p className={styles.body}>{item.body}</p><Link href={link}>공개 맥락 확인</Link>
        {target === "user" && <p>이 공개 글의 작성자를 신고합니다. 자기 계정 신고는 허용되지 않습니다.</p>}</section>
      <p>자기 질문과 자기 답변도 신고할 수 있습니다. 새로운 맥락은 미처리 사건에 보충됩니다. 같은 내용을 재전송하면 추가 접수나 제한 횟수로 계산하지 않습니다.</p>
      <ResilientForm action="/qna/reports/actions" method="post" className={styles.form}>
        <input type="hidden" name="operation" value="report" /><input type="hidden" name="target_kind" value={target as ReportTarget} /><input type="hidden" name="context_kind" value={context as ContextKind} /><input type="hidden" name="context_id" value={contextId} />
        <label>신고 사유<select name="reason_code" required defaultValue="other">{Object.entries(reportReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>신고 내용 또는 보충 맥락<textarea name="explanation" required maxLength={2000} rows={6} aria-describedby="report-limit" /></label>
        <p id="report-limit" className={styles.muted}>2,000자 이내로 구체적인 맥락을 설명해 주세요. 신고와 보충 제출을 합산하여 10분 5건, 24시간 20건까지 제출할 수 있습니다.</p>
        <button type="submit">신고 또는 보충 내용 제출</button>
      </ResilientForm><p><Link href="/qna/reports">내 신고 접수 내역</Link></p></>;
  } catch (error) { return <><h1>Q&A 신고</h1><Failure error={error} /></>; }
}
