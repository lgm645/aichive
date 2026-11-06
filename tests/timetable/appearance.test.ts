import assert from "node:assert/strict";
import test from "node:test";
import { dayMeetings } from "../../src/timetable/layout";
import { courseColors, coursePalette, defaultAppearance, normalizeAppearance } from "../../src/timetable/appearance";
import type { Course } from "../../src/timetable/public";

const course: Course = { code: "TEST0001-001", name: "합성 실습", instructor: "교수", department: "학과", category: "전공", credits: 3, location: "101", rawTime: "", meetings: [
  { day: 2, start: 900, end: 960 }, { day: 2, start: 780, end: 840 }, { day: 2, start: 840, end: 900 }, { day: 2, start: 960, end: 1020 },
  { day: 2, start: 990, end: 1020 }, { day: 2, start: 1080, end: 1140 }, { day: 0, start: 780, end: 840 },
] };

test("one continuous full section becomes one block while gaps, other days and other divisions remain separate", () => {
  const before = JSON.stringify(course);
  const other = { ...course, code: "TEST0001-002", meetings: [{ day: 2, start: 900, end: 960 }] };
  const blocks = dayMeetings([course, other], 2);
  assert.deepEqual(blocks.map(item => [item.course.code, item.start, item.end, item.lanes]), [[course.code, 780, 1020, 2], [other.code, 900, 960, 2], [course.code, 1080, 1140, 1]]);
  assert.deepEqual(dayMeetings([course], 0).map(item => [item.start, item.end]), [[780, 840]]);
  assert.equal(JSON.stringify(course), before, "presentation merging must not mutate source or time-filter data");
});

test("browser appearance preferences normalize damaged data and constrain fonts and visible fields", () => {
  assert.deepEqual(normalizeAppearance(null), defaultAppearance());
  assert.deepEqual(normalizeAppearance({ fields: [], fontSize: NaN, colorSeed: -1 }), defaultAppearance());
  assert.deepEqual(normalizeAppearance({ fields: ["code", "name", "name", "invalid"], fontSize: 99, colorSeed: 123 }), { fields: ["name", "code"], fontSize: 20, colorSeed: 123 });
  assert.equal(normalizeAppearance({ fontSize: -1 }).fontSize, 10);
  assert.equal(normalizeAppearance({ colorSeed: "123" }).colorSeed, 0);
});

function luminance(hex: string) {
  const rgb = hex.slice(1).match(/../g)!.map(value => parseInt(value, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
}
test("all course colors are distinct, stable across reorder/reload, varied by seed and comfortably readable", () => {
  const codes = Array.from({ length: 40 }, (_, index) => `TEST${index}-001`);
  for (const seed of [0, 123, 359, 0xffffffff]) {
    const palette = coursePalette(seed);
    assert.equal(new Set(palette.map(color => color.background)).size, 48);
    for (const color of palette) assert.ok((luminance(color.background) + .05) / (luminance(color.text) + .05) >= 7, `${color.background}: text contrast`);
    const colors = courseColors(codes, seed);
    assert.equal(new Set([...colors.values()].map(color => color.background)).size, 40);
    assert.deepEqual(colors, courseColors([...codes].reverse(), seed));
  }
  assert.notDeepEqual(courseColors(codes, 0), courseColors(codes, 123));
});
