import { NextResponse, type NextRequest } from "next/server";
import type { CookieOptions } from "@supabase/ssr";

// A later SDK setAll may contain no headers. Preserve earlier cookie chunks and
// cache directives when constructing a new forwarded request response.
export function refreshedResponse(request: NextRequest, previous: NextResponse, values: Array<{ name: string; value: string; options: CookieOptions }>, headers: Record<string, string>) {
  for (const cookie of values) request.cookies.set(cookie.name, cookie.value);
  const response = NextResponse.next({ request });
  for (const cookie of previous.cookies.getAll()) response.cookies.set(cookie);
  for (const cookie of values) response.cookies.set(cookie.name, cookie.value, cookie.options);
  for (const name of ["Cache-Control", "Pragma", "Expires"]) {
    const value = previous.headers.get(name); if (value) response.headers.set(name, value);
  }
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}
