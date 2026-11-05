import { NextRequest, NextResponse } from "next/server";
import { searchCourses } from "../../../timetable/catalog";
import { validSemester } from "../../../timetable/public";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const semester = validSemester(Number(params.get("year")), params.get("term"));
    const query = params.get("q") ?? "", department = params.get("department") ?? "", page = Number(params.get("page") ?? 1);
    if (query.length > 100 || department.length > 160 || !Number.isInteger(page) || page < 1 || page > 10000) throw new TypeError();
    return NextResponse.json(searchCourses(semester, query, department, page));
  } catch { return NextResponse.json({ error: "invalid_search" }, { status: 400 }); }
}
