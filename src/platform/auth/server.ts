import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import type { AuthConfig } from "./config";

// New client per request: cookies, token state and cache headers must never be shared.
export function serverAuthClient(config: AuthConfig, cookies: CookieMethodsServer) {
  return createServerClient(config.url, config.publishableKey, {
    cookies,
    cookieOptions: { path: "/", sameSite: "lax", secure: config.origin.startsWith("https:") },
  });
}
