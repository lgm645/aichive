import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { emptyFilters, filterCourses, fitsSelectedTime, parseCourseSearch, searchParameters, creditOptions, gradeOptions, type CourseFilters } from "../../src/timetable/search";
import type { Course, CourseCatalog, ScopeNode } from "../../src/timetable/public";

const base: Course = { code: "TEST0001-001", name: "합성 자료구조", instructor: "합성 교수", department: "합성 학과", category: "전공", credits: 3,
  rawTime: "월 09:00 ~ 10:30,수 13:30 ~ 15:00", location: "합성 캠퍼스 101", grade: "2", capacity: 10, enrolled: 5, sourceOrder: 1,
  scopeIds: ["scope:02", "scope:02/synthetic"], meetings: [{ day: 0, start: 540, end: 630 }, { day: 2, start: 810, end: 900 }] };
const sections = [base, { ...base, code: "TEST0001-002", grade: "1", credits: 2, sourceOrder: 0, instructor: "다른 교수", location: "다른 건물" },
  { ...base, code: "TEST0002-001", name: "다른 과목", grade: "5", credits: 6, category: "교양", scopeIds: ["scope:01"], capacity: 0 }];
function search(update: Partial<CourseFilters>) { return filterCourses(sections, { ...emptyFilters(), ...update }).map(course => course.code); }

test("keyword modes distinguish name, professor, full section code and place while retaining divisions", () => {
  assert.deepEqual(search({ query: "TEST0001", keywordType: "code" }), ["TEST0001-002", "TEST0001-001"]);
  assert.deepEqual(search({ query: "test0001-001", keywordType: "code" }), ["TEST0001-001"]);
  assert.deepEqual(search({ query: "다른 교수", keywordType: "instructor" }), ["TEST0001-002"]);
  assert.deepEqual(search({ query: "캠퍼스", keywordType: "location" }), ["TEST0001-001", "TEST0002-001"]);
  assert.deepEqual(search({ query: "자료구조", keywordType: "name" }), ["TEST0001-002", "TEST0001-001"]);
  assert.deepEqual(search({ query: "교수", keywordType: "name" }), []);
});

test("AND across dimensions and OR within multiselect preserve grade-other, credit4+ and exact scope semantics", () => {
  assert.deepEqual(search({ grades: ["1", "2"], categories: ["전공"], credits: ["2", "3"], scope: "scope:02" }), ["TEST0001-002", "TEST0001-001"]);
  assert.deepEqual(search({ grades: ["other"], credits: ["4+"], categories: ["교양"] }), ["TEST0002-001"]);
  assert.deepEqual(search({ grades: ["1"], categories: ["교양"] }), []);
  assert.deepEqual(search({ scope: "scope:02/synthetic", grades: ["2"] }), ["TEST0001-001"]);
  assert.equal(search({ grades: [...gradeOptions], credits: [...creditOptions] }).length, sections.length);
});

test("time filter requires every meeting to fit selected hourly windows and excludes unknown times only when active", () => {
  assert.equal(fitsSelectedTime(base, new Set([9, 10])), false, "Wednesday must also fit");
  assert.equal(fitsSelectedTime(base, new Set([9, 10, 2 * 24 + 13, 2 * 24 + 14])), true);
  assert.equal(fitsSelectedTime({ ...base, meetings: [] }, new Set()), true);
  assert.equal(fitsSelectedTime({ ...base, meetings: [] }, new Set([9])), false);
  assert.equal(fitsSelectedTime({ ...base, meetings: [{ day: 6, start: 23 * 60 + 30, end: 1440 }] }, new Set([167])), true);
});

test("all available sorts have stable section ties and unknown/zero-capacity competition always sorts last", () => {
  assert.deepEqual(search({ sort: "default" }), ["TEST0001-002", "TEST0001-001", "TEST0002-001"]);
  assert.deepEqual(search({ sort: "code" }), ["TEST0001-001", "TEST0001-002", "TEST0002-001"]);
  assert.deepEqual(search({ sort: "competition-high" }), ["TEST0001-001", "TEST0001-002", "TEST0002-001"]);
  assert.deepEqual(search({ sort: "competition-low" }), ["TEST0001-001", "TEST0001-002", "TEST0002-001"]);
  assert.equal(search({ sort: "name" }).length, 3);
  assert.deepEqual(search(emptyFilters()), search({}));
});

test("search query roundtrip supports all finite controls and denies invalid/duplicate/oversized fields", () => {
  const value: CourseFilters = { ...emptyFilters(), query: "합성 & 과목", keywordType: "location", scope: "scope:02/synthetic", sort: "competition-high", grades: ["1", "other"], categories: ["전공", "교양"], credits: ["0.5", "4+"], times: [8, 167] };
  assert.deepEqual(parseCourseSearch(searchParameters(value, 2026, "2", 2)), { filters: value, page: 2 });
  for (let day = 0; day < 7; day++) for (let hour = 8; hour < 24; hour++) assert.equal(parseCourseSearch(new URLSearchParams({ time: String(day * 24 + hour) })).filters.times[0], day * 24 + hour);
  for (const query of ["time=7", "time=168", "time=9&time=9", "time=009", "time=9&time=009", "grade=5", "credit=4", "sort=rating-high", "type=unknown", "page=0", "q=a&q=b", "owner=forged"]) assert.throws(() => parseCourseSearch(new URLSearchParams(query)), query);
});

test("complete official hierarchy references valid scopes and keeps cross-listed department query membership", async () => {
  const catalog: CourseCatalog = JSON.parse(await readFile("src/timetable/course-catalog.json", "utf8"));
  const semester = catalog.semesters.find(item => item.year === 2026 && item.term === "2")!;
  const ids: string[] = [];
  function visit(nodes: ScopeNode[]) { for (const node of nodes) { ids.push(node.id); visit(node.children ?? []); } }
  visit(semester.scopes!);
  assert.equal(semester.scopes!.length, 20);
  assert.equal(ids.length, 552);
  assert.equal(new Set(ids).size, ids.length);
  for (const course of semester.courses) {
    assert.ok(course.scopeIds?.length);
    assert.ok(course.scopeIds.every(id => ids.includes(id)));
  }
  const department = filterCourses(semester.courses, { ...emptyFilters(), scope: "scope:02/1O/1O02" });
  assert.equal(department.length, 39, "school's department query includes cross-listed courses");
  assert.ok(department.some(course => course.departmentCode !== "1O02"), "canonical department text alone would lose valid sections");
});
