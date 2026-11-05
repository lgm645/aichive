import "server-only";
import data from "./course-catalog.json";
import { type CourseCatalog, type Semester, semesterKey } from "./public";
import { emptyFilters, filterCourses, findScope, standardCategories, type CourseFilters } from "./search";

const catalog = data as CourseCatalog;
export function findSemester(value: Semester) {
  return catalog.semesters.find(item => semesterKey(item) === semesterKey(value));
}
export function catalogSemesters() {
  return catalog.semesters.map(({ courses, ...semester }) => ({
    ...semester, count: courses.length,
    scopes: semester.scopes ?? [], categories: [...new Set([...standardCategories, ...courses.map(course => course.category)])].filter(Boolean),
  }));
}
export function searchCourses(semester: Semester, filters: CourseFilters = emptyFilters(), page = 1) {
  const value = findSemester(semester);
  if (!value) throw new TypeError("Semester unavailable");
  if (filters.scope && !findScope(value.scopes ?? [], filters.scope)) throw new TypeError("Unknown department or area");
  if (filters.categories.some(category => !standardCategories.includes(category) && !value.courses.some(course => course.category === category))) throw new TypeError("Unknown category");
  const matches = filterCourses(value.courses, filters);
  return { courses: matches.slice((page - 1) * 30, page * 30), total: matches.length, page, hasMore: matches.length > page * 30 };
}
