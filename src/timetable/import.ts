import { load } from "cheerio";
import { type Course, type CourseCatalog, type Meeting, type Semester, type SemesterCourses, termLabels, termOrder, weekdays } from "./public";

export function normalizeCourseNotes(value: string): string {
  const $ = load(value, null, false);
  $("br").replaceWith("\n");
  $("script,style").remove();
  return $.root().text().replace(/[\t ]+/g, " ").replace(/\n\s*\n/g, "\n").trim();
}

export function parseActualTime(raw: string): Meeting[] {
  if (!raw.trim()) return [];
  const meetings: Meeting[] = [];
  for (const segment of raw.split(",")) {
    const match = segment.trim().match(/^([월화수목금토일])\s*(\d{1,2}):(\d{2})\s*~\s*(\d{1,2}):(\d{2})$/);
    if (!match) return [];
    const [, day, sh, sm, eh, em] = match;
    const start = Number(sh) * 60 + Number(sm), end = Number(eh) * 60 + Number(em);
    if (Number(sm) > 59 || Number(em) > 59 || start < 0 || end > 1440 || start >= end) return [];
    meetings.push({ day: weekdays.indexOf(day), start, end });
  }
  return meetings;
}

export function importKnuHtml(html: string, semester: Semester, importedAt = new Date().toISOString()): SemesterCourses {
  const $ = load(html), courses = new Map<string, Course>();
  for (const row of $("#grid01_body_table tbody tr").toArray()) {
    const fields = $(row).children("td").toArray().map(cell => $(cell).text().replace(/\s+/g, " ").trim());
    if (!fields.some(Boolean)) continue;
    if (fields.length < 17 || !fields[7]) throw new TypeError("Incomplete KNU course row");
    if (Number(fields[1]) !== semester.year || fields[2] !== termLabels[semester.term]) throw new TypeError("HTML semester does not match the requested semester");
    if (!/^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$/.test(fields[7]) || !fields[8]
      || !Number.isFinite(Number(fields[9])) || Number(fields[9]) < 0 || Number(fields[9]) > 30) throw new TypeError("Invalid course row");
    const course: Course = {
      code: fields[7], name: fields[8], credits: Number(fields[9]), instructor: fields[12],
      department: fields[6], category: fields[4], rawTime: fields[14],
      location: [fields[15], fields[16]].filter(Boolean).join(" "), meetings: parseActualTime(fields[14]),
      grade: fields[3], university: fields[5], sourceOrder: courses.size,
    };
    const prior = courses.get(course.code);
    if (prior && JSON.stringify({ ...prior, sourceOrder: 0 }) !== JSON.stringify({ ...course, sourceOrder: 0 })) throw new TypeError("Conflicting duplicate section");
    if (!prior) courses.set(course.code, course);
  }
  if (!courses.size) throw new TypeError("No KNU course rows found. Supply a rendered course table.");
  return { ...semester, importedAt, sourceUrl: "https://knuin.knu.ac.kr/public/stddm/lectPlnInqr.knu", coverage: "partial", courses: [...courses.values()].sort((a, b) => a.code.localeCompare(b.code)) };
}

export function mergeCatalog(catalog: CourseCatalog, incoming: SemesterCourses): CourseCatalog {
  const prior = catalog.semesters.find(item => item.year === incoming.year && item.term === incoming.term);
  const courses = new Map(prior?.courses.map(course => [course.code, course]));
  for (const course of incoming.courses) courses.set(course.code, { ...courses.get(course.code), ...course });
  const merged = { ...prior, ...incoming, courses: [...courses.values()].sort((a, b) => a.code.localeCompare(b.code)) };
  return { version: 1, semesters: [...catalog.semesters.filter(item => item !== prior), merged].sort((a, b) => b.year - a.year || termOrder.indexOf(b.term) - termOrder.indexOf(a.term)) };
}

export const knuTermCodes: Record<string, string> = {
  "1": "CMBS001400001", summer: "CMBS001400004", "2": "CMBS001400002", winter: "CMBS001400003",
};

export function importKnuResponse(payload: unknown, semester: Semester, importedAt = new Date().toISOString()): SemesterCourses {
  const response = payload as { success?: boolean; data?: Record<string, unknown>[] };
  if (response?.success !== true || !Array.isArray(response.data) || !response.data.length) throw new TypeError("Invalid or empty KNU course response");
  const courses = new Map<string, Course>();
  for (const [sourceOrder, row] of response.data.entries()) {
    const code = String(row.crseNo ?? "");
    if (Number(row.estblYear) !== semester.year || row.estblSmstrSctcd !== knuTermCodes[semester.term]
      || !/^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$/.test(code) || typeof row.sbjetNm !== "string" || !row.sbjetNm.trim()
      || !Number.isFinite(Number(row.crdit)) || Number(row.crdit) < 0 || Number(row.crdit) > 30
      || row.paging === true) throw new TypeError("Invalid KNU course row or paginated response");
    const rawTime = String(row.lssnsRealTimeInfo ?? "");
    const course: Course = {
      code, name: row.sbjetNm.trim(), credits: Number(row.crdit), instructor: String(row.totalPrfssNm ?? ""),
      department: String(row.estblDprtnNm ?? ""), category: String(row.sbjetSctnm ?? ""),
      location: [row.lctrmInfo, row.rmnmCd].filter(Boolean).join(" "), rawTime, meetings: parseActualTime(rawTime),
      grade: String(row.estblGrade ?? "*"), university: String(row.estblUnivNm ?? ""), departmentCode: String(row.estblDprtnCd ?? ""),
      lectureHours: numericValue(row.thryTime), practiceHours: numericValue(row.prctsTime),
      capacity: numericValue(row.attlcPrscpCnt), enrolled: numericValue(row.appcrCnt), notes: normalizeCourseNotes(String(row.rmrk ?? "")), sourceOrder,
    };
    const prior = courses.get(code);
    if (prior && JSON.stringify({ ...prior, sourceOrder: 0 }) !== JSON.stringify({ ...course, sourceOrder: 0 })) throw new TypeError("Conflicting KNU section code");
    if (!prior) courses.set(code, course);
  }
  return { ...semester, importedAt, sourceUrl: "https://knuin.knu.ac.kr/public/stddm/lectPlnInqr.knu", coverage: "complete", courses: [...courses.values()].sort((a, b) => a.code.localeCompare(b.code)) };
}

function numericValue(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0) throw new TypeError("Invalid numeric course field");
  return result;
}
