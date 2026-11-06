import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { authConfig } from "../auth/config";

let client: SupabaseClient | undefined;

export async function catalogRpc<T>(name: string, args: Record<string, unknown>, timeout = 8_000): Promise<T> {
  if (!client) {
    const config = authConfig(process.env);
    client = createClient(config.url, config.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  const { data, error } = await client.rpc(name, args).abortSignal(AbortSignal.timeout(timeout));
  if (error) throw new Error("Catalog database unavailable");
  return data as T;
}
