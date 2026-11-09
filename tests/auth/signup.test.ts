import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import ts from "typescript";
import type { AccountClient } from "../../src/auth/account";
import * as flows from "../../src/auth/flows";
import { AuthError } from "../../src/auth/public";
import { authForm } from "../../src/auth/request";
import { returnPath, sameOriginMutation } from "../../src/auth/validation";
import { errorMessageCode, messages } from "../../src/app/auth/messages";
import { providerFixture } from "./provider-fixture";
import { formResponse } from "../../src/app/form-response";
import { draftEpochCookie } from "../../src/ui/draft-store";

const origin = "https://aichive.example";
const diagnostic = "private-provider-diagnostic:not-a-public-message";
type ProviderError = { code?: string; status?: number; message: string };
function provider(error: ProviderError | null, reject = false) {
  const fixture = providerFixture();
  const client = { ...fixture.client, auth: { ...fixture.client.auth, signUp: async (input: unknown) => {
    fixture.calls.push({ method: "signUp", input });
    if (reject) throw new Error(diagnostic);
    return { data: { user: null, session: null }, error };
  } } } as unknown as AccountClient;
  return { client, calls: fixture.calls };
}
const routeCode = ts.transpileModule(readFileSync("src/app/auth/actions/route.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function actions(client: AccountClient) {
  const exports: Record<string, any> = {};
  const unused = () => assert.fail("Unrelated account operation must not run");
  const dependencies: Record<string, unknown> = {
    "next/server": { NextRequest, NextResponse },
    "node:crypto": { randomUUID },
    "../../form-response": { formResponse },
    "../context": { routeAuth: () => ({ client, config: { origin } }) },
    "../messages": { errorMessageCode },
    "../../../auth/public": { AuthError },
    "../../../auth/validation": { returnPath, sameOriginMutation },
    "../../../auth/flows": flows,
    "../../../auth/account": { setNickname: unused },
    "../../../auth/withdrawal": { withdraw: unused },
    "../../../auth/request": { authForm },
    "../../../ui/draft-store": { draftEpochCookie },
  };
  runInNewContext(routeCode, { exports, URL, require(name: string) {
    assert(Object.hasOwn(dependencies, name), name); return dependencies[name];
  } });
  return exports.POST as (request: NextRequest) => Promise<NextResponse>;
}
const request = (operation = "signup") => new NextRequest(`${origin}/auth/actions`, { method: "POST", headers: {
  origin, "content-type": "application/x-www-form-urlencoded",
}, body: new URLSearchParams({ operation, email: "student@mail.knu.ac.kr", ...(operation === "signup" && { password: "synthetic-password" }) }) });

test("native and enhanced successful logout rotate the shared UI draft marker; failure leaves it alone", async () => {
  for (const enhanced of [false, true]) {
    const fixture = providerFixture();
    const logout = () => new NextRequest(`${origin}/auth/actions`, { method: "POST", headers: {
      origin, "content-type": "application/x-www-form-urlencoded",
      ...(enhanced ? { "X-Aichive-UI": "resilient-form" } : {}),
    }, body: "operation=logout" });
    const response = await actions(fixture.client)(logout());
    const cookies = response.headers.getSetCookie();
    assert.equal(response.status, enhanced ? 200 : 303);
    assert(cookies.some(cookie => cookie.startsWith(draftEpochCookie + "=")));
    fixture.state.signoutFails = true;
    const failed = await actions(fixture.client)(logout());
    assert(!failed.headers.getSetCookie().some(cookie => cookie.startsWith(draftEpochCookie + "=")));
  }
});

test("school and non-school signup addresses preserve the same PKCE redirect and no privilege metadata", async () => {
  for (const email of ["student@knu.ac.kr", "student@mail.knu.ac.kr", "person@gmail.com"]) {
    const fixture = provider(null);
    await flows.signup(fixture.client, origin, ` ${email} `, "synthetic-password");
    assert.deepEqual(fixture.calls, [{ method: "signUp", input: {
      email, password: "synthetic-password", options: { emailRedirectTo: `${origin}/auth/confirm` },
    } }]);
  }
});

test("real signup POST routes delivery, throttle, validation and service errors without false success or private diagnostics", async () => {
  const cases: Array<[string | undefined, number | undefined, string]> = [
    ["email_address_not_authorized", 403, "email_delivery_unavailable"],
    ["email_provider_disabled", 422, "email_delivery_unavailable"],
    ["signup_disabled", 422, "email_delivery_unavailable"],
    ["over_email_send_rate_limit", 429, "email_rate_limited"],
    ["over_request_rate_limit", 429, "email_rate_limited"],
    [undefined, 429, "email_rate_limited"],
    ["weak_password", 422, "invalid_input"],
    ["email_address_invalid", 422, "invalid_input"],
    ["validation_failed", 422, "invalid_input"],
    ["unexpected_failure", 500, "unavailable"],
    ["user_already_exists", 503, "unavailable"],
    [undefined, 400, "unavailable"],
    [undefined, undefined, "unavailable"],
  ];
  for (const [code, status, expected] of cases) {
    const fixture = provider({ code, status, message: diagnostic });
    const response = await actions(fixture.client)(request());
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), `${origin}/signup?message=${expected}&next=%2Faccount%2Fprofile`);
    assert.match(response.headers.get("cache-control")!, /private, no-store/);
    assert(messages[expected]);
    assert(!JSON.stringify([...response.headers]).includes(diagnostic));
    assert.equal(await response.text(), "");
    assert.equal(fixture.calls.length, 1, "Never retry or send extra mail automatically");
  }
  const failed = await actions(provider(null, true).client)(request());
  assert.equal(failed.headers.get("location"), `${origin}/signup?message=unavailable&next=%2Faccount%2Fprofile`);
});

