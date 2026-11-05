import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { importKnuResponse, knuTermCodes, normalizeCourseNotes } from "../src/timetable/import";
import { updateCatalog } from "../src/timetable/import-store";
import { validSemester, type Course, type ScopeNode } from "../src/timetable/public";
import { validateFilterRows, validateFilterSnapshot, type SchoolChoice as Choice, type SchoolArea as Area } from "../src/timetable/filter-import";

// Explicit operator job. School permission for hackathon collection was confirmed in Issue 105.
const args = process.argv.slice(2);
const argument = (name: string) => args[args.indexOf(name) + 1];
const semester = validSemester(Number(argument("--year")), argument("--term"));
const termCode = knuTermCodes[semester.term];
if (!termCode) throw new TypeError("Unverified KNU semester code");
const output = resolve(args.includes("--output") ? argument("--output") : "src/timetable/course-catalog.json");
const base = { estblYear: String(semester.year), estblSmstrSctcd: termCode, isApi: "Y" };
const prefix = "/public/web/stddm/lsspr/syllabus/lectPlnInqr/";
interface Job { id: string; ancestors: string[]; search: Record<string, unknown>; }
let nextStart = 0, completed = 0;
const jobs: Job[] = [];
const cacheDirectory = resolve(`.recon/knu-filter-cache-${semester.year}-${semester.term}`);
let cache: Record<string, unknown> = {};

