import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { importKnuHtml, importKnuResponse, knuTermCodes, mergeCatalog } from "../src/timetable/import";
import { validSemester } from "../src/timetable/public";
import { updateCatalog } from "../src/timetable/import-store";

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
  await updateCatalog(output, catalog => mergeCatalog(catalog, incoming));
  console.log(`Imported ${incoming.courses.length} course sections for ${semester.year}:${semester.term}.`);
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Import failed"); process.exitCode = 1; });
