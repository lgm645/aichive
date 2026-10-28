import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { databaseFixture, userA, userB } from "./database-fixture";
import { operatorCommand, operatorTarget } from "../../src/admin/operator";

test("operator CLI refuses wrong projects, missing confirmation, arbitrary targets and invalid commands", () => {
  const env = { AICHIVE_ADMIN_PROJECT_REF: "local-test", AICHIVE_ADMIN_LOCAL: "1", AICHIVE_ADMIN_DATABASE_URL: "postgres://operator:synthetic@127.0.0.1:5432/synthetic",
    AICHIVE_ADMIN_PRIMARY_ACCOUNT_ID: userA, AICHIVE_ADMIN_BACKUP_ACCOUNT_ID: userB };
  assert.equal(operatorCommand(env, []).command, "preview");
  assert.throws(() => operatorTarget({ ...env, AICHIVE_ADMIN_LOCAL: "0" }), /ADMIN_LOCAL_OPT_IN_REQUIRED/);
  for (const database of ["https://example.invalid", "postgres://operator:synthetic@evil.invalid/postgres", "postgres://operator:synthetic@db.lghltubfcrtfiumgscpa.supabase.co/postgres"]) {
    assert.throws(() => operatorTarget({ ...env, AICHIVE_ADMIN_DATABASE_URL: database }));
  }
  assert.throws(() => operatorCommand({ ...env, AICHIVE_ADMIN_BACKUP_ACCOUNT_ID: userA }, []), /DISTINCT/);
  assert.throws(() => operatorCommand(env, ["initialize"]), /INVALID_ID/);
  assert.throws(() => operatorCommand(env, ["initialize", "--yes"]), /INVALID_COMMAND/);
  const operation = randomUUID(), ready = { ...env, AICHIVE_ADMIN_OPERATION_ID: operation, AICHIVE_ADMIN_CONFIRM: `initialize:${operation}`,
    AICHIVE_ADMIN_FINGERPRINT: "a".repeat(32), AICHIVE_ADMIN_PREVIEWED_AT: new Date().toISOString() };
  assert.equal(operatorCommand(ready, ["initialize"]).operation, operation);
  assert.throws(() => operatorCommand({ ...ready, AICHIVE_ADMIN_CONFIRM: "yes" }, ["initialize"]), /CONFIRM_REQUIRED/);
  assert.throws(() => operatorCommand({ ...ready, AICHIVE_ADMIN_CONFIRM: `revoke:${operation}`, AICHIVE_ADMIN_TARGET_ACCOUNT_ID: randomUUID() }, ["revoke"]), /NOT_IN_ROSTER/);
  assert.throws(() => operatorCommand(env, ["purge"]), /CONFIRM_REQUIRED/);
});

async function fixture() {
  const f = await databaseFixture();
  for (const [user, name] of [[userA, "운영자하나"], [userB, "운영자둘"]]) {
    await f.asUser(user, tx => tx.query("select public.ensure_my_account()"));
    await f.asUser(user, tx => tx.query("select public.set_my_nickname($1)", [name]));
  }
  const rows = (await f.db.query<{ account_id: string; auth_user_id: string }>("select account_id,auth_user_id from auth_private.accounts")).rows;
  const a = rows.find(r => r.auth_user_id === userA)!.account_id, b = rows.find(r => r.auth_user_id === userB)!.account_id;
  const op = <T>(query: string, params: unknown[] = []) => f.db.transaction(async tx => {
    await tx.exec("set local role aichive_admin_operator"); return (await tx.query<{ value: T }>(query, params)).rows[0]?.value;
  });
  const preview = (primary: string | null = a, backup: string | null = b) => op<{ fingerprint: string; previewed_at: string; state: unknown }>(
    "select auth_private.preview_admin_operator('local-test',$1,$2) value", [primary, backup]);
  const apply = async (action = "initialize", target: string | null = null, id = randomUUID(), p?: Awaited<ReturnType<typeof preview>>, primary: string | null = a, backup: string | null = b) => {
    const view = p ?? await preview(primary, backup);
    return op<{ replayed: boolean; results: { changed_count: number }[] }>("select auth_private.apply_admin_operator('local-test',$1,$2,$3,$4,$5,$6,$7) value",
      [primary, backup, action, target, id, view.fingerprint, view.previewed_at]);
  };
  return { ...f, a, b, op, preview, apply };
}

