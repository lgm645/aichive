import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { localIntegrationTarget } from "./target";

// Real Next HTTP/SSR/proxy + local provider; not a browser engine or npm test.
async function run() {
  let target;
  try { target = localIntegrationTarget(process.env); }
  catch { console.log("BLOCKED real Auth HTTP: isolated local opt-in/stack/keys unavailable"); process.exitCode = 2; return; }
  const admin = createClient(target.url, target.secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const sql = postgres(target.database, { max: 1, connect_timeout: 5 });
  const ids: string[] = [], accounts: string[] = [];
  const tag = randomBytes(6).toString("hex"), password = randomBytes(24).toString("base64url");
  const makeBrowser = () => {
    const jar = new Map<string, string>();
    const sdk = createServerClient(target.url, target.key, { cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: values => { for (const v of values) if (v.options.maxAge === 0) jar.delete(v.name); else jar.set(v.name, v.value); },
    } });
    const request = async (path: string, fields?: Record<string, string>) => {
      const response = await fetch(new URL(path, target.origin), {
        method: fields ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(15000),
        headers: { Cookie: [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; "),
          ...(fields ? { Origin: target.origin, "Content-Type": "application/x-www-form-urlencoded" } : {}) },
        body: fields ? new URLSearchParams(fields) : undefined,
      });
      for (const raw of response.headers.getSetCookie()) {
        const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split);
        const value = decodeURIComponent(pair.slice(split + 1));
        if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value);
      }
      assert.match(response.headers.get("cache-control") ?? "", /private/);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
      if (response.headers.has("location")) assert.equal(new URL(response.headers.get("location")!).origin, target.origin);
      return response;
    };
    return { jar, sdk, request };
  };
  try {
    const a = makeBrowser(), b = makeBrowser();
    for (const [label, browser] of [["a", a], ["b", b]] as const) {
      const email = `issue9-http-${tag}-${label}@example.invalid`;
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      assert.ok(created.data.user && !created.error); ids.push(created.data.user.id);
      const login = await browser.request("/auth/actions", { operation: "login", email, password, next: "/account/profile" });
      assert.equal(login.status, 303); assert.equal(new URL(login.headers.get("location")!).pathname, "/account/profile");
      assert.ok(browser.jar.size); assert.equal((await browser.sdk.auth.getUser()).data.user?.id, created.data.user.id);
      const account = await browser.sdk.rpc("ensure_my_account"); assert.ok(account.data?.account_id && !account.error); accounts.push(account.data.account_id);
      const profile = await browser.request("/auth/actions", { operation: "profile", nickname: `http_${label}_${tag}` });
      assert.match(profile.headers.get("location") ?? "", /profile_saved/);
    }
    assert.match(await (await a.request("/account/profile")).text(), new RegExp(`http_a_${tag}`));
    const bHtml = await (await b.request("/account/profile")).text();
    assert.match(bHtml, new RegExp(`http_b_${tag}`)); assert.doesNotMatch(bHtml, new RegExp(`http_a_${tag}`));
    console.log("PASS real Auth HTTP: login Set-Cookie propagation, SSR ownership and separate private/no-store responses");

    const normalizedName = `00${tag}`;
    assert.match((await a.request("/auth/actions", { operation: "profile", nickname: normalizedName })).headers.get("location") ?? "", /profile_saved/);
    const collision = await b.request("/auth/actions", { operation: "profile", nickname: String.fromCodePoint(0x1ccf0).repeat(2) + tag });
    assert.match(collision.headers.get("location") ?? "", /nickname_taken/);
    assert.match(await (await b.request("/account/profile")).text(), new RegExp(`http_b_${tag}`));
    assert.equal((await sql`select nickname_key from auth_private.nickname_claims where account_id=${accounts[0]}`)[0].nickname_key, normalizedName);
    assert.match((await a.request("/auth/actions", { operation: "profile", nickname: `http_a_${tag}` })).headers.get("location") ?? "", /profile_saved/);
    console.log("PASS real Auth HTTP: outlined-digit collision denied through Next owner mutation, losing previous SSR nickname preserved");

    // Expire only the cached fixture session timestamp; keep genuine provider
    // access/refresh tokens unchanged. This forces the SDK refresh path without
    // forging claims or waiting for the normal provider JWT lifetime.
    const session = (await a.sdk.auth.getSession()).data.session; assert.ok(session);
    const prefix = `sb-${new URL(target.url).hostname.split(".")[0]}-auth-token`;
    for (const name of [...a.jar.keys()]) if (name === prefix || name.startsWith(`${prefix}.`)) a.jar.delete(name);
    const encoded = "base64-" + Buffer.from(JSON.stringify({ ...session, expires_at: 1 })).toString("base64url");
    if (encoded.length <= 3180) a.jar.set(prefix, encoded);
    else for (let i = 0; i * 3180 < encoded.length; i++) a.jar.set(`${prefix}.${i}`, encoded.slice(i * 3180, (i + 1) * 3180));
    const refreshed = await a.request("/account/profile");
    assert.match(await refreshed.text(), new RegExp(`http_a_${tag}`));
    assert.ok(refreshed.headers.getSetCookie().some(c => c.startsWith(prefix)));
    const freshSession = (await a.sdk.auth.getSession()).data.session; assert.ok(freshSession);
    assert.notEqual(freshSession.refresh_token, session.refresh_token); assert.ok((freshSession.expires_at ?? 0) > Date.now() / 1000);
    console.log("PASS real Auth HTTP: proxy refresh rotates actual provider refresh token and propagates response cookies to SSR/client");

    const forged = await a.request("/auth/actions", { operation: "profile", nickname: "forged", account_id: accounts[1] });
    assert.match(forged.headers.get("location") ?? "", /invalid_input/);
    const stale = makeBrowser(); for (const [name, value] of a.jar) stale.jar.set(name, value);
    const withdrawn = await a.request("/auth/actions", { operation: "withdraw", confirm: "withdraw" });
    assert.match(withdrawn.headers.get("location") ?? "", /withdrawn_done/);
    assert.doesNotMatch(await (await stale.request("/account/profile")).text(), new RegExp(`http_a_${tag}`));
    const logout = await b.request("/auth/actions", { operation: "logout" }); assert.equal(logout.status, 303);
    assert.equal((await b.sdk.auth.getUser()).data.user, null);
    assert.doesNotMatch(await (await b.request("/account/profile")).text(), new RegExp(`http_b_${tag}`));
    console.log("PASS real Auth HTTP: forged owner form rejected, withdrawn stale cookies denied and logout cleared identity");
  } finally {
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    if (accounts.length) await sql.begin(async tx => {
      for (const table of ["password_recoveries", "cleanup_jobs", "nickname_claims", "account_profiles", "archive_identity", "account_capabilities", "operational_restrictions", "member_verifications"]) await tx.unsafe(`delete from ${table === "account_profiles" ? "public" : "auth_private"}.${table} where account_id = any($1::uuid[])`, [accounts]);
      await tx`delete from auth_private.accounts where account_id = any(${accounts}::uuid[])`;
    });
    await sql.end();
  }
}
run().catch((error: unknown) => {
  const e = error as { name?: string; code?: string; stack?: string };
  console.error(JSON.stringify({ result: "FAIL real local Auth HTTP", errorClass: e.name, code: e.code,
    source: e.stack?.match(/http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true }));
  process.exitCode = 1;
});
