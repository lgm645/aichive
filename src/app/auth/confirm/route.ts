import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../context";
import { errorMessageCode } from "../messages";
import { confirmEmail, recoveryCookie, recoveryLifetime } from "../../../auth/flows";

export async function GET(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  let path = "/login", origin = request.nextUrl.origin;
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    const result = await confirmEmail(client, request.nextUrl.searchParams.get("code"), request.nextUrl.searchParams.get("intent"), request.nextUrl.searchParams.get("next") ?? request.cookies.get("aichive-return")?.value, request.nextUrl.searchParams.get("sb_flow_id"));
    path = result.path;
    if (!result.recovery) response.cookies.set("aichive-return", "", { path: "/", maxAge: 0 });
    if (result.recovery) response.cookies.set(recoveryCookie, result.recovery, { httpOnly: true, secure: origin.startsWith("https:"), sameSite: "lax", path: "/", maxAge: recoveryLifetime });
  } catch (error) { path = `/login?message=${errorMessageCode(error)}`; }
  response.headers.set("Location", new URL(path, origin).href);
  return response;
}
