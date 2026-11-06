import { NextRequest, NextResponse } from "next/server";
import { lookupTimetableCourses } from "../../../timetable/live-catalog";
import { courseCodes, validSemester } from "../../../timetable/public";
import { parseCourseSearch } from "../../../timetable/search";

export const maxDuration = 120;
const headers = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  try {
    const params = new URLSearchParams(request.nextUrl.searchParams);
    const codes = courseCodes(params.getAll("selected"));
    params.delete("selected");
    const semester = validSemester(Number(params.get("year")), params.get("term"));
    const { filters, page } = parseCourseSearch(params);
    return NextResponse.json(await lookupTimetableCourses(semester, filters, page, codes), { headers });
  } catch (error) {
    return error instanceof TypeError
      ? NextResponse.json({ error: "invalid_search" }, { status: 400, headers })
      : NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}
