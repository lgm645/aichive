import "server-only";
import { createClient } from "@supabase/supabase-js";
import { authConfig, AuthConfigurationError } from "./config";

// This adapter exports only cleanup operations. It is never imported by the
// public composition/user CRUD. No client may supply attribution or a job list.
export function lifecycleCleanupAdapter(env: Record<string, string | undefined>) {
  const config = authConfig(env), secret = env.SUPABASE_SECRET_KEY;
  if (!secret || secret.startsWith("replace-")) throw new AuthConfigurationError();
  const admin = createClient(config.url, secret, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return {
    async pending() {
      const { data, error } = await admin.rpc("pending_account_cleanups");
      if (error || !Array.isArray(data)) throw new AuthConfigurationError();
      return data as Array<{ account_id: string; auth_user_id: string | null; public_attribution: "unknown" | "none" | "retained" }>;
    },
    async removeProviderIdentity(id: string) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error && error.code !== "user_not_found") throw new AuthConfigurationError();
    },
    async finishPrivateCleanup(accountId: string) {
      const { data, error } = await admin.rpc("finish_account_cleanup", { p_account_id: accountId });
      if (error || typeof data !== "boolean") throw new AuthConfigurationError();
      return data;
    },
  };
}
