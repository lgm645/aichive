import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../auth/context";
import { AuthError } from "../../../auth/public";
import { sameOriginMutation } from "../../../auth/validation";
import { readTimetable, saveTimetable, TimetableConflict } from "../../../timetable/persistence";
import { validSemester } from "../../../timetable/public";
import { findSemester } from "../../../timetable/catalog";

async function handle(request: NextRequest, write: boolean) {
  const response = new NextResponse();
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  const reply = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: response.headers });
  try {
    const { client, config } = routeAuth(request, response);
    if (!write) {
      const semester = validSemester(Number(request.nextUrl.searchParams.get("year")), request.nextUrl.searchParams.get("term"));
      const saved = await readTimetable(client, semester);
      return reply({ ...saved, courses: findSemester(semester)?.courses.filter(course => saved.codes.includes(course.code)) ?? [] });
    }
    sameOriginMutation(request.headers.get("origin"), config.origin);
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") throw new TypeError();
    const reader = request.body?.getReader();
    if (!reader) throw new TypeError();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 8192) { await reader.cancel(); throw new TypeError(); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const semester = validSemester(body.year, body.term);
    if (!findSemester(semester)) throw new TypeError();
    return reply(await saveTimetable(client, semester, body.codes, body.version));
  } catch (error) {
    if (error instanceof TimetableConflict) return reply({ error: "conflict" }, 409);
    if (error instanceof AuthError) return reply({ error: error.code }, error.code === "unauthenticated" ? 401 : error.code === "unavailable" ? 503 : 403);
    if (error instanceof TypeError || error instanceof SyntaxError) return reply({ error: "invalid_input" }, 400);
    return reply({ error: "unavailable" }, 503);
  }
}
export function GET(request: NextRequest) { return handle(request, false); }
export function POST(request: NextRequest) { return handle(request, true); }
