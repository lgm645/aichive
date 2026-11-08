import { courseCodes, type Course } from "./public";
import { snapshotCourse } from "./attachments-public";
export interface TimetableDraft { name: string; selected: Course[]; unknownCodes: string[]; }
export function isTimetableDraft(value: unknown): value is TimetableDraft {
  try {
    if (!value || typeof value !== "object") return false;
    const row = value as TimetableDraft;
    if (typeof row.name !== "string" || row.name.length > 80) return false;
    if (!Array.isArray(row.selected) || row.selected.length > 40) return false;
    const courses = row.selected.map(snapshotCourse);
    courseCodes([...courses.map(course => course.code), ...courseCodes(row.unknownCodes)]);
    return true;
  } catch { return false; }
}

