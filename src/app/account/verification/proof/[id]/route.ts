import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../../../auth/context";
import { AuthError } from "../../../../../auth/public";
import { reviewerProof } from "../../../../../auth/verification";
import { proofSigner } from "../../../../../platform/auth/verification-storage";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  };
  const response = new NextResponse(null, { status: 302, headers });
  try {
    const { client } = routeAuth(request, response);
    const { id } = await params;
    const proof = await reviewerProof(client, id, objectName => proofSigner(process.env)(objectName));
    response.headers.set("Location", proof.signed_url);
    return response;
  } catch (error) {
    const denied = error instanceof AuthError &&
      ["unauthenticated", "withdrawn", "forbidden", "invalid_input"].includes(error.code);
    return new NextResponse(
      denied ? "증빙 접근 권한 또는 신청 상태를 확인할 수 없습니다."
        : "증빙 파일을 열 수 없습니다. 잠시 후 다시 시도하고 계속 실패하면 운영자에게 알려 주세요.",
      { status: denied ? 403 : 503, headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
}
