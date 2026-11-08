import type { Course, NamedTimetable, Semester, ScopeNode } from "./public";
import type { CourseResults } from "./search";
export interface TimetableSemester extends Semester { count: number; coverage: string; importedAt: string; sourceUrl: string; scopes: ScopeNode[]; categories: string[]; }
export interface CatalogFreshness {
  status: "fresh" | "stale" | "refreshing" | "snapshot";
  checkedAt: string;
}
export interface LiveCourseResults extends CourseResults {
  freshness: CatalogFreshness;
  selectedCourses: Course[];
  authoritativeSelection: boolean;
}
export interface TimetableEditorData {
  semester: TimetableSemester; semesters: TimetableSemester[]; initialResults: LiveCourseResults;
  initialSaved: NamedTimetable | null; initialTimetables: NamedTimetable[]; initialSelected: Course[];
  accountState: "guest" | "ready" | "unavailable";
  draftScope?: string;
}
