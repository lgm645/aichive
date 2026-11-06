import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { importKnuHtml, importKnuResponse, mergeCatalog, parseActualTime } from "../../src/timetable/import";
import { overlaps, type Course } from "../../src/timetable/public";
import { dayMeetings } from "../../src/timetable/layout";
import { returnPath } from "../../src/auth/validation";

const semester = { year: 2026, term: "2" as const };
function row(code = "TEST0001-001", name = "합성 강좌") {
  return { crseNo: code, sbjetNm: name, estblYear: "2026", estblSmstrSctcd: "CMBS001400002",
    crdit: "3", totalPrfssNm: "합성 교수", estblDprtnNm: "합성 학과", sbjetSctnm: "전공",
    lssnsRealTimeInfo: "월 09:00 ~ 10:30,수 13:30 ~ 15:00", success: false, paging: false };
}

test("school JSON distinguishes DTO success defaults from response status and validates the semester", () => {
  const value = importKnuResponse({ success: true, data: [row()] }, semester);
  assert.equal(value.courses.length, 1);
  assert.deepEqual(value.courses[0].meetings, [{ day: 0, start: 540, end: 630 }, { day: 2, start: 810, end: 900 }]);
  assert.throws(() => importKnuResponse({ success: false, data: [row()] }, semester));
  assert.throws(() => importKnuResponse({ success: "true", data: [row()] }, semester));
  assert.throws(() => importKnuResponse({ success: true, data: [{ ...row(), estblSmstrSctcd: "CMBS001400001" }] }, semester));
  assert.throws(() => importKnuResponse({ success: true, data: [{ ...row(), paging: true }] }, semester));
  assert.throws(() => importKnuResponse({ success: true, data: [row(), row("TEST0001-001", "다른 이름")] }, semester));
});

test("timetable login returns to the exact local route while forged destinations remain denied", () => {
  assert.equal(returnPath("/timetable"), "/timetable");
  assert.equal(returnPath("//example.invalid/timetable"), "/account/profile");
  assert.equal(returnPath("/timetable?next=https://example.invalid"), "/account/profile");
});

test("rendered school HTML imports public cells without script execution or surrounding metadata", () => {
  const fields = ["1", "2026", "2학기", "2", "전공", "대학", "학과", "TEST0001-001", "합성 & 과목", "3", "3", "0", "교수", "월 1A", "월 09:00 ~ 10:00", "캠퍼스", "101"];
  const html = `<script>throw new Error('must not execute')</script><table id="grid01_body_table"><tbody><tr>${fields.map(value => `<td>${value}</td>`).join("")}</tr></tbody></table>`;
  const result = importKnuHtml(html, semester);
  assert.equal(result.courses[0].name, "합성 & 과목");
  assert.equal(result.coverage, "partial");
  assert.equal(result.courses[0].location, "캠퍼스 101");
  assert.throws(() => importKnuHtml(html, { year: 2027, term: "1" }));
  assert.throws(() => importKnuHtml("<p>로그인 화면</p>", semester));
  assert.throws(() => importKnuHtml(html.replace("</tbody>", "<tr><td>2</td><td>2026</td><td>2학기</td><td>2</td></tr></tbody>"), semester), /Incomplete KNU course row/);
});

test("catalog merges sections without deleting prior terms and parses only complete actual-time strings", () => {
  const prior = importKnuResponse({ success: true, data: [row()] }, semester);
  const next = importKnuResponse({ success: true, data: [row("TEST0002-001")] }, semester);
  const summer = { ...prior, term: "summer" as const };
  const merged = mergeCatalog({ version: 1, semesters: [prior, summer] }, next);
  assert.equal(merged.semesters.find(item => item.term === "2")?.courses.length, 2);
  assert.equal(merged.semesters.find(item => item.term === "summer")?.courses.length, 1);
  assert.deepEqual(parseActualTime("월 09:00 ~ 10:00, 시간미정"), []);
  assert.deepEqual(parseActualTime("월 10:60 ~ 12:00"), []);
  assert.deepEqual(parseActualTime("일 23:00 ~ 24:00"), [{ day: 6, start: 1380, end: 1440 }]);
});

test("adjacent classes do not conflict and overlapping meetings occupy separate lanes", () => {
  const base = importKnuResponse({ success: true, data: [row()] }, semester).courses[0];
  const a: Course = { ...base, meetings: [{ day: 0, start: 540, end: 630 }] };
  const b: Course = { ...base, code: "TEST0002-001", meetings: [{ day: 0, start: 600, end: 660 }] };
  const c: Course = { ...base, code: "TEST0003-001", meetings: [{ day: 0, start: 660, end: 720 }] };
  assert.equal(overlaps(a, b), true);
  assert.equal(overlaps(b, c), false);
  const meetings = dayMeetings([a, b, c], 0);
  assert.deepEqual(meetings.map(item => [item.lane, item.lanes]), [[0, 2], [1, 2], [0, 1]]);
});

test("stored 2026 second-semester snapshot contains 5588 unique sections and both sample divisions", async () => {
  const catalog = JSON.parse(await readFile("src/timetable/course-catalog.json", "utf8"));
  const value = catalog.semesters.find((entry: { year: number; term: string }) => entry.year === 2026 && entry.term === "2");
  assert.equal(value.courses.length, 5588);
  assert.equal(new Set(value.courses.map((course: Course) => course.code)).size, 5588);
  assert.equal(value.courses.find((course: Course) => course.code === "COME0331-003").name, "자료구조");
  assert.equal(value.courses.find((course: Course) => course.code === "COME0331-001").meetings.length, 2);
});
