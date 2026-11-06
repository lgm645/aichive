import { writeFile } from "node:fs/promises";
import catalog from "../src/timetable/course-catalog.json";
import { catalogSourceSeed } from "../src/timetable/source-seed";
import type { CourseCatalog } from "../src/timetable/public";

const index = process.argv.indexOf("--output"), output = index < 0 ? undefined : process.argv[index + 1];
if (!output) throw new TypeError("Usage: node --import tsx scripts/seed-timetable-source.ts --output <new-seed.sql>");
writeFile(output, catalogSourceSeed(catalog as CourseCatalog) + "\n", { flag: "wx" }).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
