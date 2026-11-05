import { pageAuth, authConfigured } from "../auth/context";
import { AuthError } from "../../auth/public";
import { catalogSemesters, findSemester, searchCourses } from "../../timetable/catalog";
import { readTimetable } from "../../timetable/persistence";
import { type SavedTimetable, validSemester } from "../../timetable/public";
import { TimetableEditor } from "./editor";
import styles from "./timetable.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "시간표 · AICHIVE" };

export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ year?: string; term?: string }> }) {
  const params = await searchParams, semesters = catalogSemesters();
  let semester: typeof semesters[number] | undefined = semesters[0];
  if (params.year || params.term) {
    try {
      const requested = validSemester(Number(params.year), params.term);
      semester = semesters.find(item => item.year === requested.year && item.term === requested.term);
    } catch { semester = undefined; }
  }
  if (!semester) return <main id="main-content" className={styles.shell}><h1>시간표</h1><p>아직 과목 정보가 없는 학기입니다.</p><a href="/timetable">저장된 학기 보기</a></main>;
  const courses = findSemester(semester)!.courses;
  let saved: SavedTimetable = { codes: [], version: 0 };
  let accountState: "guest" | "ready" | "unavailable" = "guest";
  if (authConfigured()) {
    try { saved = await readTimetable(await pageAuth(), semester); accountState = "ready"; }
    catch (error) { accountState = error instanceof AuthError && error.code !== "unavailable" ? "guest" : "unavailable"; }
  }
  return <main id="main-content" className={styles.shell}><TimetableEditor
    key={`${semester.year}:${semester.term}`} semester={semester} semesters={semesters}
    initialResults={searchCourses(semester, "", "", 1)} initialSaved={saved}
    initialSelected={courses.filter(course => saved.codes.includes(course.code))} accountState={accountState}
  /></main>;
}
