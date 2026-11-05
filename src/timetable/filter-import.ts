import type { Course, ScopeNode } from "./public";

export interface SchoolChoice { code: string; name: string; gubun: string | null; }
export interface SchoolArea { codeId: string; codeNm: string; upperCodeId: string; sbjetRelmStrtYear?: string; sbjetRelmEndYear?: string; }
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

// Applied to both fresh responses and the reduced operator cache before use.
export function validateFilterRows(kind: "choices" | "areas" | "courses", value: unknown, allowEmpty = false) {
  if (!Array.isArray(value) || (kind !== "courses" && !allowEmpty && !value.length)) throw new TypeError("Empty or invalid school classification response");
  const ids = new Set<string>();
  for (const row of value) {
    if (!row || typeof row !== "object") throw new TypeError("Invalid school classification row");
    const id = kind === "choices" ? row.code : kind === "areas" ? row.codeId : row.code;
    if (!text(id) || ids.has(id)) throw new TypeError("Invalid or duplicate school classification identifier");
    ids.add(id);
    if (kind === "choices" && (!text(row.name) || (row.gubun !== null && !text(row.gubun)))) throw new TypeError("Invalid department choice");
    if (kind === "areas") {
      if (!text(row.codeNm) || !text(row.upperCodeId)) throw new TypeError("Invalid area choice");
      for (const key of ["sbjetRelmStrtYear", "sbjetRelmEndYear"]) {
        if (row[key] != null && row[key] !== "" && (typeof row[key] !== "string" || !/^\d{4}$/.test(row[key]))) throw new TypeError("Invalid area year bound");
      }
    }
    if (kind === "courses") {
      if (!/^[A-Z0-9]{2,24}-[A-Z0-9]{1,8}$/.test(id) || !text(row.name)
        || ["instructor", "department", "category", "location", "rawTime"].some(key => typeof row[key] !== "string")
        || typeof row.credits !== "number" || !Number.isFinite(row.credits) || row.credits < 0 || row.credits > 30
        || !Array.isArray(row.meetings) || row.meetings.some((meeting: Course["meetings"][number]) => !meeting
          || !Number.isInteger(meeting.day) || meeting.day < 0 || meeting.day > 6 || !Number.isInteger(meeting.start)
          || !Number.isInteger(meeting.end) || meeting.start < 0 || meeting.end > 1440 || meeting.start >= meeting.end)) throw new TypeError("Invalid cached course membership");
      for (const key of ["grade", "university", "departmentCode", "notes"]) if (row[key] != null && typeof row[key] !== "string") throw new TypeError("Invalid cached course text");
      for (const key of ["lectureHours", "practiceHours", "capacity", "enrolled", "sourceOrder"]) if (row[key] != null && (typeof row[key] !== "number" || !Number.isFinite(row[key]) || row[key] < 0)) throw new TypeError("Invalid cached course number");
    }
  }
}

export function validateFilterSnapshot(tree: ScopeNode[], courses: Course[], membership: Map<string, Set<string>>, prior: ScopeNode[] = []) {
  const ids = new Set<string>();
  function visit(nodes: ScopeNode[], parent = "", collect = true) {
    if (!Array.isArray(nodes) || !nodes.length) throw new TypeError("Empty school classification hierarchy");
    for (const node of nodes) {
      if (!node || !text(node.id) || !text(node.label) || (parent && !node.id.startsWith(parent + "/")) || (collect && ids.has(node.id))) throw new TypeError("Invalid school classification hierarchy");
      if (collect) ids.add(node.id);
      else if (!ids.has(node.id)) throw new TypeError("School classification response removed an existing branch");
      if (["scope:02", "scope:03", "scope:04"].includes(node.id) && !node.children?.length) throw new TypeError("Empty school college hierarchy");
      if (node.children?.length) visit(node.children, node.id, collect);
    }
  }
  visit(tree);
  if (prior.length) visit(prior, "", false);
  if (!courses.length) throw new TypeError("Empty semester catalog");
  for (const course of courses) {
    const scopes = membership.get(course.code);
    if (!scopes?.size || [...scopes].some(id => !ids.has(id))) throw new TypeError("Incomplete school course membership coverage");
    for (const id of scopes) {
      let parent = id;
      while (parent.includes("/")) {
        parent = parent.slice(0, parent.lastIndexOf("/"));
        if (!scopes.has(parent)) throw new TypeError("Missing school classification ancestor membership");
      }
    }
  }
}
