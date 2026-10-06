import type { AccountClient } from "../../src/auth/account";
import { userA } from "./database-fixture";

export function providerFixture() {
  const calls: Array<{ method: string; input?: unknown }> = [];
  const state = { verified: true, withdrawn: false, invalidCode: false, codeUsed: false, passwordUpdated: false, grant: "", updateFails: false, signoutFails: false, loginFails: false, recoveryFails: false };
  const record = (method: string, input?: unknown) => calls.push({ method, input });
  const account = { account_id: "44444444-4444-4444-8444-444444444444", lifecycle: "active", member_verification: "unverified", verified_cohort: null };
  const client = {
    auth: {
      getUser: async () => { record("getUser"); return { data: { user: { id: userA, email_confirmed_at: state.verified ? "2026-10-07" : null, user_metadata: { member_verification: "verified", account_id: "forged" } } }, error: null }; },
      signUp: async (input: unknown) => { record("signUp", input); return { error: null }; },
      signInWithPassword: async (input: unknown) => { record("signInWithPassword", input); return { error: state.loginFails ? { message: "private-provider-detail" } : null }; },
      resetPasswordForEmail: async (email: unknown, options: unknown) => { record("resetPasswordForEmail", { email, options }); return { error: state.recoveryFails ? { message: "unknown address" } : null }; },
      exchangeCodeForSession: async (code: unknown) => { record("exchangeCodeForSession", code); const error = state.invalidCode || state.codeUsed ? { message: "expired or used" } : null; state.codeUsed = true; return { error, data: { redirectType: "client-controlled" } }; },
      updateUser: async (input: unknown) => { record("updateUser", input); state.passwordUpdated = !state.updateFails; return { error: state.updateFails ? { message: "private-provider-detail" } : null }; },
      signOut: async (input: unknown) => { record("signOut", input); return { error: state.signoutFails ? { message: "network" } : null }; },
    },
    rpc: async (method: string, input?: { p_token_hash?: string }) => {
      record(method, input);
      if (method === "ensure_my_account") return state.withdrawn ? { data: null, error: { code: "P0002" } } : { data: account, error: null };
      if (method === "create_my_password_recovery") { state.grant = input?.p_token_hash ?? ""; return { data: null, error: null }; }
      if (method === "consume_my_password_recovery") { const ok = !!state.grant && state.grant === input?.p_token_hash; if (ok) state.grant = ""; return { data: ok, error: null }; }
      throw new Error("Unexpected provider fixture operation");
    },
  } as unknown as AccountClient;
  return { client, calls, state, account };
}
