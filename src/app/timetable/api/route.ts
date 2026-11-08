import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../auth/context";
import { accountDraftScope } from "../../draft-scope";
import { AuthError } from "../../../auth/public";
import { sameOriginMutation } from "../../../auth/validation";
import { deleteNamedTimetable, readNamedTimetable, readTimetable, saveNamedTimetable, saveTimetable, TimetableConflict, TimetableError } from "../../../timetable/persistence";
import { validSemester } from "../../../timetable/public";
import { findSemester } from "../../../timetable/catalog";
import { prepareTimetableAttachment, timetableEditorData } from "../../../timetable/server";
import { lookupSavedCourses } from "../../../timetable/live-catalog";

export const maxDuration = 120;

async function handle(request: NextRequest, write: boolean) {
  const response = new NextResponse();
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  const reply = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: response.headers });
  try {
    const { client, config } = routeAuth(request, response);
    if (!write) {
      if (request.nextUrl.searchParams.get("id")) {
        const saved = await readNamedTimetable(client, request.nextUrl.searchParams.get("id"));
        const { courses } = await lookupSavedCourses(saved, saved.codes);
        return reply({ ...saved, courses });
      }
      const semester = validSemester(Number(request.nextUrl.searchParams.get("year")), request.nextUrl.searchParams.get("term"));
      if (request.nextUrl.searchParams.get("workspace") === "1") {
        const data = await timetableEditorData(client, semester);
        data.draftScope = data.accountState === "ready" ? await accountDraftScope(client) : data.accountState === "guest" ? "guest" : undefined;
        return reply(data);
      }
      const saved = await readTimetable(client, semester);
      const { courses } = await lookupSavedCourses(semester, saved.codes);
      return reply({ ...saved, courses });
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
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError();
    if (body.operation === "attach") {
      if (Object.keys(body).some(key => !["operation", "id", "version", "appearance"].includes(key))) throw new TypeError();
      return reply(await prepareTimetableAttachment(client, body));
    }
    if (body.operation === "delete") {
      if (Object.keys(body).some(key => !["operation", "id", "version"].includes(key))) throw new TypeError();
      await deleteNamedTimetable(client, body.id, body.version); return reply({ deleted: true });
    }
    const semester = validSemester(body.year, body.term);
    if (!findSemester(semester)) throw new TypeError();
    if (body.operation === "save") {
      if (Object.keys(body).some(key => !["operation", "id", "year", "term", "name", "codes", "version"].includes(key))) throw new TypeError();
      return reply(await saveNamedTimetable(client, body));
    }
    if (body.operation !== undefined || Object.keys(body).some(key => !["year", "term", "codes", "version"].includes(key))) throw new TypeError();
    return reply(await saveTimetable(client, semester, body.codes, body.version));
  } catch (error) {
    if (error instanceof TimetableConflict) return reply({ error: "conflict" }, 409);
    if (error instanceof TimetableError) return reply({ error: error.code }, error.code === "not_found" ? 404 : 409);
    if (error instanceof AuthError) return reply({ error: error.code }, error.code === "unauthenticated" ? 401 : error.code === "unavailable" ? 503 : 403);
    if (error instanceof TypeError || error instanceof SyntaxError) return reply({ error: "invalid_input" }, 400);
    return reply({ error: "unavailable" }, 503);
  }
}
export function GET(request: NextRequest) { return handle(request, false); }
export function POST(request: NextRequest) { return handle(request, true); }
