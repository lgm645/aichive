import "server-only";
import data from "./course-catalog.json";
import { type CourseCatalog, type Semester, semesterKey } from "./public";

const catalog = data as CourseCatalog;
export function findSemester(value: Semester) {
  return catalog.semesters.find(item => semesterKey(item) === semesterKey(value));
}
export function catalogSemesters() {
  return catalog.semesters.map(({ courses, ...semester }) => ({
    ...semester, count: courses.length, departments: [...new Set(courses.map(course => course.department))].filter(Boolean).sort((a, b) => a.localeCompare(b, "ko")),
  }));
}
export function searchCourses(semester: Semester, query: string, department: string, page: number) {
  const value = findSemester(semester);
  if (!value) throw new TypeError("Semester unavailable");
  const needle = query.trim().normalize("NFKC").toLocaleLowerCase("ko");
  const matches = value.courses.filter(course => (!department || course.department === department)
    && [course.name, course.code, course.instructor].some(text => text.normalize("NFKC").toLocaleLowerCase("ko").includes(needle)));
  return { courses: matches.slice((page - 1) * 30, page * 30), total: matches.length, page, hasMore: matches.length > page * 30 };
}
