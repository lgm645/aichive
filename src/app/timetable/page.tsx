import { pageAuth, authConfigured } from "../auth/context";
import { accountDraftScope } from "../draft-scope";
import { timetableEditorData } from "../../timetable/server";
import { validSemester } from "../../timetable/public";
import { TimetableWorkspace } from "../../timetable/client";
import styles from "../../timetable/ui/timetable.module.css";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
export const metadata = { title: "시간표 · AICHIVE" };
export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ year?: string; term?: string; id?: string }> }) {
  try {
    const params = await searchParams;
    const semester = params.year || params.term ? validSemester(Number(params.year), params.term) : undefined;
    const client = authConfigured() ? await pageAuth() : null;
    const data = await timetableEditorData(client, semester, params.id);
    data.draftScope = data.accountState === "ready" && client ? await accountDraftScope(client) : data.accountState === "guest" ? "guest" : undefined;
    return <main id="main-content"><TimetableWorkspace key={data.draftScope ?? data.accountState} initialData={data} /></main>;
  } catch { return <main id="main-content" className={styles.shell}><h1>시간표</h1><p>과목 정보가 없거나 시간표를 불러올 수 없습니다.</p><a href="/timetable">다시 불러오기</a></main>; }
}
