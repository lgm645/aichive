export function localIntegrationTarget(env: Record<string, string | undefined>) {
  if (env.AUTH_INTEGRATION_LOCAL !== "1") throw new Error("Explicit isolated local opt-in required");
  const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? ""), db = new URL(env.AUTH_TEST_DATABASE_URL ?? ""), origin = new URL(env.APP_ORIGIN ?? ""), mail = new URL(env.AUTH_TEST_MAIL_URL ?? "http://127.0.0.1:54324");
  for (const target of [url, db, origin, mail]) if (!["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)) throw new Error("Loopback target required");
  for (const target of [url, origin, mail]) if (target.protocol !== "http:" || target.username || target.password || target.pathname !== "/" || target.search || target.hash) throw new Error("Local HTTP origin required");
  if (url.port !== "54321" || db.port !== "54322" || mail.port !== "54324" || !["postgres:", "postgresql:"].includes(db.protocol) || db.pathname !== "/postgres" || db.search || db.hash) throw new Error("Repository local-stack ports/database required");
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, secret = env.SUPABASE_SECRET_KEY;
  if (!key || !secret || key.startsWith("replace-") || secret.startsWith("replace-")) throw new Error("Privately provision local test keys");
  return { url: url.origin, origin: origin.origin, mail: mail.origin, database: db.href, key, secret };
}