async function request(path: string, search: Record<string, unknown>): Promise<any> {
  const kind = path.endsWith("selectListLectPlnInqr") ? "courses" : path.endsWith("selectListCode") ? "areas" : "choices";
  const allowEmpty = kind === "choices" && search.gubun === "03"; // Some listed colleges have no departments this semester.
  const key = JSON.stringify([path, search]);
  if (Object.hasOwn(cache, key)) { validateFilterRows(kind, cache[key], allowEmpty); return cache[key]; }
  const cachePath = resolve(cacheDirectory, createHash("sha256").update(key).digest("hex") + ".json");
  try { const value = JSON.parse(await readFile(cachePath, "utf8")); validateFilterRows(kind, value, allowEmpty); cache[key] = value; return value; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  const start = Math.max(Date.now(), nextStart);
  nextStart = start + 500;
  await delay(Math.max(0, start - Date.now()));
  const response = await fetch(`https://knuin.knu.ac.kr${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(40000), body: JSON.stringify({ search }),
  });
  if (!response.ok) throw new Error(`KNU metadata HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.success !== true) throw new Error("KNU metadata request failed");
  let value: unknown;
  if (path.endsWith("selectListLectPlnInqr")) {
    if (!Array.isArray(payload.data)) throw new TypeError("Invalid membership response");
    value = payload.data.length ? importKnuResponse(payload, semester).courses : [];
  } else if (path.endsWith("selectListCode")) {
    if (!Array.isArray(payload.data?.option?.codes)) throw new TypeError("Invalid common code response");
    value = payload.data.option.codes.map((row: Area) => ({ codeId: row.codeId, codeNm: row.codeNm, upperCodeId: row.upperCodeId,
      sbjetRelmStrtYear: row.sbjetRelmStrtYear, sbjetRelmEndYear: row.sbjetRelmEndYear }));
  } else {
    if (!Array.isArray(payload.data)) throw new TypeError("Invalid department response");
    value = payload.data.map((row: Choice) => ({ code: row.code, name: row.name, gubun: row.gubun }));
  }
  validateFilterRows(kind, value, allowEmpty);
  cache[key] = value;
  await writeFile(cachePath, JSON.stringify(value), "utf8");
  return value;
}

async function choices(search: Record<string, unknown>): Promise<Choice[]> {
  return request(prefix + "selectItttnCdListLectPlnInqr", { ...base, ...search });
}
async function areas(key: string, attrs: { key: string; value: string }[] = []): Promise<Area[]> {
  const values: Area[] = await request("/public/cmmnn/cmmbs/code/selectListCode", { reqId: "timetable105", key, upperKey: null, listCode: false, attrs, useYn: "Y", searchParam: null });
  return values.filter(row => (!row.sbjetRelmStrtYear || Number(row.sbjetRelmStrtYear) <= semester.year)
    && (!row.sbjetRelmEndYear || Number(row.sbjetRelmEndYear) >= semester.year));
}

const special: Record<string, Record<string, unknown>> = {
  "01": { sbjetRelmCd: "01" }, STCU001000021: { sbjetRelmCd: "STCU001000021" },
  STCU000800007: { sbjetSctcd: "STCU000800007" }, "300H": { estblDprtnCd: "300H" },
  "05": { rmtCrseYn: "Y" }, "06": { rprsnLctreLnggeSctcd: "Y" }, "07": { flplnCrseYn: "Y" },
  "08": { pstinNtnnvRmtCrseYn: "Y" }, "09": { dgGbDstrcRmtCrseYn: "Y" }, "10": { sugrdEvltnYn: "Y" },
  "11": { prctsExrmnYn: "Y" }, "12": { knuFtrDesigYn: "Y" }, "13": { cltreHmntsCltreYn: "Y" },
  "14": { sdgCltreYn: "Y" }, "15": { rltmCrseYn: "Y" }, "16": { riseRmtCrseYn: "Y" }, "17": { coRcgnnSbjetYn: "Y" },
};

async function main() {
  await mkdir(cacheDirectory, { recursive: true });
  const roots = await choices({ gubun: "01" });
  if ([...Object.keys(special), "02", "03", "04"].some(code => !roots.some(root => root.code === code))) throw new TypeError("Incomplete school root categories");
  const firstAreas = await areas("STCU0010", [{ key: "sbjetRelmCdTmtbl", value: "Y" }]);
  const secondAreas = await areas("STCU0011"), thirdAreas = await areas("STCU0012");
  if (!firstAreas.length) throw new TypeError("No active school course areas");
  const tree: ScopeNode[] = [];
  for (const root of roots) {
    const node: ScopeNode = { id: `scope:${root.code}`, label: root.name };
    tree.push(node);
    if (["02", "03", "04"].includes(root.code)) {
      if (!root.gubun) throw new TypeError("Missing school root query type");
      node.children = [];
      for (const college of await choices({ gubun: root.gubun, code: root.code })) {
        if (!college.gubun) throw new TypeError("Missing school college query type");
        const collegeNode: ScopeNode = { id: `${node.id}/${college.code}`, label: college.name, children: [] };
        node.children.push(collegeNode);
        for (const department of await choices({ gubun: college.gubun, code: college.code })) {
          const departmentNode = { id: `${collegeNode.id}/${department.code}`, label: department.name };
          collegeNode.children!.push(departmentNode);
          jobs.push({ id: departmentNode.id, ancestors: [node.id, collegeNode.id], search: { estblDprtnCd: department.code } });
        }
      }
    } else {
      if (!special[root.code]) throw new TypeError("Unrecognized school root category");
      jobs.push({ id: node.id, ancestors: [], search: special[root.code] });
      if (root.code === "01") {
        function areaNode(area: Area, parent: ScopeNode, ancestors: string[], descendants: Area[], next: Area[]): ScopeNode {
          const child: ScopeNode = { id: `${parent.id}/${area.codeId}`, label: area.codeNm };
          jobs.push({ id: child.id, ancestors: [...ancestors, parent.id], search: { sbjetRelmCd: area.codeId } });
          const children = descendants.filter(item => item.upperCodeId === area.codeId);
          if (children.length) child.children = children.map(item => areaNode(item, child, [...ancestors, parent.id], next, []));
          return child;
        }
        node.children = firstAreas.map(area => areaNode(area, node, [], secondAreas, thirdAreas));
      }
    }
  }
  console.log(`Collected official hierarchy. Checking ${jobs.length} query memberships, at most two in flight and 500ms between starts.`);
  const membership = new Map<string, Set<string>>(), observed = new Map<string, Course>();
  let nextJob = 0, failed = false;
  async function worker() {
    while (!failed && nextJob < jobs.length) {
      const job = jobs[nextJob++];
      let courses: Course[];
      try { courses = await request(prefix + "selectListLectPlnInqr", { ...base, ...job.search }); }
      catch (error) { failed = true; throw error; }
      for (const course of courses) {
        if (!observed.has(course.code)) observed.set(course.code, course);
        const scopes = membership.get(course.code) ?? new Set<string>();
        for (const id of [...job.ancestors, job.id]) scopes.add(id);
        membership.set(course.code, scopes);
      }
      completed++;
      if (completed % 25 === 0 || completed === jobs.length) console.log(`Membership queries ${completed}/${jobs.length}; unique sections observed ${observed.size}`);
    }
  }
  await Promise.all([worker(), worker()]);
  await updateCatalog(output, catalog => {
    const target = catalog.semesters.find(item => item.year === semester.year && item.term === semester.term);
    if (!target) throw new TypeError("Import the semester course snapshot first");
    const courses = new Map(target.courses.map(course => [course.code, course]));
    for (const [code, course] of observed) if (!courses.has(code)) courses.set(code, course);
    if (completed !== jobs.length) throw new TypeError("Incomplete school classification collection");
    validateFilterSnapshot(tree, [...courses.values()], membership, target.scopes);
    const replacement = { ...target, scopes: tree, filtersImportedAt: new Date().toISOString(),
      courses: [...courses.values()].map(course => ({ ...course, notes: normalizeCourseNotes(course.notes ?? ""), scopeIds: [...(membership.get(course.code) ?? [])].sort() })) };
    return { ...catalog, semesters: catalog.semesters.map(item => item === target ? replacement : item) };
  });
  console.log(`Stored ${tree.length} school root categories and ${jobs.length} verified memberships.`);
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Filter collection failed"); process.exitCode = 1; });
