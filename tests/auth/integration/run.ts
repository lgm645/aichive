import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readdir } from "node:fs/promises";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { confirmEmail, login, logout, recoveryHash, requestRecovery, signup, updateRecoveredPassword } from "../../../src/auth/flows";
import { requireAccount, setNickname } from "../../../src/auth/account";
import { withdraw } from "../../../src/auth/withdrawal";
import { localIntegrationTarget } from "./target";

// Explicit opt-in, real LOCAL Supabase/PostgreSQL/Mailpit only. Never part of npm test.
async function run() {
  let target;
  try { target = localIntegrationTarget(process.env); }
  catch { console.log("BLOCKED actual Supabase integration: isolated local opt-in/stack/keys unavailable"); process.exitCode = 2; return; }
  const admin = createClient(target.url, target.secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const sql = postgres(target.database, { max: 1, connect_timeout: 5 });
  const ids: string[] = [], accounts: string[] = [];
  const makeClient = () => {
    const jar = new Map<string, string>();
    return createServerClient(target.url, target.key, { cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: values => { for (const v of values) { if (v.options.maxAge === 0) jar.delete(v.name); else jar.set(v.name, v.value); } } } });
  };
  const pass = (name: string) => console.log(`PASS local integration: ${name}`);
  const tag = randomBytes(6).toString("hex"), email = `issue9-${tag}@example.invalid`, password = randomBytes(24).toString("base64url");
  const seenMail = new Set<string>();
  const mailCallback = async (subject: string) => {
    for (let attempt = 0; attempt < 40; attempt++) {
      const response = await fetch(`${target.mail}/view/latest.html?query=${encodeURIComponent(`to:${email} subject:${subject}`)}`, { signal: AbortSignal.timeout(3000) });
      if (response.ok) {
        const html = await response.text(), href = html.match(/href="([^"]*\/auth\/v1\/verify[^\"]*)"/i)?.[1]?.replace(/&amp;/g, "&");
        if (href && !seenMail.has(href)) {
          seenMail.add(href);
          const verify = new URL(href);
          assert.equal(verify.origin, target.url); assert.equal(verify.pathname, "/auth/v1/verify");
          const checked = await fetch(verify, { redirect: "manual", signal: AbortSignal.timeout(5000) });
          const callback = new URL(checked.headers.get("location") ?? "");
          assert.equal(callback.origin, target.origin); assert.equal(callback.pathname, "/auth/confirm");
          assert.ok(callback.searchParams.get("code")); return callback;
        }
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error("Local mail unavailable");
  };
  try {
    const applied = await sql<{ version: string }[]>`select version from supabase_migrations.schema_migrations`;
    const files = (await readdir("supabase/migrations")).filter(f => f.endsWith(".sql"));
    for (const file of files) assert.ok(applied.some(r => r.version === file.split("_")[0]));
    pass("canonical migration versions present (CLI apply/retry must be recorded separately)");

    const a = makeClient();
    await signup(a, target.origin, email, password);
    const confirm = await mailCallback("Confirm");
    await confirmEmail(a, confirm.searchParams.get("code"), null, "/", confirm.searchParams.get("sb_flow_id"));
    const user = (await a.auth.getUser()).data.user; assert.ok(user); ids.push(user.id);
    const accountA = await requireAccount(a); accounts.push(accountA.account_id); assert.equal(accountA.member_verification, "unverified");
    await assert.rejects(confirmEmail(a, confirm.searchParams.get("code"), null, "/"));
    pass("real non-school signup/mail/PKCE confirmation/replay/member separation");

    const bEmail = `issue9-${tag}-b@example.invalid`;
    const created = await admin.auth.admin.createUser({ email: bEmail, password, email_confirm: true });
    assert.ok(created.data.user && !created.error); ids.push(created.data.user.id);
    const b = makeClient(); await login(b, bEmail, password, "/"); const accountB = await requireAccount(b); accounts.push(accountB.account_id);
    await logout(b); assert.equal((await b.auth.getUser()).data.user, null);
    await login(b, bEmail, password, "/");
    pass("real login/logout and fresh server identity");
    const nickname = `race_${tag}`;
    const outcomes = await Promise.allSettled([setNickname(a, nickname), setNickname(b, nickname.toUpperCase())]);
    assert.equal(outcomes.filter(o => o.status === "fulfilled").length, 1); assert.equal(outcomes.filter(o => o.status === "rejected").length, 1);
    await setNickname(a, `ownerA_${tag}`); await setNickname(b, `ownerB_${tag}`);
    const anon = createClient(target.url, target.key, { auth: { persistSession: false } });
    assert.ok((await anon.from("account_profiles").select("*")).error);
    assert.equal((await b.from("account_profiles").select("*").eq("account_id", accountA.account_id)).data?.length, 0);
    assert.equal((await a.from("account_profiles").select("*").eq("account_id", accountB.account_id)).data?.length, 0);
    assert.ok((await b.from("account_profiles").update({ account_id: accountA.account_id, nickname: "forged" }).eq("account_id", accountB.account_id)).error);
    assert.ok((await a.rpc("finish_account_cleanup", { p_account_id: accountB.account_id })).error);
    assert.ok((await a.rpc("withdraw_my_account", { p_account_id: accountB.account_id })).error);
    const edited = await a.auth.updateUser({ data: { account_id: accountB.account_id, member_verification: "verified", verified_cohort: 26, capability: "admin" } });
    assert.equal(edited.error, null);
    const unchanged = await requireAccount(a); assert.equal(unchanged.account_id, accountA.account_id); assert.equal(unchanged.member_verification, "unverified"); assert.equal(unchanged.verified_cohort, null);
    // Trusted fixture promotion does not grant another owner's resource access.
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${accountB.account_id}`;
    assert.equal((await b.from("account_profiles").select("*").eq("account_id", accountA.account_id)).data?.length, 0);
    pass("real PostgREST JWT ownership/grants/forged mutation/concurrent DB unique collision");

    for (const role of ["anon", "authenticated"]) {
      const conn = postgres(target.database, { max: 1 });
      try {
        for (const table of ["accounts", "member_verifications", "operational_restrictions", "account_capabilities", "archive_identity", "nickname_claims", "cleanup_jobs", "password_recoveries"]) await assert.rejects(conn.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx`select set_config('request.jwt.claim.sub', ${user.id}, true)`; await tx.unsafe(`select * from auth_private.${table}`); }), (e: unknown) => !!e && typeof e === "object" && "code" in e && e.code === "42501");
        for (const statement of ["update auth_private.member_verifications set state='verified',verified_cohort=26", "update auth_private.operational_restrictions set restricted=false", "insert into auth_private.account_capabilities values(gen_random_uuid(),'admin')", "update auth_private.accounts set lifecycle='active'", "update auth_private.archive_identity set public_attribution='none'", "select public.pending_account_cleanups()"])
          await assert.rejects(conn.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx`select set_config('request.jwt.claim.sub', ${user.id}, true)`; await tx.unsafe(statement); }), (e: unknown) => !!e && typeof e === "object" && "code" in e && e.code === "42501");
      } finally { await conn.end(); }
    }
    pass("real PostgreSQL non-owner private-table reads/privileged mutations denied; editable metadata and member verification cannot forge ownership/privilege");

    // Local provider email throttling remains active; wait its configured interval.
    await new Promise(resolve => setTimeout(resolve, 1500));
    await requestRecovery(a, target.origin, email);
    const recovery = await mailCallback("Reset");
    const grant = await confirmEmail(a, recovery.searchParams.get("code"), "recovery", "/", recovery.searchParams.get("sb_flow_id"));
    assert.ok(grant.recovery);
    await assert.rejects(confirmEmail(a, recovery.searchParams.get("code"), "recovery", "/", recovery.searchParams.get("sb_flow_id")));
    // Age only this generated fixture's grant; no provider/session policy change.
    await sql`update auth_private.password_recoveries set expires_at=clock_timestamp()-interval '1 second'
      where account_id=${accountA.account_id} and token_hash=${recoveryHash(grant.recovery)}`;
    await assert.rejects(updateRecoveredPassword(a, grant.recovery, password));
    pass("real recovery callback replay and expired owner grant denial");
    await new Promise(resolve => setTimeout(resolve, 1500));
    await requestRecovery(a, target.origin, email);
    const freshRecovery = await mailCallback("Reset");
    const freshGrant = await confirmEmail(a, freshRecovery.searchParams.get("code"), "recovery", "/", freshRecovery.searchParams.get("sb_flow_id"));
    assert.ok(freshGrant.recovery); const nextPassword = randomBytes(24).toString("base64url");
    await updateRecoveredPassword(a, freshGrant.recovery, nextPassword);
    const retry = makeClient(); await login(retry, email, nextPassword, "/");
    await assert.rejects(updateRecoveredPassword(retry, freshGrant.recovery, nextPassword));
    // Raw token is used only to construct a stale-JWT client, never as identity authority.
    const session = (await retry.auth.getSession()).data.session; assert.ok(session);
    const stale = createClient(target.url, target.key, { global: { headers: { Authorization: `Bearer ${session.access_token}` } }, auth: { persistSession: false } });
    await withdraw(retry);
    assert.ok((await stale.rpc("ensure_my_account")).error);
    assert.equal((await stale.from("account_profiles").select("*")).data?.length, 0);
    await assert.rejects(login(makeClient(), email, nextPassword, "/"));
    pass("real recovery/password/global signout/old-JWT withdrawal gate");
  } finally {
    // Remove only this run's synthetic identities/rows; never reset/drop a stack.
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    if (accounts.length) await sql.begin(async tx => {
      for (const table of ["password_recoveries", "cleanup_jobs", "nickname_claims", "account_profiles", "archive_identity", "account_capabilities", "operational_restrictions", "member_verifications"]) await tx.unsafe(`delete from ${table === "account_profiles" ? "public" : "auth_private"}.${table} where account_id = any($1::uuid[])`, [accounts]);
      await tx`delete from auth_private.accounts where account_id = any(${accounts}::uuid[])`;
    });
    await sql.end();
  }
}
run().catch(() => { console.error("FAIL isolated local integration (sensitive provider/mail/SQL details suppressed)"); process.exitCode = 1; });
