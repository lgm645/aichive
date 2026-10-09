import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../../../auth/context";
import { defaultSourceCatalog } from "../../../../notices/default-catalog";
import { messageCode } from "../../../../notices/navigation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const response = new NextResponse(null);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("X-Content-Type-Options", "nosniff");
  let body: unknown, status = 200;
  try {
    const { client } = routeAuth(request, response);
    body = await defaultSourceCatalog(client, request.nextUrl.searchParams);
  } catch (error) {
    const code = messageCode(error);
    status = code === "unauthenticated" ? 401 : ["forbidden", "withdrawn"].includes(code) ? 403 : code === "invalid_input" ? 400 : 503;
    body = { error: code };
  }
  // Preserve any refreshed SSR cookies and auth cache headers from routeAuth.
  return NextResponse.json(body, { status, headers: response.headers });
}
