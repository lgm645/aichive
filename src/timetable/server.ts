import "server-only";
import type { AccountClient } from "../auth/account";
import { AuthError } from "../auth/public";
import { catalogSemesters } from "./catalog";
import { lookupSavedCourses, lookupTimetableCourses } from "./live-catalog";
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
  const initialResults = await lookupTimetableCourses(semester, undefined, 1, initialSaved?.codes);
  return { semester, semesters, initialTimetables, initialSaved, accountState, initialResults,
    initialSelected: initialResults.selectedCourses };
}
export async function prepareTimetableAttachment(client: AccountClient, input: { id: unknown; version: unknown; appearance: unknown }) {
  const saved = await readNamedTimetable(client, input.id);
  if (!Number.isSafeInteger(input.version) || Number(input.version) < 1) throw new TypeError("Invalid timetable version");
  if (saved.version !== input.version) throw new TimetableConflict();
  if (!saved.codes.length) throw new TypeError("Empty timetable");
  const selection = await lookupSavedCourses(saved, saved.codes);
  if (selection.courses.length !== saved.codes.length) throw new TimetableError("not_found");
  const args = { p_id: saved.id, p_expected_version: saved.version, p_appearance: attachmentAppearance(input.appearance) };
  const { data, error } = selection.live
    ? await client.rpc("prepare_my_live_timetable_attachment", args)
    : await client.rpc("prepare_my_timetable_attachment", { ...args, p_courses: selection.courses.map(snapshotCourse) });
  if (error?.code === "40001") throw new TimetableConflict();
  if (error?.code === "P0002") throw new TimetableError("not_found");
  if (error?.code === "P4701") throw new TimetableError("limit");
  if (error) throw new Error("Attachment unavailable");
  return preparedAttachmentValue(data);
}