test("synthetic operator initialization is atomic, private, state-bound and cannot replay authority", async () => {
  const f = await fixture();
  try {
    const { db, a, b, asUser, op, preview, apply } = f;
    for (const role of ["anon", "authenticated", "service_role"]) {
      await assert.rejects(db.transaction(async tx => { await tx.exec(`set local role ${role}`);
        await tx.query("select auth_private.preview_admin_operator('local-test',$1,$2)", [a, b]); }), /permission denied/);
    }
    await assert.rejects(op("select * from auth_private.admin_installation"), /permission denied/);
    await assert.rejects(op("insert into auth_private.account_capabilities(account_id,capability) values($1,'capability_manager')", [a]), /permission denied/);
    await assert.rejects(asUser(userA, tx => tx.query("select public.my_admin_operator_audit()")), /ADMIN_AUDIT_DENIED/);
    const stale = await preview();
    await db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [a]);
    await assert.rejects(apply("initialize", null, randomUUID(), stale), /ADMIN_STATE_CHANGED/);
    const expired = await preview(); expired.previewed_at = "2020-01-01T00:00:00Z";
    await assert.rejects(apply("initialize", null, randomUUID(), expired), /ADMIN_PREVIEW_EXPIRED/);
    await db.query("update auth.users set email_confirmed_at=null where id=$1", [userB]);
    await assert.rejects(apply(), /ADMIN_ACCOUNT_INELIGIBLE/);
    await db.query("update auth.users set email_confirmed_at=now() where id=$1", [userB]);
    await db.query("insert into auth_private.account_capabilities(account_id,capability) values($1,'capability_manager')", [a]);
    await assert.rejects(apply(), /ADMIN_UNEXPECTED_CAPABILITY/);
    await db.query("delete from auth_private.account_capabilities where account_id=$1", [a]);
    // Failure after some inserts must roll back the roster, both users and audit.
    await db.exec("create function auth_private.test_admin_failure() returns trigger language plpgsql as $$begin if new.capability='qna_moderator' then raise exception 'synthetic failure'; end if; return new; end$$; create trigger test_admin_failure before insert on auth_private.account_capabilities for each row execute function auth_private.test_admin_failure();");
    await assert.rejects(apply(), /synthetic failure/);
    assert.equal((await db.query("select * from auth_private.account_capabilities")).rows.length, 0);
    assert.equal((await db.query("select * from auth_private.admin_operator_events")).rows.length, 0);
    assert.equal((await db.query<{ initialized: boolean }>("select initialized from auth_private.admin_installation")).rows[0].initialized, false);
    await db.exec("drop trigger test_admin_failure on auth_private.account_capabilities; drop function auth_private.test_admin_failure()");
    const id = randomUUID(), receipt = await apply("initialize", null, id);
    assert.deepEqual(receipt.results.map(r => r.changed_count), [4, 4]);
    assert.equal((await db.query("select * from auth_private.account_capabilities")).rows.length, 8);
    const before = (await db.query("select * from auth_private.account_capabilities order by account_id,capability")).rows;
    assert.equal((await apply("initialize", null, id)).replayed, true);
    await assert.rejects(apply(), /ADMIN_ALREADY_INITIALIZED/);
    await assert.rejects(apply("revoke", a, id), /ADMIN_OPERATION_CONFLICT/);
    assert.deepEqual((await db.query("select * from auth_private.account_capabilities order by account_id,capability")).rows, before);
    assert.equal((await asUser(userA, tx => tx.query<{ value: boolean }>("select public.has_verification_reviewer() value"))).rows[0].value, true);
    assert.equal((await asUser(userA, tx => tx.query<{ value: unknown[] }>("select public.my_admin_operator_audit() value"))).rows[0].value.length, 2);
    await apply("revoke", a);
    assert.equal((await asUser(userA, tx => tx.query<{ value: boolean }>("select public.has_verification_reviewer() value"))).rows[0].value, false);
    await assert.rejects(asUser(userA, tx => tx.query("select public.my_admin_operator_audit()")), /ADMIN_AUDIT_DENIED/);
    // Historical initialize receipt returns only its result; no deleted grant reappears.
    await apply("initialize", null, id);
    assert.equal((await db.query("select * from auth_private.account_capabilities where account_id=$1", [a])).rows.length, 0);
    await apply("restore", a);
    const after = (await db.query<{ grant_version: string }>("select grant_version from auth_private.account_capabilities where account_id=$1", [a])).rows;
    assert.equal(after.length, 4);
    for (const row of after) assert.ok(!before.some(old => (old as { grant_version: string }).grant_version === row.grant_version));
    assert.equal((await db.query<{ state: string }>("select state from auth_private.member_verifications where account_id=$1", [a])).rows[0].state, "unverified");
    await db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [b]);
    await apply("revoke", b); // Emergency removal never depends on target eligibility.
    await assert.rejects(apply("restore", b), /ADMIN_ACCOUNT_INELIGIBLE/);
  } finally { await f.db.close(); }
});

