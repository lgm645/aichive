import { setTimeout as delay } from "node:timers/promises";
import { SchoolCatalogError, sectionLimit } from "../platform/timetable/school";
import { semesterKey, type Course, type Semester } from "./public";

export interface CatalogCache {
  courses: Course[] | null;
  status: "fresh" | "stale" | "refreshing";
  checked_at: string | null;
  retry_at?: string | null;
}
type Failure = "upstream" | "invalid" | "timeout" | "unavailable";
export interface CatalogStore {
  read: (semester: Semester, scope: string) => Promise<CatalogCache>;
  claim: (semester: Semester, scope: string) => Promise<{ claimed: true; token: string; queries: Record<string, string>[] }
    | { claimed: false; status: CatalogCache["status"] }>;
  admit: (token: string) => Promise<{ admitted: boolean; wait_ms: number }>;
  publish: (token: string, courses: Course[]) => Promise<unknown>;
  fail: (token: string, error: Failure) => Promise<unknown>;
}

export function createCatalogRefresh(
  store: CatalogStore,
  fetchCourses: (semester: Semester, query: Record<string, string>, signal: AbortSignal) => Promise<Course[]>,
) {
  const inFlight = new Map<string, Promise<CatalogCache>>();
  async function refresh(semester: Semester, scope: string, initial: CatalogCache): Promise<CatalogCache> {
    const read = () => store.read(semester, scope);
    const stale = { ...initial, status: "stale" } as const;
    try {
      const claim = await store.claim(semester, scope);
      if (!claim.claimed) {
        if (claim.status === "refreshing") await delay(800);
        const current = await read();
        return claim.status === "refreshing" && current.status === "stale"
          && !current.retry_at ? { ...current, status: "refreshing" } : current;
      }
      const { token, queries } = claim;
      const signal = AbortSignal.timeout(75_000);
      try {
        if (!Array.isArray(queries) || queries.length < 1 || queries.length > 64) throw new SchoolCatalogError("invalid");
        const courses = new Map<string, Course>();
        for (const query of queries) {
          while (true) {
            signal.throwIfAborted();
            const gate = await store.admit(token);
            if (gate.admitted) break;
            await delay(gate.wait_ms, undefined, { signal });
          }
          for (const course of await fetchCourses(semester, query, signal)) {
            const previous = courses.get(course.code);
            const current = { ...course, sourceOrder: previous?.sourceOrder ?? courses.size };
            if (previous && JSON.stringify(previous) !== JSON.stringify(current)) throw new SchoolCatalogError("invalid");
            courses.set(course.code, current);
            if (courses.size > sectionLimit) throw new SchoolCatalogError("invalid");
          }
        }
        if (!scope && !courses.size) throw new SchoolCatalogError("invalid");
        signal.throwIfAborted();
        await store.publish(token, [...courses.values()]);
      } catch (error) {
        const failure = signal.aborted ? "timeout" : error instanceof SchoolCatalogError ? error.code : "unavailable";
        await store.fail(token, failure).catch(() => undefined);
      }
      return await read();
    } catch { return stale; }
  }

  return async function lookup(semester: Semester, scope: string, enabled: boolean): Promise<CatalogCache> {
    const key = `${semesterKey(semester)}:${scope}`;
    const pending = inFlight.get(key);
    if (pending) return pending;
    const cache = await store.read(semester, scope);
    if (!enabled || cache.status === "fresh" || (cache.retry_at && Date.parse(cache.retry_at) > Date.now())) return cache;
    const shared = inFlight.get(key);
    if (shared) return shared;
    const result = refresh(semester, scope, cache).finally(() => inFlight.delete(key));
    inFlight.set(key, result);
    return result;
  };
}
