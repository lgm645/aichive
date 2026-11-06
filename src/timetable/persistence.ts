import { type AccountClient, requireAccount } from "../auth/account";
import { courseCodes, type SavedTimetable, type Semester, validSemester } from "./public";

export class TimetableConflict extends Error {}
export function savedValue(value: unknown): SavedTimetable {
  const row = value as SavedTimetable;
  if (!row || !Number.isSafeInteger(row.version) || row.version < 0) throw new TypeError("Invalid saved timetable");
  return { codes: courseCodes(row.codes), version: row.version };
}
export async function readTimetable(client: AccountClient, semester: Semester): Promise<SavedTimetable> {
  await requireAccount(client);
  validSemester(semester.year, semester.term);
  const { data, error } = await client.rpc("get_my_timetable", { p_year: semester.year, p_term: semester.term });
  if (error) throw new Error("Timetable unavailable");
  return savedValue(data);
}
export async function saveTimetable(client: AccountClient, semester: Semester, codes: unknown, version: unknown): Promise<SavedTimetable> {
  await requireAccount(client);
  validSemester(semester.year, semester.term);
  if (!Number.isSafeInteger(version) || Number(version) < 0) throw new TypeError("Invalid version");
  const { data, error } = await client.rpc("save_my_timetable", {
    p_year: semester.year, p_term: semester.term, p_codes: courseCodes(codes), p_expected_version: version,
  });
  if (error?.code === "40001") throw new TimetableConflict("Timetable changed");
  if (error) throw new Error("Timetable save unavailable");
  return savedValue(data);
}
