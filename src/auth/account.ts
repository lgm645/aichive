import type { SupabaseClient } from "@supabase/supabase-js";
import { AuthError, type Account, type Profile, type PublicIdentity } from "./public";
import { normalizeNickname } from "./nickname";

export type AccountClient = Pick<SupabaseClient, "auth" | "rpc" | "from">;

export function accountValue(value: unknown): Account {
  if (!value || typeof value !== "object") throw new AuthError("unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.account_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.account_id) || !["active", "withdrawn"].includes(String(row.lifecycle)) || !["unverified", "verified", "revoked"].includes(String(row.member_verification)) || (row.verified_cohort !== null && !Number.isInteger(row.verified_cohort))) throw new AuthError("unavailable");
  return { account_id: row.account_id, lifecycle: row.lifecycle as Account["lifecycle"], member_verification: row.member_verification as Account["member_verification"], verified_cohort: row.verified_cohort as number | null };
}

export async function verifiedUser(client: AccountClient) {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user || !data.user.email_confirmed_at) throw new AuthError("unauthenticated");
  return data.user;
}

export async function requireAccount(client: AccountClient): Promise<Account> {
  await verifiedUser(client);
  const { data, error } = await client.rpc("ensure_my_account");
  if (error) throw new AuthError(error.code === "P0002" ? "withdrawn" : "unavailable");
  const account = accountValue(data);
  if (account.lifecycle !== "active") throw new AuthError("withdrawn");
  return account;
}

export async function ownProfile(client: AccountClient): Promise<Profile | null> {
  const account = await requireAccount(client);
  const { data, error } = await client.from("account_profiles").select("account_id,nickname").eq("account_id", account.account_id).maybeSingle();
  if (error) throw new AuthError("unavailable");
  if (!data) return null;
  if (data.account_id !== account.account_id || typeof data.nickname !== "string") throw new AuthError("unavailable");
  return { account_id: account.account_id, nickname: data.nickname };
}

export async function setNickname(client: AccountClient, input: unknown): Promise<Profile> {
  const account = await requireAccount(client);
  const nickname = normalizeNickname(input);
  const { data, error } = await client.rpc("set_my_nickname", { p_nickname: nickname });
  if (error) throw new AuthError(error.code === "23505" ? "nickname_taken" : error.code === "P0002" ? "withdrawn" : "invalid_input");
  if (typeof data !== "string") throw new AuthError("unavailable");
  return { account_id: account.account_id, nickname: data };
}

export function publicIdentity(account: Account, profile: Profile): PublicIdentity {
  if (profile.account_id !== account.account_id) throw new AuthError("forbidden");
  return { nickname: profile.nickname, cohort: account.member_verification === "verified" ? account.verified_cohort : null, withdrawn: account.lifecycle === "withdrawn" };
}
