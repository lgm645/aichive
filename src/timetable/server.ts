import "server-only";
import type { AccountClient } from "../auth/account";
import { AuthError } from "../auth/public";
import { catalogSemesters, findSemester, searchCourses } from "./catalog";
import { listTimetables, readNamedTimetable, TimetableConflict, TimetableError } from "./persistence";
import { attachmentAppearance, preparedAttachmentValue, snapshotCourse } from "./attachments-public";
import type { Semester } from "./public";
import type { TimetableEditorData } from "./contracts";

export async function timetableEditorData(client: AccountClient | null, requested?: Semester, selectedId?: string): Promise<TimetableEditorData> {
  const semesters = catalogSemesters();
  const semester = requested ? semesters.find(item => item.year === requested.year && item.term === requested.term) : semesters[0];
  if (!semester) throw new TypeError("Semester unavailable");
  let initialTimetables: TimetableEditorData["initialTimetables"] = [], accountState: TimetableEditorData["accountState"] = "guest";
  if (client) {
    try { initialTimetables = await listTimetables(client, semester); accountState = "ready"; }
    catch (error) { accountState = error instanceof AuthError && error.code !== "unavailable" ? "guest" : "unavailable"; }
  }
  const initialSaved = initialTimetables.find(item => item.id === selectedId) ?? initialTimetables[0] ?? null;
  return { semester, semesters, initialTimetables, initialSaved, accountState, initialResults: searchCourses(semester),
    initialSelected: findSemester(semester)!.courses.filter(course => initialSaved?.codes.includes(course.code)) };
}
export async function prepareTimetableAttachment(client: AccountClient, input: { id: unknown; version: unknown; appearance: unknown }) {
  const saved = await readNamedTimetable(client, input.id);
  if (!Number.isSafeInteger(input.version) || Number(input.version) < 1) throw new TypeError("Invalid timetable version");
  if (saved.version !== input.version) throw new TimetableConflict();
  const catalog = findSemester(saved);
  const courses = saved.codes.map(code => { const course = catalog?.courses.find(item => item.code === code); if (!course) throw new TypeError("Course unavailable"); return snapshotCourse(course); });
  if (!courses.length) throw new TypeError("Empty timetable");
  const { data, error } = await client.rpc("prepare_my_timetable_attachment", { p_id: saved.id, p_expected_version: saved.version, p_courses: courses, p_appearance: attachmentAppearance(input.appearance) });
  if (error?.code === "40001") throw new TimetableConflict();
  if (error?.code === "P0002") throw new TimetableError("not_found");
  if (error?.code === "P4701") throw new TimetableError("limit");
  if (error) throw new Error("Attachment unavailable");
  return preparedAttachmentValue(data);
}
