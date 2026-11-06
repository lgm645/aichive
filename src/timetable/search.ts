import type { Course, ScopeNode } from "./public";

export const keywordTypes = { name: "과목명", instructor: "교수명", code: "과목코드", location: "장소" } as const;
export const sortOptions = { default: "기본", code: "과목코드", name: "과목명", "competition-high": "경쟁률 높은순", "competition-low": "경쟁률 낮은순" } as const;
export const gradeOptions = ["1", "2", "3", "4", "other"];
export const creditOptions = ["0", "0.5", "1", "1.5", "2", "2.5", "3", "3.5", "4+"];
export const standardCategories = ["교양", "기본소양", "전공기반", "일반선택", "교직", "전공필수", "전공", "융합전공", "연계전공", "전공심화", "전공기초", "공학전공", "교과교육", "기초공통"];
export interface CourseFilters {
  query: string;
  keywordType: keyof typeof keywordTypes;
  scope: string;
  sort: keyof typeof sortOptions;
  grades: string[];
  categories: string[];
  credits: string[];
  times: number[];
}
export interface CourseResults { courses: Course[]; total: number; page: number; hasMore: boolean; }
export function emptyFilters(): CourseFilters {
  return { query: "", keywordType: "name", scope: "", sort: "default", grades: [], categories: [], credits: [], times: [] };
}

export function parseCourseSearch(params: URLSearchParams): { filters: CourseFilters; page: number } {
  const allowed = ["year", "term", "q", "type", "scope", "sort", "page", "grade", "category", "credit", "time"];
  for (const key of params.keys()) if (!allowed.includes(key)) throw new TypeError("Unknown search field");
  for (const key of ["year", "term", "q", "type", "scope", "sort", "page"]) if (params.getAll(key).length > 1) throw new TypeError("Duplicate search field");
  const filters = emptyFilters();
  filters.query = (params.get("q") ?? "").trim();
  const type = params.get("type") ?? "name", sort = params.get("sort") ?? "default";
  if (!Object.hasOwn(keywordTypes, type) || !Object.hasOwn(sortOptions, sort)) throw new TypeError("Invalid search mode");
  filters.keywordType = type as CourseFilters["keywordType"];
  filters.sort = sort as CourseFilters["sort"];
  filters.scope = params.get("scope") ?? "";
  filters.grades = params.getAll("grade"); filters.categories = params.getAll("category"); filters.credits = params.getAll("credit");
  const times = params.getAll("time");
  if (filters.query.length > 100 || filters.scope.length > 200 || filters.categories.length > 40
    || filters.grades.some(value => !gradeOptions.includes(value)) || filters.credits.some(value => !creditOptions.includes(value))
    || filters.categories.some(value => !value || value.length > 60) || times.length > 112
    || times.some(value => !/^(0|[1-9]\d{0,2})$/.test(value) || Number(value) > 167 || Number(value) % 24 < 8)) throw new TypeError("Invalid filters");
  for (const values of [filters.grades, filters.categories, filters.credits, times]) if (new Set(values).size !== values.length) throw new TypeError("Duplicate filter value");
  filters.times = times.map(Number);
  const page = Number(params.get("page") ?? 1);
  if (!Number.isInteger(page) || page < 1 || page > 10000) throw new TypeError("Invalid page");
  return { filters, page };
}

export function searchParameters(filters: CourseFilters, year: number, term: string, page: number) {
  const params = new URLSearchParams({ year: String(year), term, page: String(page), q: filters.query, type: filters.keywordType, scope: filters.scope, sort: filters.sort });
  for (const [key, values] of [["grade", filters.grades], ["category", filters.categories], ["credit", filters.credits], ["time", filters.times]] as const) {
    for (const value of values) params.append(key, String(value));
  }
  return params;
}

export function findScope(nodes: ScopeNode[], id: string): ScopeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findScope(node.children ?? [], id);
    if (child) return child;
  }
}
export function fitsSelectedTime(course: Course, selected: Set<number>): boolean {
  if (!selected.size) return true;
  return course.meetings.length > 0 && course.meetings.every(meeting => {
    for (let hour = Math.floor(meeting.start / 60); hour < Math.ceil(meeting.end / 60); hour++) {
      if (!selected.has(meeting.day * 24 + hour)) return false;
    }
    return true;
  });
}

export function filterCourses(courses: Course[], filters: CourseFilters): Course[] {
  const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase("ko");
  const query = normalize(filters.query), times = new Set(filters.times);
  const matched = courses.filter(course => (!query || normalize(course[filters.keywordType]).includes(query))
    && (!filters.scope || course.scopeIds?.includes(filters.scope))
    && (!filters.grades.length || filters.grades.includes(gradeOptions.includes(course.grade ?? "") ? course.grade! : "other"))
    && (!filters.categories.length || filters.categories.includes(course.category))
    && (!filters.credits.length || filters.credits.some(value => value === "4+" ? course.credits >= 4 : course.credits === Number(value)))
    && fitsSelectedTime(course, times));
  const compare = new Intl.Collator("ko", { numeric: true, sensitivity: "base" }).compare;
  return matched.sort((a, b) => {
    let order = 0;
    if (filters.sort === "name") order = compare(a.name, b.name);
    else if (filters.sort === "code") order = compare(a.code, b.code);
    else if (filters.sort === "default") order = (a.sourceOrder ?? Number.MAX_SAFE_INTEGER) - (b.sourceOrder ?? Number.MAX_SAFE_INTEGER);
    else {
      const left = a.capacity && a.capacity > 0 && a.enrolled != null ? a.enrolled / a.capacity : null;
      const right = b.capacity && b.capacity > 0 && b.enrolled != null ? b.enrolled / b.capacity : null;
      if (left === null) return right === null ? compare(a.code, b.code) : 1;
      if (right === null) return -1;
      order = (left - right) * (filters.sort === "competition-high" ? -1 : 1);
    }
    return order || compare(a.code, b.code);
  });
}
