import { AuthError } from "./public";

export function emailInput(value: unknown): string {
  if (typeof value !== "string" || value.length > 254) throw new AuthError("invalid_input");
  const email = value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AuthError("invalid_input");
  return email;
}

export function passwordInput(value: unknown): string {
  // Mirror the isolated Auth provider's configured minimum; do not trim passwords.
  if (typeof value !== "string" || value.length < 8 || value.length > 128) throw new AuthError("invalid_input");
  return value;
}

export function returnPath(value: unknown): string {
  return typeof value === "string" && (["/", "/account/profile", "/account", "/qna", "/qna/new", "/qna/my-posts", "/qna/my-posts?view=answers", "/notices", "/notices/all", "/notices/sources", "/notices/requests", "/notices/manage", "/timetable"].includes(value)
    || /^\/account\/notifications(?:\?event=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})?$/.test(value)
    || /^\/notices\/sources\/[A-Za-z0-9_-]{1,128}$/.test(value)
    || /^\/qna\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) ? value : "/account/profile";
}

export function callbackCode(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{8,512}$/.test(value)) throw new AuthError("invalid_recovery");
  return value;
}

export function sameOriginMutation(origin: string | null, expected: string): void {
  if (origin !== expected) throw new AuthError("forbidden");
}
