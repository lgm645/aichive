import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../../auth/context";
import { publicEvidence } from "../../../../qna/evidence";
import { QnaError } from "../../../../qna/public";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const response = new NextResponse(); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("X-Content-Type-Options", "nosniff"); response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  try {
    const { client } = routeAuth(request, response), revisions = request.nextUrl.searchParams.getAll("revision");
    if (revisions.length > 1) throw new QnaError("invalid_input");
    const image = await publicEvidence(client, (await params).id, revisions[0]);
    response.headers.set("Content-Type", image.mimeType); response.headers.set("Content-Disposition", "inline");
    return new NextResponse(image.bytes as BodyInit, { headers: response.headers });
  } catch (error) {
    response.headers.set("Content-Type", "text/plain; charset=utf-8");
    return new NextResponse("근거 이미지를 불러올 수 없습니다.", { status: error instanceof QnaError && ["not_found", "invalid_input"].includes(error.code) ? 404 : 503, headers: response.headers });
  }
}
