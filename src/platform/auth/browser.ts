"use client";

import { createBrowserClient } from "@supabase/ssr";

// Only publishable configuration belongs in browser code. No administration key.
export function browserAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || key.startsWith("replace-")) throw new Error("Authentication is unavailable.");
  return createBrowserClient(url, key, { cookieOptions: { path: "/", sameSite: "lax", secure: window.location.protocol === "https:" } });
}
