import assert from "node:assert/strict";
import test from "node:test";
import { login, logout, signup, confirmEmail, requestRecovery } from "../../src/auth/flows";
import { requireAccount } from "../../src/auth/account";
import { AuthError } from "../../src/auth/public";
import { providerFixture } from "./provider-fixture";

test("Signup forwards non-school address to provider without privilege metadata", async () => {
  const { client, calls } = providerFixture();
  await signup(client, "http://localhost:3000", " person@gmail.com ", "safe-password");
  assert.deepEqual(calls, [{ method: "signUp", input: { email: "person@gmail.com", password: "safe-password", options: { emailRedirectTo: "http://localhost:3000/auth/confirm" } } }]);
});

test("Verified login uses current account gate and ignores editable privilege metadata", async () => {
  const { client, calls } = providerFixture();
  assert.equal(await login(client, "me@example.org", "safe-password", "https://evil.example"), "/account/profile");
  assert.deepEqual(calls.map(c => c.method), ["signInWithPassword", "getUser", "ensure_my_account"]);
  assert.equal((await requireAccount(client)).member_verification, "unverified");
});

test("Unconfirmed and withdrawn login deny access and clear local session", async () => {
  for (const field of ["verified", "withdrawn"] as const) {
    const { client, state, calls } = providerFixture(); state[field] = field === "withdrawn";
    await assert.rejects(login(client, "me@example.org", "safe-password", "/"), (e: unknown) => e instanceof AuthError && e.code === (field === "verified" ? "unauthenticated" : "withdrawn"));
    assert.deepEqual(calls.at(-1), { method: "signOut", input: { scope: "local" } });
  }
});

test("Confirmation rejects malformed, expired and replayed provider code; never promotes member", async () => {
  const { client, calls } = providerFixture();
  await assert.rejects(confirmEmail(client, "bad code", null, "/"), AuthError); assert.equal(calls.length, 0);
  await assert.rejects(confirmEmail(client, "valid-code-123", null, "/", "../foreign-flow"), AuthError); assert.equal(calls.length, 0);
  assert.deepEqual(await confirmEmail(client, "valid-code-123", null, "/"), { path: "/", recovery: null });
  assert.equal((await requireAccount(client)).member_verification, "unverified");
  await assert.rejects(confirmEmail(client, "valid-code-123", null, "/"), (e: unknown) => e instanceof AuthError && e.code === "invalid_recovery");
  const expired = providerFixture(); expired.state.invalidCode = true;
  await assert.rejects(confirmEmail(expired.client, "expired-code-123", null, "/"), AuthError);
  assert.ok(!expired.calls.some(c => c.method === "ensure_my_account"));
});

test("Recovery requests have identical outcomes for provider known/unknown failures", async () => {
  for (const failure of [false, true]) {
    const { client, state, calls } = providerFixture(); state.recoveryFails = failure;
    assert.equal(await requestRecovery(client, "http://localhost:3000", "me@example.org"), undefined);
    assert.deepEqual(calls[0], { method: "resetPasswordForEmail", input: { email: "me@example.org", options: { redirectTo: "http://localhost:3000/auth/confirm?intent=recovery" } } });
  }
});

test("Explicit logout is local and safe provider errors contain no private diagnostics", async () => {
  const f = providerFixture(); await logout(f.client); assert.deepEqual(f.calls[0].input, { scope: "local" });
  f.state.signoutFails = true; await assert.rejects(logout(f.client), (e: unknown) => e instanceof AuthError && e.message === "unavailable");
});
