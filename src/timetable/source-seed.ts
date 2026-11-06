import { schoolQueries } from "./school-query";
import type { CourseCatalog, ScopeNode } from "./public";

export function catalogSourceSeed(catalog: CourseCatalog): string {
  return catalog.semesters.map(semester => {
    const queries: Record<string, Record<string, string>[]> = { "": schoolQueries(semester, semester.scopes ?? [], "") };
    function visit(nodes: ScopeNode[]) { for (const node of nodes) { queries[node.id] = schoolQueries(semester, semester.scopes ?? [], node.id); visit(node.children ?? []); } }
    visit(semester.scopes ?? []);
    const json = (value: unknown) => `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`;
    return `insert into timetable_private.catalog_sources(year,term,baseline_count,queries) values(${semester.year},'${semester.term}',${semester.courses.length},${json(queries)});`;
  }).join("\n");
}
