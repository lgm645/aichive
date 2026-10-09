import { NextResponse, type NextRequest } from "next/server";
import { authConfig, AuthConfigurationError } from "./platform/auth/config";
import { serverAuthClient } from "./platform/auth/server";
import { refreshedResponse } from "./platform/auth/cookie-response";

export async function proxy(request: NextRequest) {
  let config;
  try { config = authConfig(process.env); }
  catch (error) {
    if (!(error instanceof AuthConfigurationError)) throw error;
    const response = NextResponse.next(); response.headers.set("Cache-Control", "private, no-store"); return response;
  }
  let response = NextResponse.next({ request });
  const client = serverAuthClient(config, {
    getAll: () => request.cookies.getAll(),
    setAll: (cookies, headers) => {
      response = refreshedResponse(request, response, cookies, headers);
    },
  });
  try { await client.auth.getClaims(); }
  catch { /* Route/service gates still deny unverifiable identity; never trust request cookies. */ }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

// Public notice/RSS/refresh routes keep their existing behavior and cache contracts.
export const config = { matcher: ["/account/:path*", "/auth/:path*", "/qna/:path*", "/notices/:path*", "/login", "/signup", "/forgot-password"] };
