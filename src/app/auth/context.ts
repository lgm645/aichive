import "server-only";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { authConfig } from "../../platform/auth/config";
import { serverAuthClient } from "../../platform/auth/server";

export function routeAuth(request: NextRequest, response: NextResponse) {
  const config = authConfig(process.env);
  const client = serverAuthClient(config, {
    getAll: () => request.cookies.getAll(),
    setAll: (values, headers) => {
      for (const { name, value, options } of values) {
        request.cookies.set(name, value);
        response.cookies.set(name, value, options);
      }
      for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
    },
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return { config, client };
}

export async function pageAuth() {
  const config = authConfig(process.env), jar = await cookies();
  return serverAuthClient(config, {
    getAll: () => jar.getAll(),
    // Server components cannot persist refreshed cookies. The scoped proxy does so.
    setAll: () => undefined,
  });
}

export function authConfigured(): boolean {
  try { authConfig(process.env); return true; } catch { return false; }
}
