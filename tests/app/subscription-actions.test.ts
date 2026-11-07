import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../src/app/form-response";
import ts from "typescript";
import { requireAccount } from "../../src/auth/account";
import { sameOriginMutation } from "../../src/auth/validation";
import { noticeForm } from "../../src/notices/request";
import { setSubscription } from "../../src/notices/subscriptions";
import { NoticeError } from "../../src/notices/public";
import { opaqueId } from "../../src/notices/validation";
import { messageCode, sourcePath } from "../../src/notices/navigation";

const origin = "https://aichive.example";
function route(failure?: string) {
  const calls: { name: string; args: any }[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: failure === "unauthenticated" ? null : { id: "user", email_confirmed_at: "2026-01-01Z" } }, error: null }) },
    rpc: async (name: string, args: any) => {
      if (name === "ensure_my_account") return { data: { account_id: "11111111-1111-4111-8111-111111111111", lifecycle: failure === "withdrawn" ? "withdrawn" : "active", member_verification: "unverified", verified_cohort: null }, error: null };
      calls.push({ name, args });
      if (failure) throw new NoticeError(failure as any);
      return { data: args.p_subscribed, error: null };
    },
  };
  const dependencies: Record<string, unknown> = {
    "next/server": { NextRequest, NextResponse },
    "../../form-response": { formResponse },
    "../../auth/context": { routeAuth: (_request: NextRequest, response: NextResponse) => {
      response.cookies.set("synthetic-refresh", "renewed", { httpOnly: true });
      return { config: { origin }, client };
    } },
    "../../../auth/account": { requireAccount }, "../../../auth/admin-freshness": { resourceAdminFields: [] },
    "../../../auth/validation": { sameOriginMutation }, "../../../notices/request": { noticeForm },
    "../../../notices/subscriptions": { setSubscription }, "../../../notices/public": { NoticeError },
    "../../../notices/validation": { opaqueId }, "../../../notices/navigation": { messageCode, sourcePath },
    "../../../notices/requests": { createRequest: async () => calls.push({ name: "request", args: null }) },
    "../../../notices/management": {},
  };
  const exported = {} as { POST: (request: NextRequest) => Promise<NextResponse> };
  runInNewContext(ts.transpileModule(readFileSync("src/app/notices/actions/route.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports: exported, URL, require(name: string) { assert(Object.hasOwn(dependencies, name), name); return dependencies[name]; },
  });
  return {
    calls,
    post: (operation: string, options: { json?: boolean; origin?: string; source?: string; body?: string } = {}) => exported.POST(new NextRequest(`${origin}/notices/actions`, {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", origin: options.origin ?? origin, ...(options.json === false ? {} : { accept: "application/json" }) },
      body: options.body ?? new URLSearchParams({ operation, source_id: options.source ?? "cse" }).toString(),
    })),
  };
}

test("inline subscriptions return confirmed booleans, private JSON and refreshed cookies without redirect", async () => {
  const app = route(), source = "한글,e\u0301:%/😀";
  for (const [operation, subscribed] of [["subscribe", true], ["unsubscribe", false]] as const) {
    const response = await app.post(operation, { source });
    assert.equal(response.status, 200); assert.equal(response.headers.has("location"), false);
    assert.match(response.headers.get("content-type")!, /application\/json/);
    assert.match(response.headers.get("cache-control")!, /private, no-store/);
    assert.match(response.headers.get("vary")!, /Accept/);
    assert.equal(response.cookies.get("synthetic-refresh")?.value, "renewed");
    assert.deepEqual(await response.json(), { message: subscribed ? "subscribed" : "unsubscribed", subscribed });
    assert.equal(app.calls.at(-1)?.args.p_source_id, source);
    assert.equal(app.calls.at(-1)?.args.p_subscribed, subscribed);
  }
});

test("JSON failures retain origin/account/form gates and expose only safe codes", async () => {
  for (const [failure, status] of [["unauthenticated", 401], ["withdrawn", 403], ["invalid_input", 400], ["not_found", 404], ["rate_limited", 429], ["unavailable", 503]] as const) {
    const response = await route(failure).post("subscribe");
    assert.equal(response.status, status, failure);
    assert.deepEqual(await response.json(), { message: failure });
    assert.equal(response.headers.has("location"), false);
  }
  const app = route();
  assert.equal((await app.post("subscribe", { origin: "https://attacker.example" })).status, 403);
  assert.equal((await app.post("subscribe", { body: "operation=subscribe&source_id=cse&source_id=see" })).status, 400);
  assert.equal((await app.post("request", { body: "operation=request&name=test" })).status, 400);
  assert.equal(app.calls.length, 0, "rejected JSON operations must never mutate");
});

test("legacy subscription and non-subscription forms keep their existing 303 destinations", async () => {
  const app = route();
  const response = await app.post("subscribe", { json: false });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), `${origin}/notices/sources/cse?message=subscribed`);
  const request = await app.post("request", { json: false, body: "operation=request&name=test" });
  assert.equal(request.status, 303);
  assert.equal(request.headers.get("location"), `${origin}/notices/requests?message=request_created`);
  const denied = await route("unauthenticated").post("unsubscribe", { json: false });
  assert.equal(denied.status, 303);
  assert.equal(new URL(denied.headers.get("location")!).searchParams.get("message"), "unauthenticated");
});
