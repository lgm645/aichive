import { after, NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../../auth/context";
import { EvidenceDeliveryError, openQnaEvidenceDelivery } from "../../../../platform/qna/evidence-vault";
import { QnaError } from "../../../../qna/public";
import { publicId } from "../../../../qna/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const response = new NextResponse(); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache"); response.headers.set("Expires", "0");
  response.headers.set("X-Content-Type-Options", "nosniff"); response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  try {
    const { client } = routeAuth(request, response), revisions = request.nextUrl.searchParams.getAll("revision"), modes = request.nextUrl.searchParams.getAll("mode");
    if (revisions.length > 1 || modes.length > 1 || (modes.length && modes[0] !== "moderator")) throw new QnaError("invalid_input");
    const delivery = await openQnaEvidenceDelivery(process.env, client, publicId((await params).id),
      revisions.length ? publicId(revisions[0]) : undefined, modes[0] === "moderator" ? "moderator" : "public");
    // Keep the permit across admission, preparation, response handoff and any
    // server body backpressure. after(callback) observes server response close,
    // not client receipt. Policy B permits a started transfer to finish later.
    // No DB flag or stream enqueue is treated as proof of actual wire start.
    after(() => delivery.finishAfterResponse());
    const image = await delivery.read(request.signal);
    response.headers.set("Content-Type", image.mimeType); response.headers.set("Content-Disposition", "inline");
    return new NextResponse(image.bytes as BodyInit, { headers: response.headers });
  } catch (error) {
    response.headers.set("Content-Type", "text/plain; charset=utf-8");
    const denied = (error instanceof QnaError && ["not_found", "invalid_input", "hidden"].includes(error.code))
      || (error instanceof EvidenceDeliveryError && ["not_found", "forbidden"].includes(error.code));
    return new NextResponse("근거 이미지를 불러올 수 없습니다.", { status: denied ? 404 : 503, headers: response.headers });
  }
}
