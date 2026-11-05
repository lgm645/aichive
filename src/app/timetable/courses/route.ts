import { NextRequest, NextResponse } from "next/server";
import { searchCourses } from "../../../timetable/catalog";
import { validSemester } from "../../../timetable/public";
import { parseCourseSearch } from "../../../timetable/search";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const semester = validSemester(Number(params.get("year")), params.get("term"));
    const { filters, page } = parseCourseSearch(params);
    return NextResponse.json(searchCourses(semester, filters, page));
  } catch { return NextResponse.json({ error: "invalid_search" }, { status: 400 }); }
}
