import "server-only";
import { catalogRpc } from "../platform/timetable/database";
import { fetchSchoolRows, SchoolCatalogError } from "../platform/timetable/school";
import { catalogSemesters, findSemester, searchCourses } from "./catalog";
import { createCatalogRefresh, type CatalogStore } from "./catalog-refresh";
import type { CatalogFreshness, LiveCourseResults } from "./contracts";
import { importKnuResponse } from "./import";
import type { Course, Semester } from "./public";
import { schoolDepartmentQuery } from "./school-query";
import { emptyFilters, filterCourses, findScope, type CourseFilters } from "./search";

function key(semester: Semester, scope: string) {
  return { p_year: semester.year, p_term: semester.term, p_scope: scope };
}

const store: CatalogStore = {
  read: (semester, scope) => catalogRpc("get_course_catalog_cache", key(semester, scope)),
  claim: (semester, scope) => catalogRpc("claim_course_catalog_refresh", { ...key(semester, scope), p_secret: process.env.TIMETABLE_PUBLISHER_SECRET }),
  admit: token => catalogRpc("admit_course_catalog_request", { p_token: token, p_secret: process.env.TIMETABLE_PUBLISHER_SECRET }),
  publish: (token, courses) => catalogRpc("publish_course_catalog", { p_token: token, p_secret: process.env.TIMETABLE_PUBLISHER_SECRET, p_courses: courses }, 15_000),
  fail: (token, error) => catalogRpc("fail_course_catalog_refresh", { p_token: token, p_secret: process.env.TIMETABLE_PUBLISHER_SECRET, p_error: error }),
};
const lookup = createCatalogRefresh(store, async (semester, query, signal) => {
  const payload = await fetchSchoolRows(query, signal);
  if (!payload.data.length) return [];
  try {
    if (payload.data.some(row => row?.paging !== false || row.pageNum !== 1)) throw new TypeError("Incomplete response");
    return importKnuResponse(payload, semester).courses.sort((a, b) => (a.sourceOrder ?? 0) - (b.sourceOrder ?? 0));
  } catch { throw new SchoolCatalogError("invalid"); }
});

async function catalogFor(semester: Semester, scope: string) {
  const snapshot = findSemester(semester);
  if (!snapshot || (scope && !findScope(snapshot.scopes ?? [], scope))) throw new TypeError("Unknown catalog query");
  const cache = await lookup(semester, scope, Boolean(process.env.TIMETABLE_PUBLISHER_SECRET),
    scope ? undefined : {
      bootstrapCourses: snapshot.courses,
      departmentQuery: code => schoolDepartmentQuery(semester, snapshot.scopes ?? [], code),
    }).catch(() => null);
  const freshness: CatalogFreshness = {
    status: cache?.status === "refreshing" ? "refreshing" : cache?.courses ? cache.status : "snapshot",
    checkedAt: cache?.checked_at ?? snapshot.importedAt,
  };
  return { snapshot, live: cache?.courses ?? null, freshness };
}

export function defaultTimetableSemester(): Semester {
  const semester = catalogSemesters()[0];
  if (!semester) throw new TypeError("Semester unavailable");
  return { year: semester.year, term: semester.term };
}

async function liveSelection(semester: Semester, codes: string[], current: Course[]) {
  const selected = current.filter(course => codes.includes(course.code));
  const missing = codes.filter(code => !selected.some(course => course.code === code));
  if (!missing.length) return selected;
  const other = await catalogRpc<Course[]>("get_selected_catalog_courses", {
    p_year: semester.year, p_term: semester.term, p_codes: missing,
  }).catch(() => []);
  return [...selected, ...other];
}

export async function lookupTimetableCourses(
  semester: Semester, filters: CourseFilters = emptyFilters(), page = 1, codes: string[] = [],
): Promise<LiveCourseResults> {
  const { snapshot, live, freshness } = await catalogFor(semester, filters.scope);
  const authoritativeSelection = !filters.scope && live !== null;
  const selectedCourses = await liveSelection(semester, codes, live ?? []);
  if (live === null && !filters.scope) {
    const missing = codes.filter(code => !selectedCourses.some(course => course.code === code));
    selectedCourses.push(...snapshot.courses.filter(course => missing.includes(course.code)));
  }
  if (!live) return { ...searchCourses(semester, filters, page), freshness, selectedCourses, authoritativeSelection };
  const matches = filterCourses(live, { ...filters, scope: "" });
  return { courses: matches.slice((page - 1) * 30, page * 30), total: matches.length, page,
    hasMore: matches.length > page * 30, freshness, selectedCourses, authoritativeSelection };
}

export async function lookupSavedCourses(semester: Semester, codes: string[]) {
  // Historic saved semesters may no longer have a published source configuration.
  if (!findSemester(semester)) return { courses: [], live: false };
  const { selectedCourses, authoritativeSelection } = await lookupTimetableCourses(semester, emptyFilters(), 1, codes);
  return { courses: selectedCourses, live: authoritativeSelection };
}
