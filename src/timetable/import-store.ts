import { readFile, writeFile, rename, open, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import type { CourseCatalog } from "./public";

export async function updateCatalog(output: string, update: (catalog: CourseCatalog) => CourseCatalog) {
  const lock = await open(`${output}.lock`, "wx");
  try {
    let catalog: CourseCatalog = { version: 1, semesters: [] };
    try { catalog = JSON.parse(await readFile(output, "utf8")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    if (catalog.version !== 1 || !Array.isArray(catalog.semesters)) throw new TypeError("Invalid existing catalog");
    const replacement = update(catalog);
    const temporary = `${output}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(replacement, null, 2) + "\n", { encoding: "utf8", flag: "wx" });
    await rename(temporary, output);
  } finally { await lock.close(); await unlink(`${output}.lock`); }
}
