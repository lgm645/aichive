"use client";

import { createBrowserClient } from "@supabase/ssr";
import { authConfig } from "./config";

// Only publishable configuration belongs in browser code. No administration key.
export function browserAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const config = authConfig({ NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, APP_ORIGIN: window.location.origin });
  return createBrowserClient(config.url, config.publishableKey, { cookieOptions: { path: "/", sameSite: "lax", secure: window.location.protocol === "https:" } });
}
