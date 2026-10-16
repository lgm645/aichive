import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import postgres from "postgres";
import { localStackEnvironment, localDatabaseContainer, pinnedCli } from "../../auth/integration/local-stack";
import { localIntegrationTarget } from "../../auth/integration/target";

async function run() {
  const target = localIntegrationTarget(localStackEnvironment()), { docker, name: container } = localDatabaseContainer();
  const tag = randomBytes(8).toString("hex"), names = [`aichive_issue23_${tag}_apply`, `aichive_issue23_${tag}_restore`, `aichive_issue23_${tag}_history`];
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue23-migrations-"));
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
    assert.equal(result.status, 0, "Scratch archive failed; private diagnostics suppressed"); return result.stdout;
  };
  const tables = ["public.notices", "public.app_meta", "auth_private.accounts", "public.account_profiles", "auth_private.nickname_claims", "auth_private.archive_identity",
    "auth_private.member_verifications", "auth_private.operational_restrictions", "auth_private.verification_applications", "auth_private.verification_proofs",
    "auth_private.verification_events", "auth_private.archive_nickname_reservations", "qna_private.questions", "qna_private.answers", "qna_private.evidence_uploads", "qna_private.write_windows",
    "qna_private.question_revisions", "qna_private.answer_revisions", "storage.objects", "notice_private.subscriptions", "notice_private.subscription_initializations", "notice_private.source_requests",
    "qna_private.acceptance_events", "qna_private.acceptance_state", "qna_private.helpfulness_events", "qna_private.helpfulness_state"];
  // Preserve every pre-041 field; Issue 28 recovery separately compares full new incarnation rows.
  const snapshot = async (db: ReturnType<typeof postgres>, selected = tables) => Promise.all(selected.map(table => db.unsafe(`select ${table === "auth_private.operational_restrictions" ? "to_jsonb(t)-'sanction_version'" : "to_jsonb(t)"} value from ${table} t order by to_jsonb(t)::text`)));
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true }); await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    for (const file of files.slice(0, 32)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile("supabase/migrations/" + file));
    for (const name of names) { assert.match(name, /^aichive_issue23_[a-f0-9]{16}_(apply|restore|history)$/); await main.unsafe(`create database "${name}"`); created.push(name); }
    const db = postgres(urlFor(names[0]), { max: 2 }); connections.push(db);
    await db.unsafe("create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to anon,authenticated,service_role;");
    await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8")); await db.unsafe(await readFile("db/schema.sql", "utf8")); migrate(names[0]);
    const id = "11111111-1111-4111-8111-111111111111", voter = "22222222-2222-4222-8222-222222222222";
    await db`insert into auth.users values(${id},now()),(${voter},now())`;
    const asUser = <T>(who: string, action: (tx: postgres.TransactionSql) => Promise<T>) => db.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${who},true)`; return action(tx); });
    const own = <T>(action: (tx: postgres.TransactionSql) => Promise<T>) => asUser(id, action);
    const evaluate = <T>(action: (tx: postgres.TransactionSql) => Promise<T>) => asUser(voter, action);
    for (const [who, name] of [[id, "보존할이름"], [voter, "평가할이름"]]) { await asUser(who, tx => tx`select public.ensure_my_account()`); await asUser(who, tx => tx`select public.set_my_nickname(${name})`); }
    const account = (await db`select account_id from auth_private.accounts where auth_user_id=${id}`)[0].account_id;
    await db`update auth_private.member_verifications set state='verified',verified_cohort=26`;
    const qid = (await own(tx => tx`select public.create_qna_question('보존 제목','보존 본문','academic') id`))[0].id;
    const slot = (await own(tx => tx`select public.begin_qna_evidence(${qid},'image/png',67) id`))[0].id;
    await db`insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',${slot},'{"mimetype":"image/png","size":67}'::jsonb)`;
    const aid = (await own(tx => tx`select public.create_qna_answer(${qid},'보존 공식 답변','official','보존 출처',null,${slot}) id`))[0].id;
    await db`insert into notices(id,source_id,source_name,category,title,url,external_id,published_at,published_date,first_seen_at,scraped_at)
      values('knu-haksa:issue23','knu-haksa','학사공지','학사','보존 공지','https://example.invalid/issue23','issue23','2026-01-02Z','2026-01-02','2026-01-03Z','2026-01-04Z')`;
    await own(tx => tx`select public.set_my_notice_subscription('knu-haksa',true)`);
    const application = (await db`insert into auth_private.verification_applications(account_id,eligibility,state,submitted_at,expires_at,decided_at,reviewer_account_id,reason,notice_at)
      values(${account},'current_student','rejected','2026-08-01Z','2026-08-31Z','2026-08-03Z',${account},'insufficient_evidence','2026-08-04Z') returning application_id`)[0].application_id;
    await db`insert into auth_private.verification_proofs(application_id,mime_type,byte_size,upload_expires_at,uploaded_at,delete_by,cleanup_state,last_attempted_at,next_attempt_at,attempts)
      values(${application},'image/png',67,'2026-08-01T00:10:00Z','2026-08-01Z','2026-08-11Z','retry','2026-08-12Z','2026-08-12T00:01:00Z',2)`;
    await db`insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,occurred_at,reason) values(${application},${account},${account},'rejected','2026-08-03Z','insufficient_evidence')`;
    const baselineRevision = (await db`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    const accepted = (await own(tx => tx`select public.set_qna_acceptance(${qid},${aid},null) value`))[0].value;
    const cancelled = (await own(tx => tx`select public.set_qna_acceptance(${qid},null,${accepted}) value`))[0].value;
    await own(tx => tx`select public.set_qna_acceptance(${qid},${aid},${cancelled})`);
    await own(tx => tx`select public.edit_qna_answer(${aid},${baselineRevision},'보존 수정 답변','official','수정 출처')`);
    const oldRevision = (await db`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    await evaluate(tx => tx`select public.set_qna_helpfulness(${aid},${oldRevision},'helpful',null)`);
    const original = await snapshot(db), baselineBackup = archive("pg_dump", names[0]);
    for (const file of files.slice(32)) {
      const beforeRPC = (await db`select pg_get_functiondef('public.get_public_qna(uuid,integer,integer)'::regprocedure) value`)[0].value;
      const beforeAnswerRPC = (await db`select pg_get_functiondef('qna_private.answer_json(qna_private.answers,boolean,boolean)'::regprocedure) value`)[0].value;
      const canonical = await readFile("supabase/migrations/" + file, "utf8"), versions = await db`select version from supabase_migrations.schema_migrations order by version`;
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical.replace(/commit;\s*$/, "select 1/0; commit;")); migrate(names[0], false);
      assert.deepEqual(await snapshot(db), original); assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versions);
      if (file.includes("0033")) assert.equal((await db`select to_regclass('qna_private.currentness_events') id`)[0].id, null);
      assert.equal((await db`select pg_get_functiondef('public.get_public_qna(uuid,integer,integer)'::regprocedure) value`)[0].value, beforeRPC);
      assert.equal((await db`select pg_get_functiondef('qna_private.answer_json(qna_private.answers,boolean,boolean)'::regprocedure) value`)[0].value,beforeAnswerRPC);
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical); migrate(names[0]); migrate(names[0]); assert.deepEqual(await snapshot(db), original);
    }
    console.log("PASS actual currentness migrations: populated 001-032, failure rolls back schema/RPC/ledger, canonical retry/repeat; 26 prior Auth/Verification/Notice/Q&A/revision/evidence/acceptance table snapshots unchanged");
    const restored = postgres(urlFor(names[1]), { max: 2 }); connections.push(restored); archive("pg_restore", names[1], baselineBackup);
    assert.deepEqual(await snapshot(restored), original); migrate(names[1]); migrate(names[1]); assert.deepEqual(await snapshot(restored), original);
    assert.equal((await restored`select version from supabase_migrations.schema_migrations`).length, files.length);
    for (const table of ["qna_private.currentness_events", "qna_private.currentness_state"]) {
      const flags = (await restored`select relrowsecurity,has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${table}::regclass`)[0]; assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
    }
    const first = (await evaluate(tx => tx`select public.set_qna_currentness(${aid},${oldRevision},'valid',null) value`))[0].value;
    const switchToken = (await evaluate(tx => tx`select public.set_qna_currentness(${aid},${oldRevision},'changed',${first}) value`))[0].value;
    const cancelToken = (await evaluate(tx => tx`select public.set_qna_currentness(${aid},${oldRevision},null,${switchToken}) value`))[0].value;
    await evaluate(tx => tx`select public.set_qna_currentness(${aid},${oldRevision},'valid',${cancelToken})`);
    // Post-035 legacy evidence has not been copied/attested in this SQL-only scratch DB.
    // Preserve that denial and historical evidence; real Vault conversion runs separately.
    await assert.rejects(own(tx => tx`select public.edit_qna_answer(${aid},${oldRevision},'보존 수정 답변.','official','수정 출처')`), (e: unknown) => (e as { code?: string }).code === '42501');
    const revision = (await own(tx => tx`select public.edit_qna_answer(${aid},${oldRevision},'보존 수정 답변.','opinion',null) value`))[0].value;
    await evaluate(tx => tx`select public.set_qna_currentness(${aid},${revision},'changed',null)`);
    const allTables = [...tables, "qna_private.currentness_events", "qna_private.currentness_state"], postFeature = await snapshot(db, allTables), postBackup = archive("pg_dump", names[0]);
    const historyDB = postgres(urlFor(names[2]), { max: 2 }); connections.push(historyDB); archive("pg_restore", names[2], postBackup); migrate(names[2]);
    assert.deepEqual(await snapshot(historyDB, allTables), postFeature);
    assert.equal((await historyDB`select public.get_qna_answer_revision(${aid},${oldRevision}) value`)[0].value.currentness.valid_count, 1);
    assert.equal((await historyDB`select public.get_public_qna_answer(${aid},'helpful') value`)[0].value.currentness.changed_count, 1);
    const oldSummary = (await historyDB`select public.get_qna_answer_revision(${aid},${oldRevision}) value`)[0].value.currentness;
    assert.equal(oldSummary.changed_count,0); assert.equal(oldSummary.changed_latest_at,null); assert.ok(oldSummary.first_changed_report_at && oldSummary.last_changed_report_at);
    assert.equal((await historyDB`select public.get_qna_answer_revision(${aid},${oldRevision}) value`)[0].value.helpful_count,1);
    const selected = (await historyDB`select public.get_public_qna(${qid}) value`)[0].value;
    assert.equal(selected.accepted_answer.accepted_revision_id, baselineRevision); assert.equal(selected.accepted_answer.changed_since_acceptance, true);
    console.log("PASS pre-feature restore-forward/repeat and post-feature pg_dump/pg_restore retain full vote chain/current/historical counts, exact accepted revision and prior evidence; no repository DB reset");
  } finally {
    for (const db of connections) await db.end();
    for (const name of created.reverse()) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); }
    await main.end(); const resolved = await realpath(scratch), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue23-migrations-"));
    await rm(resolved, { recursive: true, force: true }); console.log("PASS owned currentness scratch databases/files cleaned; repository local data/backups retained");
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual currentness migration recovery", errorClass: e.name, code: e.code,
  source: e.stack?.match(/currentness-migrations\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
