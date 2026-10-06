import { NextResponse, type NextRequest } from "next/server";
import { authConfig, AuthConfigurationError } from "./platform/auth/config";
import { serverAuthClient } from "./platform/auth/server";

export async function proxy(request: NextRequest) {
  let config;
  try { config = authConfig(process.env); }
  catch (error) { if (error instanceof AuthConfigurationError) return NextResponse.next(); throw error; }
  let response = NextResponse.next({ request });
  const client = serverAuthClient(config, {
    getAll: () => request.cookies.getAll(),
    setAll: (cookies, headers) => {
      for (const cookie of cookies) request.cookies.set(cookie.name, cookie.value);
      response = NextResponse.next({ request });
      for (const cookie of cookies) response.cookies.set(cookie.name, cookie.value, cookie.options);
      for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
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
export const config = { matcher: ["/account/:path*", "/auth/:path*", "/login", "/signup", "/forgot-password"] };