test("known and unknown account signup responses stay generic and expose no account identity", async () => {
  for (const error of [null, ...["user_already_exists", "email_exists"].map(code => ({ code, status: 422, message: diagnostic }))]) {
    const response = await actions(provider(error).client)(request());
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), `${origin}/signup?message=signup_sent&next=%2Faccount%2Fprofile`);
    assert.equal(await response.text(), "");
    assert(!JSON.stringify([...response.headers]).includes(diagnostic));
  }
});

test("confirmation resend uses the original PKCE callback and a uniform response even when the provider throttles", async () => {
  for (const error of [null, { code: "over_email_send_rate_limit", status: 429, message: diagnostic }, { code: "user_not_found", status: 404, message: diagnostic }]) {
    const { client, calls } = provider(null);
    const resend = async (input: unknown) => {
      calls.push({ method: "resend", input });
      return { data: { user: null, session: null }, error };
    };
    const fixture = { ...client, auth: { ...client.auth, resend } } as AccountClient;
    const response = await actions(fixture)(request("resend_signup"));
    assert.equal(response.headers.get("location"), `${origin}/signup?message=signup_resend_requested&next=%2Faccount%2Fprofile`);
    assert.match(response.headers.get("cache-control")!, /private, no-store/);
    assert.deepEqual(calls, [{ method: "resend", input: {
      type: "signup", email: "student@mail.knu.ac.kr", options: { emailRedirectTo: `${origin}/auth/confirm` },
    } }]);
    assert(!JSON.stringify([...response.headers]).includes(diagnostic));
  }
});

test("failed login retains its safe task destination and rejects foreign destinations", async () => {
  for (const [next, expected] of [["/qna/new", "/qna/new"], ["https://elsewhere.example/private", "/account/profile"], ["//elsewhere.example", "/account/profile"]]) {
    const fixture = providerFixture(); fixture.state.loginFails = true;
    const response = await actions(fixture.client)(new NextRequest(`${origin}/auth/actions`, { method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ operation: "login", email: "student@knu.ac.kr", password: "synthetic-password", next }) }));
    const destination = new URL(response.headers.get("location")!);
    assert.equal(destination.origin, origin); assert.equal(destination.pathname, "/login");
    assert.equal(destination.searchParams.get("message"), "unauthenticated");
    assert.equal(destination.searchParams.get("next"), expected);
    assert(!JSON.stringify([...response.headers]).includes("private-provider-detail"));
    assert.equal(fixture.calls.filter(call => call.method === "signInWithPassword").length, 1);
  }
});

test("native resend validation errors return to the open resend form", async () => {
  const fixture = provider(null);
  const response = await actions(fixture.client)(new NextRequest(`${origin}/auth/actions?next=%2Fqna%2Fnew`, {
    method: "POST",
    headers: { origin, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ operation: "resend_signup", email: "student@localhost" }),
  }));
  assert.equal(response.status, 303);
  const destination = new URL(response.headers.get("location")!);
  assert.equal(destination.pathname, "/signup");
  assert.equal(destination.searchParams.get("message"), "invalid_input");
  assert.equal(destination.searchParams.get("view"), "resend");
  assert.equal(destination.searchParams.get("next"), "/qna/new");
  assert.equal(fixture.calls.length, 0);
});

test("mail routing retains a local task without adding authority fields to signup", async () => {
  const fixture = provider(null);
  const response = await actions(fixture.client)(new NextRequest(`${origin}/auth/actions?next=%2Fqna%2Fnew`, { method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ operation: "signup", email: "student@knu.ac.kr", password: "synthetic-password" }) }));
  assert.equal(new URL(response.headers.get("location")!).searchParams.get("next"), "/qna/new");
  const cookie = response.cookies.get("aichive-return"); assert.equal(cookie?.value, "/qna/new");
  assert.deepEqual(fixture.calls[0], { method: "signUp", input: { email: "student@knu.ac.kr", password: "synthetic-password", options: { emailRedirectTo: `${origin}/auth/confirm` } } });
});
