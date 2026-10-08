export class AuthConfigurationError extends Error {
  constructor() { super("Authentication is unavailable."); }
}

export interface AuthConfig { url: string; publishableKey: string; origin: string; }

export function authConfig(env: Record<string, string | undefined>): AuthConfig {
  const { NEXT_PUBLIC_SUPABASE_URL: value, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, APP_ORIGIN: app } = env;
  if (!value || !key || !app || key.startsWith("replace-")) throw new AuthConfigurationError();
  try {
    const url = new URL(value), origin = new URL(app);
    for (const target of [url, origin]) {
      const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
      if ((target.protocol !== "https:" && !(loopback && target.protocol === "http:")) || target.username || target.password || target.search || target.hash || target.pathname !== "/") throw new AuthConfigurationError();
    }
    return { url: url.origin, publishableKey: key, origin: origin.origin };
  } catch { throw new AuthConfigurationError(); }
}
