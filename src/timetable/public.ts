export const termLabels = {
  "1": "1학기", summer: "계절학기(하계)", "summer-bridge": "디딤돌학기(하계)",
  "2": "2학기", winter: "계절학기(동계)", "winter-bridge": "디딤돌학기(동계)",
} as const;
export type Term = keyof typeof termLabels;
export const termOrder: Term[] = ["1", "summer", "summer-bridge", "2", "winter", "winter-bridge"];
export interface Semester { year: number; term: Term; }
export interface Meeting { day: number; start: number; end: number; }
export interface Course {
  code: string;
  name: string;
  instructor: string;
  department: string;
  category: string;
  credits: number;
  location: string;
  rawTime: string;
  meetings: Meeting[];
  grade?: string;
  university?: string;
  departmentCode?: string;
  lectureHours?: number | null;
  practiceHours?: number | null;
  capacity?: number | null;
  enrolled?: number | null;
  notes?: string;
  sourceOrder?: number;
  scopeIds?: string[];
}
export interface ScopeNode { id: string; label: string; children?: ScopeNode[]; }
export interface SemesterCourses extends Semester {
  sourceUrl: string;
  importedAt: string;
  coverage: "partial" | "complete";
  courses: Course[];
  scopes?: ScopeNode[];
  filtersImportedAt?: string;
}
export interface CourseCatalog { version: 1; semesters: SemesterCourses[]; }
export interface SavedTimetable { codes: string[]; version: number; }
export interface NamedTimetable extends SavedTimetable, Semester { id: string; name: string; updated_at: string; }
export function timetableName(value: unknown): string {
  if (typeof value !== "string" || value.length > 200 || /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/u.test(value)) throw new TypeError("Invalid timetable name");
  const name = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (!name || Array.from(name).length > 40) throw new TypeError("Invalid timetable name");
  return name;
}
export function timetableId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) throw new TypeError("Invalid timetable identifier");
  return value.toLowerCase();
}
export const weekdays = ["월", "화", "수", "목", "금", "토", "일"];
export function semesterKey(value: Semester): string { return `${value.year}:${value.term}`; }
export function semesterLabel(value: Semester): string { return `${value.year}년 ${termLabels[value.term]}`; }
export function validSemester(year: unknown, term: unknown): Semester {
  if (!Number.isInteger(year) || Number(year) < 2000 || Number(year) > 2100
    || typeof term !== "string" || !Object.hasOwn(termLabels, term)) throw new TypeError("Invalid semester");
  return { year: Number(year), term: term as Term };
}
export function clock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
export function overlaps(a: Course, b: Course): boolean {
  return a.meetings.some(left => b.meetings.some(right => left.day === right.day && left.start < right.end && right.start < left.end));
}
export function courseCodes(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 40
    || value.some(code => typeof code !== "string" || !/^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$/.test(code))
    || new Set(value).size !== value.length) throw new TypeError("Invalid course selection");
  return [...value].sort();
}
