const base = "https://aichive.invalid";
const listFields: Record<string, string[]> = {
  "/qna": ["q", "category", "page"], "/qna/my-posts": ["view", "page"],
  "/qna/reports": ["page"], "/qna/my-actions": ["page"],
  "/notices": ["q", "source", "category", "limit", "page"],
  "/notices/all": ["q", "source", "category", "limit", "page"],
  "/notices/sources": ["view", "page"], "/notices/manage": ["q", "status", "page"],
  "/qna/moderation": ["q", "status", "page"], "/admin/account-sanctions": ["q", "status", "page"],
  "/account/verification/reviewer": ["q", "status"], "/account/sanctions": ["page"],
};

// Navigation context is presentation only; never an authentication destination or authority token.
export function listContext(value: unknown, fallback = "/qna"): string {
  if (typeof value !== "string" || value.length > 3000 || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value)) return fallback;
  try {
    const url = new URL(value, base), fields = listFields[url.pathname];
    if (url.origin !== base || !Object.hasOwn(listFields, url.pathname) || url.hash || url.pathname !== value.split(/[?#]/)[0]) return fallback;
    const clean = new URLSearchParams();
    for (const key of url.searchParams.keys()) {
      if (!fields.includes(key) || url.searchParams.getAll(key).length !== 1) return fallback;
      const item = url.searchParams.get(key)!;
      if (item.length > (key === "source" ? 128 : key === "q" ? 120 : 80) || /[\u0000-\u001f\u007f]/.test(item)) return fallback;
      if (key === "page" && (!/^[1-9]\d{0,4}$/.test(item) || Number(item) > 10000)) return fallback;
      if (key === "view" && url.pathname === "/qna/my-posts" && !["questions", "answers"].includes(item)) return fallback;
      if (item) clean.set(key, item);
    }
    return url.pathname + (clean.size ? "?" + clean : "");
  } catch { return fallback; }
}

export function listLocation(path: string, query: Record<string, unknown> = {}) {
  const url = new URL(path, base), fields = listFields[url.pathname] ?? [];
  for (const key of fields) if (typeof query[key] === "string" || typeof query[key] === "number") url.searchParams.set(key, String(query[key]));
  return listContext(url.pathname + url.search, path);
}

export function withListContext(destination: string, context?: unknown) {
  if (!context) return destination;
  const safe = listContext(context, "");
  if (!safe) return destination;
  const url = new URL(destination, base);
  if (url.origin !== base || !destination.startsWith("/") || destination.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(destination)) return destination;
  url.searchParams.set("returnTo", safe);
  return url.pathname + url.search + url.hash;
}
