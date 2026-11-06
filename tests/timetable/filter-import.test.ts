import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { validateFilterRows, validateFilterSnapshot } from "../../src/timetable/filter-import";
import type { CourseCatalog, ScopeNode } from "../../src/timetable/public";
import { normalizeCourseNotes } from "../../src/timetable/import";

test("school remarks retain readable line breaks and entity text without source markup", () => {
  assert.equal(normalizeCourseNotes('전학년선택<br><b>SU평가강좌</b><br>영어 &amp; 원격<script>hidden()</script>'), "전학년선택\nSU평가강좌\n영어 & 원격");
});

test("classification response and cache validation reject empty, malformed and duplicate metadata", () => {
  const choice = { code: "02", name: "대학", gubun: "02" };
  const area = { codeId: "AREA1", codeNm: "영역", upperCodeId: "ROOT", sbjetRelmStrtYear: "2026" };
  validateFilterRows("choices", [choice]); validateFilterRows("areas", [area]); validateFilterRows("courses", []);
  validateFilterRows("choices", [{ ...choice, gubun: null }]); // Terminal departments have no further query type.
  validateFilterRows("choices", [], true); // An inactive college can have no department rows.
  for (const value of [[], null, {}, [null], [{ ...choice, code: 2 }], [{ ...choice, name: "" }], [choice, choice]]) assert.throws(() => validateFilterRows("choices", value));
  for (const value of [[], [null], [{ ...area, upperCodeId: null }], [{ ...area, sbjetRelmStrtYear: "invalid" }]]) assert.throws(() => validateFilterRows("areas", value));
  assert.throws(() => validateFilterRows("courses", [{ code: "TEST0001-001" }]));
});

test("classification publication requires a complete typed hierarchy, all prior branches and membership for every section", async () => {
  const catalog: CourseCatalog = JSON.parse(await readFile("src/timetable/course-catalog.json", "utf8"));
  const target = catalog.semesters.find(item => item.year === 2026 && item.term === "2")!;
  const tree = target.scopes!;
  const membership = new Map(target.courses.map(course => [course.code, new Set(course.scopeIds)]));
  validateFilterRows("courses", target.courses);
  validateFilterSnapshot(tree, target.courses, membership, tree);
  assert.throws(() => validateFilterSnapshot([], target.courses, membership, tree));
  assert.throws(() => validateFilterSnapshot([tree[0], tree[0]], target.courses, membership));
  assert.throws(() => validateFilterSnapshot([{ id: "scope:02", label: "대학", children: [] }], target.courses, membership));
  assert.throws(() => validateFilterSnapshot(tree.slice(1), target.courses, membership, tree));
  const missing = new Map(membership); missing.delete(target.courses[0].code);
  assert.throws(() => validateFilterSnapshot(tree, target.courses, missing, tree));
  const invalid = new Map(membership); invalid.set(target.courses[0].code, new Set(["scope:missing"]));
  assert.throws(() => validateFilterSnapshot(tree, target.courses, invalid, tree));
  const childOnly = new Map(membership); childOnly.set(target.courses[0].code, new Set(["scope:02/1O/1O02"]));
  assert.throws(() => validateFilterSnapshot(tree, target.courses, childOnly, tree));
  const malformed = [{ id: 2, label: "대학" }] as unknown as ScopeNode[];
  assert.throws(() => validateFilterSnapshot(malformed, target.courses, membership));
});
