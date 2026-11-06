import { type AccountClient, requireAccount } from "../auth/account";
import { courseCodes, timetableId, timetableName, type NamedTimetable, type SavedTimetable, type Semester, validSemester } from "./public";

export class TimetableConflict extends Error {}
export class TimetableError extends Error { constructor(public code: "not_found" | "duplicate_name" | "limit") { super(code); } }
function checkError(error: { code?: string } | null) {
  if (!error) return;
  if (error.code === "40001") throw new TimetableConflict("Timetable changed");
  if (error.code === "P0002") throw new TimetableError("not_found");
  if (error.code === "23505") throw new TimetableError("duplicate_name");
  if (error.code === "P4701") throw new TimetableError("limit");
  if (error.code === "22023" || error.code === "22P02") throw new TypeError("Invalid timetable input");
  throw new Error("Timetable unavailable");
}
export function namedValue(value: unknown): NamedTimetable {
  const row = value as NamedTimetable;
  if (!row || typeof row.updated_at !== "string" || !Number.isFinite(Date.parse(row.updated_at))) throw new TypeError("Invalid named timetable");
  return { ...savedValue(row), ...validSemester(row.year, row.term), id: timetableId(row.id), name: timetableName(row.name), updated_at: row.updated_at };
}
export async function listTimetables(client: AccountClient, semester: Semester): Promise<NamedTimetable[]> {
  await requireAccount(client); validSemester(semester.year, semester.term);
  const { data, error } = await client.rpc("list_my_timetables", { p_year: semester.year, p_term: semester.term });
  checkError(error);
  if (!Array.isArray(data) || data.length > 20) throw new TypeError("Invalid timetable list");
  const items = data.map(namedValue);
  if (new Set(items.map(item => item.id)).size !== items.length || items.some(item => item.year !== semester.year || item.term !== semester.term)) throw new TypeError("Invalid timetable list");
  return items;
}
export async function readNamedTimetable(client: AccountClient, id: unknown): Promise<NamedTimetable> {
  await requireAccount(client);
  const { data, error } = await client.rpc("get_my_named_timetable", { p_id: timetableId(id) });
  checkError(error); return namedValue(data);
}
export async function saveNamedTimetable(client: AccountClient, input: { id: unknown; year: unknown; term: unknown; name: unknown; codes: unknown; version: unknown }): Promise<NamedTimetable> {
  await requireAccount(client); const semester = validSemester(input.year, input.term);
  if (!Number.isSafeInteger(input.version) || Number(input.version) < 0) throw new TypeError("Invalid version");
  const { data, error } = await client.rpc("save_my_named_timetable", { p_id: input.id === null ? null : timetableId(input.id), p_year: semester.year, p_term: semester.term,
    p_name: timetableName(input.name), p_codes: courseCodes(input.codes), p_expected_version: input.version });
  checkError(error); return namedValue(data);
}
export async function deleteNamedTimetable(client: AccountClient, id: unknown, version: unknown): Promise<void> {
  await requireAccount(client);
  if (!Number.isSafeInteger(version) || Number(version) < 1) throw new TypeError("Invalid version");
  const { data, error } = await client.rpc("delete_my_named_timetable", { p_id: timetableId(id), p_expected_version: version });
  checkError(error); if (data !== true) throw new Error("Timetable deletion unavailable");
}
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
