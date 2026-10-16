import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, mkdir, writeFile, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import postgres from "postgres";
import { localIntegrationTarget } from "./target";
import { localDatabaseContainer, pinnedCli } from "./local-stack";

// Real PostgreSQL + Supabase CLI tracking in generated scratch DBs only.
// auth.users here is synthetic: the separate provider suite verifies full Auth.
async function run() {
  let target;
  try { target = localIntegrationTarget(process.env); }
  catch { console.log("BLOCKED real migration recovery: isolated local opt-in/stack/keys unavailable"); process.exitCode = 2; return; }
  const { docker, name: container } = localDatabaseContainer();
  for (const command of ["pg_dump", "pg_restore"]) {
    const result = spawnSync(docker, ["exec", container, command, "--version"], { encoding: "utf8", timeout: 10000, windowsHide: true });
    assert.equal(result.status, 0); console.log(`Local container tool: ${result.stdout.trim()}`);
  }
  const tag = randomBytes(8).toString("hex"), names = [`aichive_issue9_${tag}_apply`, `aichive_issue9_${tag}_restore`, `aichive_issue9_${tag}_qna_restore`];
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue9-"));
  const main = postgres(target.database, { max: 1, connect_timeout: 5 });
  const connections: ReturnType<typeof postgres>[] = [];
  const created: string[] = [];
  const migrate = (name: string, success = true) => {
    assert.ok(names.includes(name));
    const result = pinnedCli(["migration", "up", "--db-url", urlFor(name)], scratch);
    // CLI connection strings/errors may contain secrets: never echo output.
    assert.equal(!result.error && result.status === 0, success, "isolated command result differed");
    if (!success) assert.match(result.stdout + result.stderr, /division by zero|22012/);
  };
  const urlFor = (name: string) => { assert.ok(names.includes(name)); const u = new URL(target.database); u.pathname = `/${name}`; return u.href; };
  const archive = (command: "pg_dump" | "pg_restore", name: string, input?: Buffer) => {
    assert.ok(names.includes(name));
    const connection = new URL(target.database);
    const args = ["exec", "-i", "-e", "PGPASSWORD", container, command, "--username", decodeURIComponent(connection.username), "--dbname", name,
      ...(command === "pg_dump" ? ["--format=custom"] : ["--no-owner", "--exit-on-error"])];
    const result = spawnSync(docker, args, { input, env: { ...process.env, PGPASSWORD: decodeURIComponent(connection.password) }, windowsHide: true, timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    if (result.status !== 0) {
      const details = result.stderr.toString().split(/\r?\n/).filter(line => /error:/i.test(line)).slice(0, 2)
        .map(line => line.split(decodeURIComponent(connection.password)).join("[redacted]").replace(/postgres(?:ql)?:\/\/\S+|eyJ\S+|sb_(?:secret|publishable)_\S+/g, "[redacted]"));
      console.error(JSON.stringify({ archiveOperation: command, errors: details }));
    }
    assert.equal(result.status, 0, "isolated container archive operation failed");
    return result.stdout;
  };
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true });
    await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    const forward = "202610070006_fair_cleanup_claims.sql";
    for (const file of files.filter(n => n < forward)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile(`supabase/migrations/${file}`));
    for (const name of names) {
      // Names are generated identifiers, never a caller-supplied database name.
      assert.match(name, /^aichive_issue9_[a-f0-9]{16}_(apply|restore|qna_restore)$/);
      await main.unsafe(`create database "${name}"`); created.push(name);
    }
    const db = postgres(urlFor(names[0]), { max: 3, connect_timeout: 5 }); connections.push(db);
    await db.unsafe(`create schema auth;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated,service_role;`);
    await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8"));
    await db.unsafe(await readFile("db/schema.sql", "utf8"));
    await db`insert into notices(id,source_id,source_name,category,title,url,author,published_at,published_date,has_attachment,is_fixed,views,summary,external_id,scraped_at,first_seen_at)
      values ('synthetic:issue9-restore','synthetic','Synthetic source','academic','Preserved notice','https://example.invalid/restore','Synthetic author','2026-01-02T00:00:00+09:00','2026-01-02',true,true,19,'Synthetic summary','issue9-restore','2026-01-04T03:00:00Z','2026-01-03T02:00:00Z')`;
    const noticeBefore = await db`select * from notices`;
    migrate(names[0]);
    await db`insert into auth.users values ('11111111-1111-4111-8111-111111111111',now())`;
    await db.begin(async tx => {
      await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true)`;
      await tx`select public.ensure_my_account()`; await tx`select public.set_my_nickname('RestoreName')`; await tx`select public.withdraw_my_account()`;
    });
    const accountsBefore = await db`select account_id,auth_user_id,lifecycle from auth_private.accounts order by account_id`;
    const claimsBefore = await db`select * from auth_private.nickname_claims order by account_id`;
    const versionsBefore = await db`select version from supabase_migrations.schema_migrations order by version`;
    const backup = path.join(scratch, "fixture.dump");
    await writeFile(backup, archive("pg_dump", names[0]));

    const source = await readFile(`supabase/migrations/${forward}`, "utf8");
    await writeFile(path.join(scratch, "supabase", "migrations", forward), source.replace(/commit;\s*$/, "select 1/0; commit;"));
    migrate(names[0], false);
    assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versionsBefore);
    assert.equal((await db`select column_name from information_schema.columns where table_schema='auth_private' and table_name='cleanup_jobs' and column_name='last_attempted_at'`).length, 0);
    assert.deepEqual(await db`select * from notices`, noticeBefore);
    assert.deepEqual(await db`select * from auth_private.nickname_claims order by account_id`, claimsBefore);
    await writeFile(path.join(scratch, "supabase", "migrations", forward), source);
    migrate(names[0]);
    const versionsAfter = await db`select version from supabase_migrations.schema_migrations order by version`;
    assert.equal(versionsAfter.length, files.filter(n => n <= forward).length); migrate(names[0]);
    assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versionsAfter);
    console.log("PASS real migration: Supabase CLI initial apply, transactional failure, retry and repeated apply tracking");

    const restored = postgres(urlFor(names[1]), { max: 1, connect_timeout: 5 }); connections.push(restored);
    // Keep the empty built-in public schema: pg_dump omits its CREATE command.
    archive("pg_restore", names[1], await readFile(backup));
    assert.deepEqual(await restored`select * from notices`, noticeBefore);
    assert.deepEqual(await restored`select account_id,auth_user_id,lifecycle from auth_private.accounts order by account_id`, accountsBefore);
    assert.deepEqual(await restored`select * from auth_private.nickname_claims order by account_id`, claimsBefore);
    assert.equal((await restored`select relrowsecurity from pg_class where oid='public.account_profiles'::regclass`)[0].relrowsecurity, true);
    migrate(names[1]);
    assert.deepEqual(await restored`select * from notices`, noticeBefore);
    console.log("PASS real migration: pg_dump/pg_restore and forward recovery preserve every notice field, stable identity, reservation and RLS");
    const existingSnapshot = async (connection: typeof db) => (await connection`select jsonb_build_object(
      'notices',(select jsonb_agg(to_jsonb(n) order by id) from notices n),
      'accounts',(select jsonb_agg(to_jsonb(n) order by account_id) from auth_private.accounts n),
      'profiles',(select jsonb_agg(to_jsonb(n) order by account_id) from public.account_profiles n),
      'claims',(select jsonb_agg(to_jsonb(n) order by account_id) from auth_private.nickname_claims n),
      'archive',(select jsonb_agg(to_jsonb(n) order by account_id) from auth_private.archive_identity n),
      'membership',(select jsonb_agg(to_jsonb(n) order by account_id) from auth_private.member_verifications n),
      'restrictions',(select jsonb_agg(to_jsonb(n)-'sanction_version' order by account_id) from auth_private.operational_restrictions n),
      'cleanup',(select jsonb_agg(to_jsonb(n) order by account_id) from auth_private.cleanup_jobs n),
      'applications',(select jsonb_agg(to_jsonb(n) order by application_id) from auth_private.verification_applications n),
      'proofs',(select jsonb_agg(to_jsonb(n) order by proof_id) from auth_private.verification_proofs n),
      'events',(select jsonb_agg(to_jsonb(n) order by event_id) from auth_private.verification_events n),
      'rls',(select jsonb_agg(jsonb_build_object('table',c.relname,'enabled',c.relrowsecurity) order by c.relname)
        from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('auth_private','public')
        and c.relname in ('accounts','account_profiles','nickname_claims','verification_applications','verification_proofs','verification_events')),
      -- table_catalog intentionally differs between generated restore databases.
      'grants',(select jsonb_agg(jsonb_build_object('schema',table_schema,'table',table_name,'grantor',grantor,'grantee',grantee,
          'privilege',privilege_type,'grantable',is_grantable) order by table_schema,table_name,grantee,privilege_type) from information_schema.role_table_grants g
        where table_schema in ('auth_private','public') and table_name in ('accounts','account_profiles','nickname_claims','verification_applications','verification_proofs','verification_events'))
    ) snapshot`)[0].snapshot;
    let qnaBefore: unknown, qnaBackup: Buffer | undefined;
    const compareExisting=async(connection:typeof db)=>{
      const after=await existingSnapshot(connection);
      for(const key of Object.keys(after)){
        try{assert.deepEqual(after[key],(qnaBefore as Record<string,unknown>)[key]);}
        catch{console.error(JSON.stringify({recoveryMismatch:key,fieldValuesSuppressed:true}));throw new Error('Existing fixture recovery mismatch');}
      }
    };
    // Later forward migrations remain ordered after the original 006 failure/retry
    // exercise; never stage 007 before an absent 006 in CLI migration tracking.
    for (const file of files.filter(n => n > forward)) {
      const canonical=await readFile(`supabase/migrations/${file}`,"utf8");
      if(file==='202610080008_verification_model.sql'){
        const versions=await db`select version from supabase_migrations.schema_migrations order by version`;
        await writeFile(path.join(scratch,"supabase","migrations",file),canonical.replace(/commit;\s*$/,"select 1/0; commit;"));
        migrate(names[0],false);
        assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`,versions);
        assert.equal((await db`select to_regclass('auth_private.verification_applications') table_id`)[0].table_id,null);
        assert.deepEqual(await db`select * from notices`,noticeBefore);
        assert.deepEqual(await db`select account_id,auth_user_id,lifecycle from auth_private.accounts order by account_id`,accountsBefore);
        console.log("PASS real verification migration: deliberate 008 failure rolls back schema/version and preserves existing notices/account identity");
      }
      if(file==='202610080014_qna_archive_model.sql'){
        // Historical rejection, then withdrawal: meaningful terminal proof retry
        // metadata/audit must survive Q&A migration and recovery byte-for-field.
        const stable=accountsBefore[0].account_id;
        const application=(await db`insert into auth_private.verification_applications(account_id,eligibility,state,submitted_at,expires_at,decided_at,reviewer_account_id,reason,notice_at)
          values(${stable},'current_student','rejected','2026-08-01Z','2026-08-31Z','2026-08-03Z',${stable},'insufficient_evidence','2026-08-04Z') returning application_id`)[0].application_id;
        await db`insert into auth_private.verification_proofs(application_id,mime_type,byte_size,upload_expires_at,uploaded_at,delete_by,cleanup_state,last_attempted_at,next_attempt_at,attempts)
          values(${application},'image/png',67,'2026-08-01T00:10:00Z','2026-08-01Z','2026-08-11Z','retry','2026-08-12Z','2026-08-12T00:01:00Z',2)`;
        await db`insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,occurred_at,reason)
          values(${application},${stable},${stable},'rejected','2026-08-03Z','insufficient_evidence')`;
        qnaBefore=await existingSnapshot(db); qnaBackup=archive('pg_dump',names[0]);
        const versions=await db`select version from supabase_migrations.schema_migrations order by version`;
        assert.equal(versions.length,13);
        await writeFile(path.join(scratch,'supabase','migrations',file),canonical.replace(/commit;\s*$/,'select 1/0; commit;'));
        migrate(names[0],false);
        assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`,versions);
        assert.equal((await db`select to_regnamespace('qna_private') id`)[0].id,null);
        assert.equal((await db`select to_regclass('auth_private.archive_nickname_reservations') id`)[0].id,null);
        assert.deepEqual(await existingSnapshot(db),qnaBefore);
        console.log('PASS real Q&A migration: deliberate 014 transactional failure rolls back schema/version/trigger and preserves notices, profiles, nickname claims, verification audit and proof retry/deadline state');
      }
      await writeFile(path.join(scratch,"supabase","migrations",file),canonical);
      migrate(names[0]);
    }
    migrate(names[0]); migrate(names[1]);
    assert.equal((await db`select version from supabase_migrations.schema_migrations`).length, files.length);
    assert.deepEqual(await restored`select * from notices`, noticeBefore);
    console.log("PASS real migration: later canonical forwards apply in order after 006 recovery");
    assert.ok(qnaBackup && qnaBefore);
    assert.deepEqual(await existingSnapshot(db),qnaBefore);
    const qnaRestored=postgres(urlFor(names[2]),{max:1,connect_timeout:5});connections.push(qnaRestored);
    archive('pg_restore',names[2],qnaBackup);
    await compareExisting(qnaRestored);
    assert.equal((await qnaRestored`select version from supabase_migrations.schema_migrations`).length,13);
    migrate(names[2]);migrate(names[2]);
    assert.equal((await qnaRestored`select version from supabase_migrations.schema_migrations`).length,files.length);
    await compareExisting(qnaRestored);
    for(const connection of [db,qnaRestored]){
      assert.equal((await connection`select count(*)::int n from qna_private.questions`)[0].n,0);
      assert.equal((await connection`select count(*)::int n from qna_private.answers`)[0].n,0);
      const tables=await connection`select c.oid,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
        where c.relkind='r' and (n.nspname='qna_private' or (n.nspname='auth_private' and c.relname='archive_nickname_reservations'))`;
      assert.ok(tables.length>=8);assert.ok(tables.every(t=>t.relrowsecurity));
      for(const table of tables)for(const role of ['anon','authenticated'])for(const privilege of ['SELECT','INSERT','UPDATE','DELETE'])
        assert.equal((await connection`select has_table_privilege(${role},${table.oid}::oid,${privilege}) allowed`)[0].allowed,false);
      assert.equal((await connection`select public from storage.buckets where id='qna-evidence'`)[0].public,false);
    }
    console.log('PASS real Q&A recovery: 013 pg_dump/pg_restore then all canonical forwards retry/repeat preserve every pre-existing fixture field; complete ledger and all Q&A RLS tables, zero client raw grants and private evidence bucket');

    await db`insert into auth_private.accounts(account_id,lifecycle,withdrawn_at) select md5('queue-'||n)::uuid,'withdrawn',now() from generate_series(1,205) n`;
    await db`insert into auth_private.archive_identity(account_id) select md5('queue-'||n)::uuid from generate_series(1,205) n`;
    await db`insert into auth_private.cleanup_jobs(account_id,created_at) select md5('queue-'||n)::uuid,'2026-01-01Z'::timestamptz+n*interval '1 second' from generate_series(1,205) n`;
    const claim = () => db.begin(async tx => { await tx.unsafe("set local role service_role"); return tx`select * from public.pending_account_cleanups()`; });
    const two = await Promise.all([claim(), claim()]);
    const third = await claim(); const picked = [...two[0], ...two[1], ...third];
    assert.deepEqual(two.map(r => r.length), [100, 100]); assert.equal(picked.length, 206); // Includes pre-existing withdrawn fixture.
    assert.equal(new Set(picked.map(r => r.account_id)).size, 206); assert.equal((await claim()).length, 0);
    await db`update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second'`;
    assert.equal((await claim()).length, 100);
    console.log("PASS real PostgreSQL cleanup: independent concurrent claims are disjoint and expired worker leases retry");
    await db`update auth_private.cleanup_jobs set lease_expires_at=clock_timestamp()-interval '1 second'`;
    const held = (await db`select account_id from auth_private.cleanup_jobs order by last_attempted_at,created_at,account_id limit 1`)[0].account_id;
    let unlock!: () => void, ready!: () => void;
    const readyPromise = new Promise<void>(r => { ready = r; }), unlockPromise = new Promise<void>(r => { unlock = r; });
    const locker = db.begin(async tx => { await tx`select account_id from auth_private.cleanup_jobs where account_id=${held} for update`; ready(); await unlockPromise; });
    try {
      await readyPromise;
      const skipped = await db.begin(async tx => { await tx.unsafe("set local role service_role; set local statement_timeout='2s'"); return tx`select * from public.pending_account_cleanups()`; });
      assert.equal(skipped.length, 100); assert.ok(skipped.every(r => r.account_id !== held));
    } finally { unlock(); await locker; }
    assert.ok((await claim()).some(r => r.account_id === held));
    console.log("PASS real PostgreSQL cleanup: held row lock is skipped within timeout and becomes eligible after release");
    const stable = accountsBefore[0].account_id;
    await db`delete from auth.users where id='11111111-1111-4111-8111-111111111111'`;
    assert.equal((await db`select public.finish_account_cleanup(${stable}) as done`)[0].done, false);
    assert.deepEqual(await db`select * from auth_private.nickname_claims order by account_id`, claimsBefore);
    await db`update auth_private.archive_identity set public_attribution='retained' where account_id=${stable}`;
    for (let n=0;n<2;n++) assert.equal((await db`select public.finish_account_cleanup(${stable}) as done`)[0].done, true);
    assert.deepEqual(await db`select * from auth_private.nickname_claims order by account_id`, claimsBefore);
    assert.equal((await db`select account_id from auth_private.accounts where account_id=${stable}`).length, 1);
    console.log("PASS real PostgreSQL cleanup: provider unlink, unknown waiting, retained reservation and repeated completion preserve stable identity");
  } finally {
    for (const connection of connections) await connection.end();
    for (const name of created) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); }
    await main.end();
    const resolved = await realpath(scratch), root = await realpath(tmpdir());
    assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue9-"));
    await rm(resolved, { recursive: true }); // Only the generated temporary test directory.
  }
}
run().catch((error: unknown) => {
  const e = error as { name?: string; code?: string; stack?: string };
  console.error(JSON.stringify({ result: "FAIL isolated real migration recovery", errorClass: e.name, code: e.code,
    source: e.stack?.match(/migrations\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true }));
  process.exitCode = 1;
});
