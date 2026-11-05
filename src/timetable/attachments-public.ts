import { courseCodes, timetableId, timetableName, validSemester, type Course, type Semester } from "./public";
import { blockFields, normalizeAppearance, type TimetableAppearance } from "./appearance";

export interface TimetableSnapshot extends Semester { name: string; courses: Course[]; appearance: TimetableAppearance; attached_at: string; }
export interface TimetableAttachment { id: string; snapshot: TimetableSnapshot; }
export interface PreparedTimetableAttachment extends TimetableAttachment { expires_at: string; }
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Invalid timetable snapshot");
  return value as Record<string, unknown>;
}
export function attachmentAppearance(value: unknown): TimetableAppearance {
  const row = object(value);
  if (Object.keys(row).some(key => !["fields", "fontSize", "colorSeed"].includes(key)) || !Array.isArray(row.fields)
    || !row.fields.length || row.fields.length > 6 || new Set(row.fields).size !== row.fields.length
    || row.fields.some(field => typeof field !== "string" || !Object.hasOwn(blockFields, field))
    || !Number.isInteger(row.fontSize) || Number(row.fontSize) < 10 || Number(row.fontSize) > 20
    || !Number.isInteger(row.colorSeed) || Number(row.colorSeed) < 0 || Number(row.colorSeed) > 0xffffffff) throw new TypeError("Invalid appearance");
  return normalizeAppearance(row);
}
export function snapshotCourse(value: unknown): Course {
  const row = object(value);
  const text = (key: string) => { if (typeof row[key] !== "string" || row[key].length > 5000) throw new TypeError("Invalid course text"); return row[key] as string; };
  const code = courseCodes([row.code])[0], name = text("name");
  if (!name || name.length > 300 || typeof row.credits !== "number" || !Number.isFinite(row.credits) || row.credits < 0 || row.credits > 30 || !Array.isArray(row.meetings) || row.meetings.length > 100) throw new TypeError("Invalid snapshot course");
  const meetings = row.meetings.map(value => {
    const meeting = object(value), day = Number(meeting.day), start = Number(meeting.start), end = Number(meeting.end);
    if (Object.keys(meeting).some(key => !["day", "start", "end"].includes(key)) || ![meeting.day, meeting.start, meeting.end].every(value => typeof value === "number" && Number.isInteger(value)) || day < 0 || day > 6 || start < 0 || end > 1440 || start >= end) throw new TypeError("Invalid snapshot meeting");
    return { day, start, end };
  });
  return { code, name, credits: row.credits, instructor: text("instructor"), department: text("department"), category: text("category"), location: text("location"), rawTime: text("rawTime"), meetings };
}
export function attachmentValue(value: unknown): TimetableAttachment {
  const row = object(value), snapshot = object(row.snapshot);
  if (!Array.isArray(snapshot.courses) || !snapshot.courses.length || snapshot.courses.length > 40 || typeof snapshot.attached_at !== "string" || !Number.isFinite(Date.parse(snapshot.attached_at))) throw new TypeError("Invalid attachment");
  const courses = snapshot.courses.map(snapshotCourse); courseCodes(courses.map(course => course.code));
  return { id: timetableId(row.id), snapshot: { ...validSemester(snapshot.year, snapshot.term), name: timetableName(snapshot.name), courses, appearance: attachmentAppearance(snapshot.appearance), attached_at: snapshot.attached_at } };
}
export function preparedAttachmentValue(value: unknown): PreparedTimetableAttachment {
  const row = object(value);
  if (typeof row.expires_at !== "string" || !Number.isFinite(Date.parse(row.expires_at))) throw new TypeError("Invalid attachment expiry");
  return { ...attachmentValue(row), expires_at: row.expires_at };
}
export function questionTimetableIds(value: unknown): string[] {
  if (value === undefined || value === null || value === "") return [];
  let ids: unknown = value;
  if (typeof value === "string") {
    if (value.length > 256) throw new TypeError("Too many timetable attachments");
    try { ids = JSON.parse(value); } catch { throw new TypeError("Invalid timetable attachments"); }
  }
  if (!Array.isArray(ids) || ids.length > 3) throw new TypeError("Too many timetable attachments");
  const result = ids.map(timetableId);
  if (new Set(result).size !== result.length) throw new TypeError("Duplicate timetable attachment");
  return result;
}
