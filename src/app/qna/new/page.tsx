import { qnaPageContext } from "../context";
import { qnaLimits } from "../../../qna/write";
import { Eligibility, Message } from "../shared";
import { timetableEditorData } from "../../../timetable/server";
import { QuestionComposer } from "../question-composer";
import styles from "../qna.module.css";

export default async function NewQuestion({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const params = await searchParams;
  try {
    const { client, access } = await qnaPageContext();
    if (access !== "eligible") return <><h1>질문 작성</h1><Message code={params.message} /><Eligibility access={access} next="/qna/new" /></>;
    const [limits, timetables] = await Promise.all([qnaLimits(client), timetableEditorData(client)]);
    return <><h1>질문 작성</h1><p className={styles.intro}>제목과 카테고리를 정하고, 궁금한 상황을 구체적으로 적어주세요.</p><Message code={params.message} />
      <QuestionComposer titleMax={limits.title_max} bodyMax={limits.body_max} initialTimetables={timetables} /></>;
  } catch { return <><h1>질문 작성</h1><Message code="unavailable" /></>; }
}