test("operator audit expires and unlinks withdrawn accounts without reopening bootstrap or replay", async () => {
  const f = await fixture();
  try {
    const id = randomUUID(); await f.apply("initialize", null, id);
    const otherSlotOperation = randomUUID(); await f.apply("revoke", f.b, otherSlotOperation);
    await f.db.query("update auth_private.accounts set lifecycle='withdrawn',withdrawn_at=now()-interval '91 days' where account_id=$1", [f.a]);
    const visible = await f.op<{ account_id: string | null }[]>("select auth_private.read_admin_operator_audit(1) value");
    assert.equal(visible.filter(r => r.account_id === f.a).length, 0);
    await f.op("select auth_private.purge_admin_operator_audit() value");
    assert.equal((await f.db.query("select * from auth_private.admin_operator_operations where request_hash is not null or receipt is not null")).rows.length, 0,
      "a different-slot operation's hash still contains the withdrawn roster ID and must be cleared");
    await assert.rejects(f.apply("revoke", f.b, otherSlotOperation), /ADMIN_RECEIPT_EXPIRED/);
    assert.equal((await f.db.query<{ primary_account_id: string | null }>("select primary_account_id from auth_private.admin_installation")).rows[0].primary_account_id, null);
    await assert.rejects(f.apply("initialize", null, id), /ADMIN_RECEIPT_EXPIRED/);
    await assert.rejects(f.apply(), /ADMIN_ALREADY_INITIALIZED/);
    await f.apply("revoke", f.b, randomUUID(), undefined, null, f.b);
    await f.db.exec("update auth_private.admin_operator_events set occurred_at=now()-interval '181 days'; update auth_private.admin_operator_operations set occurred_at=now()-interval '181 days'");
    await f.op("select auth_private.purge_admin_operator_audit() value");
    assert.equal((await f.db.query("select * from auth_private.admin_operator_events")).rows.length, 0);
    assert.ok((await f.db.query("select * from auth_private.admin_operator_operations")).rows.length > 0);
    assert.equal((await f.db.query("select * from auth_private.admin_operator_operations where request_hash is not null or receipt is not null")).rows.length, 0);
    await assert.rejects(f.apply(), /ADMIN_ALREADY_INITIALIZED/);
  } finally { await f.db.close(); }
});

test("crossing the withdrawal deadline during a slow purge cannot orphan the other-slot identifying hash", async () => {
  const f = await fixture();
  try {
    await f.apply();
    const otherSlot = randomUUID(); await f.apply("revoke", f.b, otherSlot);
    const expired = randomUUID();
    await f.db.query("insert into auth_private.admin_operator_operations(operation_id,request_hash,action,occurred_at) values($1,'synthetic-expired','revoke',now()-interval '181 days')", [expired]);
    // The UUID is generated synthetic data, never input or an operator secret.
    await f.db.exec(`create function auth_private.test_slow_admin_purge() returns trigger language plpgsql as $$begin
      if old.operation_id='${expired}'::uuid then perform pg_sleep(1.2); end if; return new; end$$;
      create trigger test_slow_admin_purge before update on auth_private.admin_operator_operations for each row execute function auth_private.test_slow_admin_purge()`);
    await f.db.query("update auth_private.accounts set lifecycle='withdrawn',withdrawn_at=clock_timestamp()-interval '90 days'+interval '750 milliseconds' where account_id=$1", [f.a]);
    await f.op("select auth_private.purge_admin_operator_audit() value");
    await f.op("select auth_private.purge_admin_operator_audit() value");
    assert.equal((await f.db.query<{ request_hash: string | null }>("select request_hash from auth_private.admin_operator_operations where operation_id=$1", [otherSlot])).rows[0].request_hash, null);
    assert.equal((await f.db.query<{ primary_account_id: string | null }>("select primary_account_id from auth_private.admin_installation")).rows[0].primary_account_id, null);
  } finally { await f.db.close(); }
});
