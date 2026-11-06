import { findScope } from "./search";
import { knuTermCodes } from "./import";
import type { ScopeNode, Semester } from "./public";

const special: Record<string, Record<string, string>> = {
  "01": { sbjetRelmCd: "01" }, STCU001000021: { sbjetRelmCd: "STCU001000021" },
  STCU000800007: { sbjetSctcd: "STCU000800007" }, "300H": { estblDprtnCd: "300H" },
  "05": { rmtCrseYn: "Y" }, "06": { rprsnLctreLnggeSctcd: "Y" }, "07": { flplnCrseYn: "Y" },
  "08": { pstinNtnnvRmtCrseYn: "Y" }, "09": { dgGbDstrcRmtCrseYn: "Y" }, "10": { sugrdEvltnYn: "Y" },
  "11": { prctsExrmnYn: "Y" }, "12": { knuFtrDesigYn: "Y" }, "13": { cltreHmntsCltreYn: "Y" },
  "14": { sdgCltreYn: "Y" }, "15": { rltmCrseYn: "Y" }, "16": { riseRmtCrseYn: "Y" }, "17": { coRcgnnSbjetYn: "Y" },
};

// Verified against the school's searchParamInput. College codes use the same
// estblDprtnCd parameter as departments; group-wide results union the colleges.
export function schoolQueries(semester: Semester, tree: ScopeNode[], scope: string): Record<string, string>[] {
  const term = knuTermCodes[semester.term];
  if (!term) throw new TypeError("School semester is not configured");
  const base = { estblYear: String(semester.year), estblSmstrSctcd: term, isApi: "Y" };
  if (!scope) return [base];
  const node = findScope(tree, scope);
  if (!node) throw new TypeError("Unknown school scope");
  const parts = scope.replace(/^scope:/, "").split("/");
  let choices: Record<string, string>[];
  if (["02", "03", "04"].includes(parts[0])) {
    choices = parts.length > 1 ? [{ estblDprtnCd: parts.at(-1)! }]
      : (node.children ?? []).map(college => ({ estblDprtnCd: college.id.split("/").at(-1)! }));
  } else if (parts[0] === "01" && parts.length > 1) choices = [{ sbjetRelmCd: parts.at(-1)! }];
  else choices = special[parts[0]] ? [special[parts[0]]] : [];
  if (!choices.length || choices.length > 64) throw new TypeError("Unbounded school query");
  return choices.map(choice => ({ ...base, ...choice }));
}

export function schoolDepartmentQuery(semester: Semester, tree: ScopeNode[], code: string) {
  function matchingScope(nodes: ScopeNode[]): string | undefined {
    for (const node of nodes) {
      if (node.id === "scope:300H" && code === "300H") return node.id;
      if (/^scope:0[234]\//.test(node.id) && node.id.split("/").at(-1) === code) return node.id;
      const child = matchingScope(node.children ?? []);
      if (child) return child;
    }
  }
  const scope = matchingScope(tree);
  return scope ? schoolQueries(semester, tree, scope)[0] : null;
}
