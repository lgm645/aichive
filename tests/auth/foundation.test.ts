import assert from "node:assert/strict";
import test from "node:test";
import { authConfig, AuthConfigurationError } from "../../src/platform/auth/config";
import { normalizeNickname } from "../../src/auth/nickname";
import { callbackCode, emailInput, passwordInput, returnPath, sameOriginMutation } from "../../src/auth/validation";
import { databaseFixture, userA, userB, unconfirmed } from "./database-fixture";

test("Auth config fails closed and permits only explicit safe origins", () => {
  assert.throws(() => authConfig({}), AuthConfigurationError);
  const config = { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-public", APP_ORIGIN: "http://localhost:3000" };
  assert.equal(authConfig(config).origin, "http://localhost:3000");
  for (const origin of ["http://example.com", "https://user:secret@example.com", "https://example.com/path", "javascript:alert(1)"]) assert.throws(() => authConfig({ ...config, APP_ORIGIN: origin }));
  assert.throws(() => authConfig({ ...config, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "replace-placeholder" }));
});

test("Approved nickname Unicode normalization/length/character policy", () => {
  assert.equal(normalizeNickname("  ＡＢ１２  "), "AB12");
  for (const value of ["감자도리", "𐐀𐐁", "٢٣", "፩፪", "௰௱", "a_-2"]) assert.equal(normalizeNickname(value), value);
  assert.equal(normalizeNickname("a".repeat(20)).length, 20);
  for (const value of ["a", "a".repeat(21), "two words", "A😀", "a\u0000", "a.b", "a\u200b", "a\nB", null]) assert.throws(() => normalizeNickname(value));
});

test("Non-school email and safe password/redirect/origin validation", () => {
  assert.equal(emailInput(" me@gmail.com "), "me@gmail.com");
  assert.equal(passwordInput(" password "), " password ");
  assert.throws(() => passwordInput("short"));
  for (const value of ["//evil.example", "/\\evil", "https://evil.example", "/%2f%2fevil", "/account/profile?next=https://evil"]) assert.equal(returnPath(value), "/account/profile");
  assert.equal(returnPath("/"), "/");
  assert.throws(() => callbackCode("bad code"));
  assert.throws(() => sameOriginMutation("https://evil.example", "http://localhost:3000"));
});

test("Memory SQL foundation: stable identity, separate state, initial RLS, unchanged notice tables", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    const account = await asUser(userA, async (tx) => (await tx.query<{ value: Record<string, unknown> }>("select public.ensure_my_account() as value")).rows[0].value);
    assert.equal(account.lifecycle, "active"); assert.equal(account.member_verification, "unverified");
    const again = await asUser(userA, async (tx) => (await tx.query<{ value: Record<string, unknown> }>("select public.ensure_my_account() as value")).rows[0].value);
    assert.equal(account.account_id, again.account_id); assert.notEqual(account.account_id, userA);
    await assert.rejects(asUser(unconfirmed, tx => tx.query("select public.ensure_my_account()")), /Authentication required/);
    const tables = (await db.query<{ relname: string; relrowsecurity: boolean }>("select relname,relrowsecurity from pg_class where relname in ('account_profiles','accounts','nickname_claims')")).rows;
    assert.equal(tables.length, 3); assert.ok(tables.every(t => t.relrowsecurity));
    assert.deepEqual((await db.query<{ cmd: string }>("select cmd from pg_policies where tablename='account_profiles' order by cmd")).rows.map(r => r.cmd), ["DELETE", "INSERT", "SELECT", "UPDATE"]);
    assert.equal((await db.query<{ count: number }>("select count(*)::int as count from notices")).rows[0].count, 0);
    assert.equal((await db.query("select * from app_meta where key='last_refresh'")).rows.length, 1);
  } finally { await db.close(); }
});

test("Memory SQL nickname atomic collisions, normalized uniqueness, rollback and no cooldown", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const user of [userA, userB]) await asUser(user, tx => tx.query("select public.ensure_my_account()"));
    const attempts = await Promise.allSettled([userA, userB].map(user => asUser(user, tx => tx.query("select public.set_my_nickname($1)", ["Ｃｏｌｌｉｓｉｏｎ"]))));
    assert.equal(attempts.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(attempts.filter(r => r.status === "rejected").length, 1);
    assert.equal((await db.query("select * from auth_private.nickname_claims")).rows.length, 1);
    const loser = attempts[0].status === "rejected" ? userA : userB;
    await assert.rejects(asUser(loser, tx => tx.query("select public.set_my_nickname($1)", ["collision"])), /duplicate key/);
    await asUser(loser, tx => tx.query("select public.set_my_nickname($1)", ["OtherName"]));
    await assert.rejects(asUser(loser, tx => tx.query("select public.set_my_nickname($1)", ["COLLISION"])), /duplicate key/);
    assert.equal((await asUser(loser, tx => tx.query<{ nickname: string }>("select nickname from public.account_profiles"))).rows[0].nickname, "OtherName");
    for (const nickname of ["Changed", "ChangedAgain", "፩፪", "𐐀𐐁"]) await asUser(loser, tx => tx.query("select public.set_my_nickname($1)", [nickname]));
    const winner = loser === userA ? userB : userA;
    await asUser(loser, tx => tx.query("select public.set_my_nickname($1)", ["FreshLoser"]));
    for (const [upper, lower] of [["ΑΒ", "αβ"], ["𐐀𐐁", "𐐨𐐩"], ["ΟΣ", "ος"], ["Straße", "STRASSE"]]) {
      await asUser(winner, tx => tx.query("select public.set_my_nickname($1)", [upper]));
      await assert.rejects(asUser(loser, tx => tx.query("select public.set_my_nickname($1)", [lower])), /duplicate key/);
    }
    await assert.rejects(asUser(loser, tx => tx.query("select public.set_my_nickname($1)", ["A😀"])), /Invalid nickname/);
  } finally { await db.close(); }
});

test("Memory non-owner roles cannot read another profile or mutate private state", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const user of [userA, userB]) {
      await asUser(user, tx => tx.query("select public.ensure_my_account()"));
      await asUser(user, tx => tx.query("select public.set_my_nickname($1)", [user === userA ? "OwnerA" : "OwnerB"]));
    }
    await assert.rejects(asUser(null, tx => tx.query("select * from public.account_profiles")), /permission denied/);
    const visible = await asUser(userA, tx => tx.query<{ nickname: string }>("select nickname from public.account_profiles"));
    assert.deepEqual(visible.rows.map(r => r.nickname), ["OwnerA"]);
    await assert.rejects(asUser(userA, tx => tx.query("update auth_private.member_verifications set state='verified'")), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("update public.account_profiles set account_id=$1", [userB])), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("select public.finish_account_cleanup($1)", [userB])), /permission denied/);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    assert.equal((await asUser(userA, tx => tx.query("select * from public.account_profiles"))).rows.length, 0);
    await assert.rejects(asUser(userA, tx => tx.query("select public.ensure_my_account()")), /Account withdrawn/);
  } finally { await db.close(); }
});
