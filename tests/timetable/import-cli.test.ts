import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

test("rejected mixed HTML and a concurrent import lock leave the existing catalog bytes unchanged", async () => {
  const temporaryRoot = resolve(tmpdir());
  const directory = await mkdtemp(join(temporaryRoot, "aichive-timetable-import-"));
  const output = join(directory, "catalog.json"), input = join(directory, "school.html");
  const original = '{"version":1,"semesters":[]}\n';
  const fields = ["1", "2026", "2학기", "2", "전공", "대학", "학과", "TEST0001-001", "합성 과목", "3", "3", "0", "교수", "월 1A", "월 09:00 ~ 10:00", "캠퍼스", "101"];
  const validRow = `<tr>${fields.map(value => `<td>${value}</td>`).join("")}</tr>`;
  const html = (rows: string) => `<table id="grid01_body_table"><tbody>${rows}</tbody></table>`;
  const run = () => promisify(execFile)(process.execPath, ["--import", "tsx", "scripts/import-knu-courses.ts", "--input", input, "--year", "2026", "--term", "2", "--output", output], { windowsHide: true });
  try {
    await writeFile(output, original);
    await writeFile(input, html(validRow + "<tr><td>2</td><td>2026</td><td>2학기</td><td>2</td></tr>"));
    await assert.rejects(run(), /Incomplete KNU course row/);
    assert.equal(await readFile(output, "utf8"), original);
    await writeFile(input, html(validRow));
    await writeFile(`${output}.lock`, "synthetic active import");
    await assert.rejects(run(), /EEXIST/);
    assert.equal(await readFile(output, "utf8"), original);
    await rm(`${output}.lock`);
    await run();
    assert.equal(JSON.parse(await readFile(output, "utf8")).semesters[0].courses[0].code, "TEST0001-001");
  } finally {
    assert.ok(resolve(directory).startsWith(temporaryRoot + require("node:path").sep));
    await rm(directory, { recursive: true, force: true });
  }
});
