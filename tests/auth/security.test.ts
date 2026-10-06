import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { authForm } from "../../src/auth/request";
import { sameOriginMutation } from "../../src/auth/validation";
import { requireAccount, type AccountClient } from "../../src/auth/account";
import { refreshedResponse } from "../../src/platform/auth/cookie-response";
import { providerFixture } from "./provider-fixture";

test("Mutation boundary rejects missing/cross-site origin, oversized/chunked/multipart and forged fields", async () => {
  for (const value of [null, "null", "https://evil.example", "http://localhost:3000.evil.example"]) assert.throws(() => sameOriginMutation(value, "http://localhost:3000"));
  const request = (body: string, type = "application/x-www-form-urlencoded") => new Request("http://localhost:3000/auth/actions", { method: "POST", headers: { "content-type": type }, body });
  for (const body of ["operation=profile&nickname=Owner&account_id=forged", "operation=profile&nickname=Owner&verified_cohort=26", "operation=profile&nickname=Owner&nickname=Other", "operation=withdraw&confirm=withdraw&capability=admin", "operation=__proto__", "operation=profile&nickname=" + "a".repeat(9000)]) await assert.rejects(authForm(request(body)));
  await assert.rejects(authForm(request("operation=profile", "multipart/form-data")));
  assert.equal((await authForm(request("operation=profile&nickname=Owner"))).form.get("nickname"), "Owner");
});

test("Cookie refresh preserves earlier chunks/cache headers and does not share users", () => {
  const a = new NextRequest("http://localhost:3000/account/profile"), b = new NextRequest("http://localhost:3000/account/profile");
  const first = refreshedResponse(a, NextResponse.next(), [{ name: "session.0", value: "user-a", options: { path: "/" } }], { "Cache-Control": "private, no-store", Expires: "0", Pragma: "no-cache" });
  const second = refreshedResponse(a, first, [{ name: "session.1", value: "chunk", options: { path: "/" } }], {});
  assert.equal(second.cookies.get("session.0")?.value, "user-a"); assert.equal(second.cookies.get("session.1")?.value, "chunk");
  assert.equal(second.headers.get("cache-control"), "private, no-store"); assert.equal(second.headers.get("expires"), "0"); assert.equal(a.cookies.get("session.0")?.value, "user-a");
  assert.equal(b.cookies.getAll().length, 0); assert.equal(NextResponse.next().cookies.getAll().length, 0);
});

test("Forged cookie metadata cannot bypass verified provider identity or withdrawn gate", async () => {
  const f = providerFixture(); let rpcCalled = false;
  const client = { ...f.client, auth: { ...f.client.auth, getUser: async () => ({ data: { user: { id: "forged", email_confirmed_at: "fake" } }, error: { message: "invalid signature" } }) }, rpc: async () => { rpcCalled = true; return { data: f.account, error: null }; } } as unknown as AccountClient;
  await assert.rejects(requireAccount(client), /unauthenticated/); assert.equal(rpcCalled, false);
  f.state.withdrawn = true; await assert.rejects(requireAccount(f.client), /withdrawn/);
});
