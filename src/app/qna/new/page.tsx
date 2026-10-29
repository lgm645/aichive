import { qnaPageContext } from "../context";
import { qnaLimits } from "../../../qna/write";
import { categories } from "../../../qna/public";
import { Eligibility, Message } from "../shared";
import styles from "../qna.module.css";

export default async function NewQuestion({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const params = await searchParams;
  try {
    const { client, access } = await qnaPageContext();
    if (access !== "eligible") return <><h1>질문 작성</h1><Message code={params.message} /><Eligibility access={access} next="/qna/new" /></>;
    const limits = await qnaLimits(client);
    return <><h1>질문 작성</h1><p className={styles.intro}>제목과 카테고리를 정하고, 궁금한 상황을 구체적으로 적어주세요.</p><Message code={params.message} />
      <form method="post" action="/qna/actions" className={`${styles.form} ${styles.panel}`}><input type="hidden" name="operation" value="question" />
        <label>카테고리<select name="category" required defaultValue=""><option value="" disabled>선택해주세요</option>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>제목<input name="title" required maxLength={limits.title_max} placeholder="무엇이 궁금한가요?" /><small className={styles.muted}>최대 {limits.title_max}자</small></label>
        <label>본문<textarea name="body" required maxLength={limits.body_max} rows={12} /><small className={styles.muted}>최대 {limits.body_max}자. 입력한 글은 일반 텍스트로 표시됩니다.</small></label>
        <p className={styles.muted}>질문과 수정 전 내용은 공개 기록으로 보존됩니다. 첫 답변이 등록되면 질문을 수정하거나 직접 삭제할 수 없습니다. 개인정보를 적지 않도록 확인해주세요.</p><button type="submit">질문 등록</button>
      </form></>;
  } catch { return <><h1>질문 작성</h1><Message code="unavailable" /></>; }
}
