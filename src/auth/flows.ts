import { createHash, randomBytes } from "node:crypto";
import type { AccountClient } from "./account";
import { requireAccount } from "./account";
import { AuthError } from "./public";
import { callbackCode, emailInput, passwordInput, returnPath } from "./validation";

export const recoveryCookie = "aichive-recovery";
export const recoveryLifetime = 15 * 60;
export function recoveryHash(token: unknown): string {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new AuthError("invalid_recovery");
  return createHash("sha256").update(token).digest("hex");
}

export async function signup(client: AccountClient, origin: string, email: unknown, password: unknown) {
  const { error } = await client.auth.signUp({ email: emailInput(email), password: passwordInput(password), options: { emailRedirectTo: `${origin}/auth/confirm` } })
    .catch(() => { throw new AuthError("unavailable"); });
  if (!error) return;
  // Expose only actionable categories, never provider diagnostics or account existence.
  if (error.status && error.status >= 500) throw new AuthError("unavailable");
  if (error.code === "user_already_exists" || error.code === "email_exists") return;
  if (error.status === 429 || error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") throw new AuthError("email_rate_limited");
  if (error.code === "email_address_not_authorized" || error.code === "email_provider_disabled" || error.code === "signup_disabled") throw new AuthError("email_delivery_unavailable");
  if (error.code === "weak_password" || error.code === "email_address_invalid" || error.code === "validation_failed") throw new AuthError("invalid_input");
  throw new AuthError("unavailable");
}

export async function resendSignup(client: AccountClient, origin: string, email: unknown) {
  const address = emailInput(email);
  // Keep the response uniform for confirmed, pending, unknown and throttled addresses.
  // The provider keeps its own rate limits and only resends pending confirmations.
  await client.auth.resend({
    type: "signup", email: address, options: { emailRedirectTo: `${origin}/auth/confirm` },
  }).catch(() => undefined);
}

export async function login(client: AccountClient, email: unknown, password: unknown, next: unknown) {
  const { error } = await client.auth.signInWithPassword({ email: emailInput(email), password: passwordInput(password) });
  if (error) throw new AuthError("unauthenticated");
  try { await requireAccount(client); }
  catch (failure) {
    await client.auth.signOut({ scope: "local" }).catch(() => undefined);
    throw failure;
  }
  return returnPath(next);
}

export async function requestRecovery(client: AccountClient, origin: string, email: unknown) {
  const address = emailInput(email);
  // A single response for known, unknown, withdrawn or rate-limited addresses.
  // Network failures use the same response; the user can request a fresh email.
  await client.auth.resetPasswordForEmail(address, { redirectTo: `${origin}/auth/confirm?intent=recovery` }).catch(() => undefined);
}

export async function confirmEmail(client: AccountClient, code: unknown, intent: unknown, next: unknown, flowId: unknown = null) {
  if (flowId !== null && (typeof flowId !== "string" || !/^[A-Za-z0-9_-]{8,64}$/.test(flowId))) throw new AuthError("invalid_recovery");
  const { error } = await client.auth.exchangeCodeForSession(callbackCode(code), flowId ? { flowId: flowId as string } : undefined);
  if (error) throw new AuthError("invalid_recovery");
  await requireAccount(client);
  if (intent !== "recovery") return { path: returnPath(next), recovery: null };
  // Intent is routing only. PKCE exchange, fresh verified identity and a DB-owned
  // single-use grant authorize the subsequent update, never client redirectType.
  const token = randomBytes(32).toString("base64url");
  const { error: grantError } = await client.rpc("create_my_password_recovery", { p_token_hash: recoveryHash(token) });
  if (grantError) throw new AuthError("invalid_recovery");
  return { path: "/account/reset-password", recovery: token };
}

export async function updateRecoveredPassword(client: AccountClient, token: unknown, password: unknown) {
  const value = passwordInput(password), hash = recoveryHash(token);
  await requireAccount(client);
  const { data, error } = await client.rpc("consume_my_password_recovery", { p_token_hash: hash });
  if (error || data !== true) throw new AuthError("invalid_recovery");
  // Consume before contacting the provider. An interrupted update requires a new
  // recovery email rather than allowing replay of an uncertain successful update.
  const { error: updateError } = await client.auth.updateUser({ password: value });
  if (updateError) throw new AuthError("invalid_recovery");
  const { error: logoutError } = await client.auth.signOut({ scope: "global" });
  if (logoutError) throw new AuthError("unavailable");
}

export async function logout(client: AccountClient) {
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new AuthError("unavailable");
}
