import { parseCourseSearch, searchParameters, type CourseFilters } from "./search";

const keys = ["q", "type", "scope", "sort", "page", "grade", "category", "credit", "time"];

// Workspace ids and attachment host-page fields never become catalog filters.
export function restoreSearch(params: URLSearchParams) {
  const selected = new URLSearchParams();
  for (const key of keys) for (const value of params.getAll(key)) selected.append(key, value);
  return parseCourseSearch(selected);
}

export function writeSearch(url: URL, filters: CourseFilters, year: number, term: string, page: number) {
  for (const key of keys) url.searchParams.delete(key);
  for (const [key, value] of searchParameters(filters, year, term, page)) url.searchParams.append(key, value);
  // year and term are singular workspace fields.
  url.searchParams.set("year", String(year)); url.searchParams.set("term", term);
  return url;
}
