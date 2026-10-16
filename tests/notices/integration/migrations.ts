import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import postgres from "postgres";
import { localIntegrationTarget } from "../../auth/integration/target";
import { localDatabaseContainer, pinnedCli } from "../../auth/integration/local-stack";

async function run() {
  const target = localIntegrationTarget(process.env), { docker, name: container } = localDatabaseContainer();
  const tag = randomBytes(8).toString("hex"), names = [`aichive_issue15_${tag}_apply`, `aichive_issue15_${tag}_restore`];
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue15-migrations-"));
  const main = postgres(target.database, { max: 1 }), created: string[] = [], connections: ReturnType<typeof postgres>[] = [];
  const urlFor = (name: string) => { assert.ok(names.includes(name)); const u = new URL(target.database); u.pathname = "/" + name; return u.href; };
  const migrate = (name: string, success = true) => {
    const result = pinnedCli(["migration", "up", "--db-url", urlFor(name)], scratch);
    assert.equal(!result.error && result.status === 0, success, "Scratch migration status differs; sensitive diagnostics suppressed");
    if (!success) assert.match(result.stdout + result.stderr, /division by zero|22012/);
  };
  const archive = (command: "pg_dump" | "pg_restore", name: string, input?: Buffer) => {
    assert.ok(names.includes(name)); const u = new URL(target.database);
    const result = spawnSync(docker, ["exec", "-i", "-e", "PGPASSWORD", container, command, "--username", decodeURIComponent(u.username), "--dbname", name,
      ...(command === "pg_dump" ? ["--format=custom"] : ["--no-owner", "--exit-on-error"])], { input, env: { ...process.env, PGPASSWORD: decodeURIComponent(u.password) }, windowsHide: true, timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.status, 0, "Scratch archive command failed; private diagnostics suppressed"); return result.stdout;
  };
  const tables = ["public.notices", "public.app_meta", "auth_private.accounts", "public.account_profiles", "auth_private.nickname_claims", "auth_private.archive_identity", "auth_private.member_verifications", "auth_private.operational_restrictions", "auth_private.verification_applications", "auth_private.verification_proofs", "auth_private.verification_events", "auth_private.archive_nickname_reservations", "qna_private.questions", "qna_private.answers", "qna_private.write_windows"];
  // Preserve every pre-041 field; Issue 28 recovery separately compares full new incarnation rows.
  const snapshot = async (db: ReturnType<typeof postgres>) => Promise.all(tables.map(table => db.unsafe(`select ${table === "auth_private.operational_restrictions" ? "to_jsonb(t)-'sanction_version'" : table === "qna_private.questions" ? "to_jsonb(t)-'revision_id'-'revision_number'-'edited_at'-'first_answer_at'" : table === "qna_private.answers" ? "to_jsonb(t)-'revision_id'-'revision_number'-'edited_at'" : "to_jsonb(t)"} value from ${table} t order by to_jsonb(t)::text`)));
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true });
    await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort(), forward = files.findIndex(n => n.includes("018_notice")); assert.equal(forward, 17);
    for (const file of files.slice(0, forward)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile("supabase/migrations/" + file));
    for (const name of names) { assert.match(name, /^aichive_issue15_[a-f0-9]{16}_(apply|restore)$/); await main.unsafe(`create database "${name}"`); created.push(name); }
    const db = postgres(urlFor(names[0]), { max: 2 }); connections.push(db);
    await db.unsafe("create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to anon,authenticated,service_role;");
    await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8")); await db.unsafe(await readFile("db/schema.sql", "utf8"));
    migrate(names[0]);
    const id = "11111111-1111-4111-8111-111111111111";
    await db`insert into auth.users values(${id},now())`;
    const own = (action: (tx: postgres.TransactionSql) => Promise<unknown>) => db.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`; return action(tx); });
    await own(tx => tx`select ensure_my_account()`); await own(tx => tx`select set_my_nickname('복구회원')`);
    const account = (await db`select account_id from auth_private.accounts`)[0].account_id;
    await db`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${account}`;
    await own(tx => tx`select create_qna_question('보존할 한국어 질문','보존할 본문','academic')`);
    const qid = (await db`select question_id from qna_private.questions`)[0].question_id;
    await own(tx => tx`select create_qna_answer(${qid},'보존할 답변','opinion')`);
    const application = (await db`insert into auth_private.verification_applications(account_id,eligibility,state,submitted_at,expires_at,decided_at,reviewer_account_id,reason,notice_at)
      values(${account},'current_student','rejected','2026-08-01Z','2026-08-31Z','2026-08-03Z',${account},'insufficient_evidence','2026-08-04Z') returning application_id`)[0].application_id;
    await db`insert into auth_private.verification_proofs(application_id,mime_type,byte_size,upload_expires_at,uploaded_at,delete_by,cleanup_state,last_attempted_at,next_attempt_at,attempts)
      values(${application},'image/png',67,'2026-08-01T00:10:00Z','2026-08-01Z','2026-08-11Z','retry','2026-08-12Z','2026-08-12T00:01:00Z',2)`;
    await db`insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,occurred_at,reason) values(${application},${account},${account},'rejected','2026-08-03Z','insufficient_evidence')`;
    await db`insert into notices(id,source_id,source_name,category,title,url,author,published_at,published_date,has_attachment,is_fixed,views,summary,external_id,scraped_at,first_seen_at)
      values('history:1','history','과거 출처','학사','보존 공지','https://example.invalid/1','fixture','2026-01-02Z','2026-01-02',true,true,19,'보존 요약','1','2026-01-04Z','2026-01-03Z'),('knu-main:2','knu-main','경북대','소식','내부 링크 보존','/go/knu-main?doc_no=2&note_div=row',null,null,null,false,false,null,null,'2','2026-01-04Z','2026-01-03Z')`;
    const before = await snapshot(db), versions = await db`select version from supabase_migrations.schema_migrations order by version`, backup = archive("pg_dump", names[0]); assert.equal(versions.length, 17);
    const canonical = await readFile("supabase/migrations/" + files[forward], "utf8");
    await writeFile(path.join(scratch, "supabase", "migrations", files[forward]), canonical.replace(/commit;\s*$/, "select 1/0; commit;"));
    migrate(names[0], false);
    assert.deepEqual(await snapshot(db), before); assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versions);
    assert.equal((await db`select to_regnamespace('notice_private') id`)[0].id, null);
    console.log("PASS real 018 deliberate failure: schema/version rollback and 15 populated notice/Auth/profile/verification/Q&A table snapshots unchanged");
    for (const file of files.slice(forward)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile("supabase/migrations/" + file));
    migrate(names[0]); migrate(names[0]); assert.deepEqual(await snapshot(db), before);
    const restored = postgres(urlFor(names[1]), { max: 1 }); connections.push(restored); archive("pg_restore", names[1], backup); assert.deepEqual(await snapshot(restored), before);
    migrate(names[1]); migrate(names[1]); assert.deepEqual(await snapshot(restored), before);
    for (const connection of [db, restored]) {
      assert.equal((await connection`select version from supabase_migrations.schema_migrations`).length, files.length);
      assert.equal((await connection`select state from notice_sources where source_id='history'`)[0].state, "retired");
      assert.equal((await connection`select count(*)::int n from notice_private.subscriptions where account_id=${account}`)[0].n, 0);
      const privateTables = await connection`select c.oid,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='notice_private' and c.relkind='r'`;
      assert.equal(privateTables.length, 8); assert.ok(privateTables.every(t => t.relrowsecurity));
      for (const table of privateTables) for (const role of ["anon", "authenticated"]) assert.equal((await connection`select has_table_privilege(${role},${table.oid}::oid,'SELECT,INSERT,UPDATE,DELETE') allowed`)[0].allowed, false);
    }
    console.log(`PASS real pre-feature pg_dump/pg_restore-forward: ${files.length} ledger versions, retry/repeat, populated 15-table preservation, empty existing-account preferences, archived source and eight private RLS tables/zero client raw grants`);
  } finally {
    for (const db of connections) await db.end();
    for (const name of created) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); }
    await main.end(); const resolved = await realpath(scratch), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue15-migrations-"));
    await rm(resolved, { recursive: true });
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual notice migration recovery", errorClass: e.name, code: e.code, source: e.stack?.match(/migrations\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
