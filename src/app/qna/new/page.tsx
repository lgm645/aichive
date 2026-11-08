import { withListPage } from "../../list-page";
import { qnaPageContext } from "../context";
import { accountDraftScope } from "../../draft-scope";
import { qnaLimits } from "../../../qna/write";
import { Eligibility, Message } from "../shared";
import { defaultTimetableSemester } from "../../../timetable/live-catalog";
import { QuestionComposer } from "../question-composer";
import styles from "../qna.module.css";

async function NewQuestion({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const params = await searchParams;
  try {
    const { client, access } = await qnaPageContext();
    if (access !== "eligible") return <><h1>질문 작성</h1><Message code={params.message} /><Eligibility access={access} next="/qna/new" /></>;
    const limits = await qnaLimits(client);
    const draftScope = await accountDraftScope(client);
    return <><h1>질문 작성</h1><p className={styles.intro}>제목과 카테고리를 정하고, 궁금한 상황을 구체적으로 적어주세요.</p><Message code={params.message} />
      <QuestionComposer key={draftScope} draftScope={draftScope} titleMax={limits.title_max} bodyMax={limits.body_max} initialSemester={defaultTimetableSemester()} /></>;
  } catch { return <><h1>질문 작성</h1><Message code="unavailable" /></>; }
}

export const metadata = { title: "질문 작성 · AICHIVE" };

export default withListPage(NewQuestion);
