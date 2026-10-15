import type { SupabaseClient } from "@supabase/supabase-js";
import { freshAdminArgs } from "../../auth/admin-form-fixture";

/** Capture a form's target preconditions once per observed case version.
 * Replays reuse that observation; they must not silently refresh stale forms. */
export function moderationPreconditions(client: Pick<SupabaseClient, "rpc">) {
  const observed = new Map<string, Promise<{ p_expected_visibility_version: string | null; p_hide_action_id: string | null }>>();
  return async (args: Record<string, unknown>) => {
    if (!["hide", "restore"].includes(String(args.p_operation))) return args;
    const key = `${args.p_case_id}:${args.p_expected_version}`;
    let pending = observed.get(key);
    if (!pending) {
      pending = Promise.resolve(client.rpc("get_qna_moderation_case", { p_case_id: args.p_case_id })).then(({ data, error }) => ({
        p_expected_visibility_version: error ? null : data.target_visibility_version,
        p_hide_action_id: error ? null : data.restore_action_id,
      }));
      observed.set(key, pending);
    }
    const tokens = await pending;
    return { ...args, ...tokens, p_hide_action_id: args.p_operation === "restore" ? tokens.p_hide_action_id : null };
  };
}

const clients = new WeakMap<object, ReturnType<typeof moderationPreconditions>>();
const saved = new WeakMap<object, Map<string, Promise<Record<string, unknown>>>>();
export async function moderationRPC(client: Pick<SupabaseClient, "rpc">, name: string, args: Record<string, unknown> = {}) {
  if (!["moderate_qna_report", "finalize_qna_hide", "review_qna_reconsideration"].includes(name)) return client.rpc(name, args);
  let cache = saved.get(client); if (!cache) { cache = new Map(); saved.set(client, cache); }
  const key = name + JSON.stringify(args);
  if (!cache.has(key)) cache.set(key, freshAdminArgs(client, name, args));
  const authority = await cache.get(key)!;
  if (name !== "moderate_qna_report") return client.rpc(name, { ...authority, ...args });
  let prepare = clients.get(client);
  if (!prepare) { prepare = moderationPreconditions(client); clients.set(client, prepare); }
  return client.rpc(name, { ...authority, ...await prepare(args) });
}
