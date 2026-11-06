import assert from "node:assert/strict";
import test from "node:test";
import { visibleWeekdays } from "../../src/timetable/layout";
import { schoolDepartmentQuery, schoolQueries } from "../../src/timetable/school-query";
import data from "../../src/timetable/course-catalog.json";

test("weekly columns exclude Sunday and add Saturday only for a Saturday selection", () => {
  const sunday = { meetings: [{ day: 6 }] }, saturday = { meetings: [{ day: 5 }] };
  assert.deepEqual(visibleWeekdays([]), ["월", "화", "수", "목", "금"]);
  assert.deepEqual(visibleWeekdays([sunday]), ["월", "화", "수", "목", "금"]);
  assert.deepEqual(visibleWeekdays([sunday, saturday]), ["월", "화", "수", "목", "금", "토"]);
  assert.deepEqual(sunday.meetings, [{ day: 6 }]);
});

test("configured school scope recipes preserve college, department, area and special conditions", () => {
  const semester = data.semesters[0], tree = semester.scopes;
  const count = (nodes: typeof tree): number => nodes.reduce((sum, node) => sum + 1 + (node.children ? count(node.children as typeof tree) : 0), 0);
  let checked = 0;
  function visit(nodes: typeof tree) { for (const node of nodes) { const queries = schoolQueries({ year: 2026, term: "2" }, tree, node.id); assert.ok(queries.length && queries.length <= 64); for (const query of queries) assert.equal(query.estblSmstrSctcd, "CMBS001400002"); checked++; if (node.children) visit(node.children as typeof tree); } }
  visit(tree); assert.equal(checked, count(tree));
  assert.equal(schoolQueries({ year: 2026, term: "2" }, tree, "").length, 1);
  assert.throws(() => schoolQueries({ year: 2026, term: "2" }, tree, "https://untrusted.invalid"));
  const department = semester.courses.find(course => course.code === "COME0331-003")!.departmentCode;
  assert.equal(schoolDepartmentQuery({ year: 2026, term: "2" }, tree, department)?.estblDprtnCd, department);
  assert.equal(schoolDepartmentQuery({ year: 2026, term: "2" }, tree, "unconfigured"), null);
});
