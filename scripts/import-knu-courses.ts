import { readFile, writeFile, rename, open, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { importKnuHtml, importKnuResponse, knuTermCodes, mergeCatalog } from "../src/timetable/import";
import { type CourseCatalog, validSemester } from "../src/timetable/public";

const args = process.argv.slice(2);
function option(name: string) { return args[args.indexOf(name) + 1]; }
async function main() {
  if (args.includes("--input") === args.includes("--fetch") || !args.includes("--year") || !args.includes("--term")) {
    throw new TypeError("Usage: node --import tsx scripts/import-knu-courses.ts (--input <school.html-or-json> | --fetch) --year 2026 --term 2 [--output <catalog.json>]");
  }
  const semester = validSemester(Number(option("--year")), option("--term"));
  let incoming;
  if (args.includes("--fetch")) {
    // School permission for this hackathon was explicitly confirmed by the user in Issue 105.
    const termCode = knuTermCodes[semester.term];
    if (!termCode) throw new TypeError("KNU code for this term has not been verified");
    const response = await fetch("https://knuin.knu.ac.kr/public/web/stddm/lsspr/syllabus/lectPlnInqr/selectListLectPlnInqr", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ search: { estblYear: String(semester.year), estblSmstrSctcd: termCode, isApi: "Y" } }),
    });
    if (!response.ok) throw new Error(`KNU request failed (${response.status})`);
    incoming = importKnuResponse(await response.json(), semester);
  } else {
    const text = (await readFile(option("--input"), "utf8")).replace(/^\uFEFF/, "").trimStart();
    incoming = text.startsWith("{") ? importKnuResponse(JSON.parse(text), semester) : importKnuHtml(text, semester);
  }
  const output = resolve(args.includes("--output") ? option("--output") : "src/timetable/course-catalog.json");
  // Refuse overlapping operator imports so independent semesters cannot overwrite each other.
  const lock = await open(`${output}.lock`, "wx");
  try {
    let catalog: CourseCatalog = { version: 1, semesters: [] };
    try { catalog = JSON.parse(await readFile(output, "utf8")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    if (catalog.version !== 1 || !Array.isArray(catalog.semesters)) throw new TypeError("Invalid existing catalog");
    const temporary = `${output}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(mergeCatalog(catalog, incoming), null, 2) + "\n", { encoding: "utf8", flag: "wx" });
    await rename(temporary, output);
    console.log(`Imported ${incoming.courses.length} course sections for ${semester.year}:${semester.term}.`);
  } finally { await lock.close(); await unlink(`${output}.lock`); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Import failed"); process.exitCode = 1; });
