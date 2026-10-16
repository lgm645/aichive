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
  const tag = randomBytes(8).toString("hex"), names = [`aichive_issue19_${tag}_apply`, `aichive_issue19_${tag}_restore`, `aichive_issue19_${tag}_history`];
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue19-migrations-"));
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
  const tables = ["public.notices", "public.app_meta", "auth_private.accounts", "public.account_profiles", "auth_private.nickname_claims", "auth_private.archive_identity",
    "auth_private.member_verifications", "auth_private.operational_restrictions", "auth_private.verification_applications", "auth_private.verification_proofs",
    "auth_private.verification_events", "auth_private.archive_nickname_reservations", "qna_private.questions", "qna_private.answers", "qna_private.evidence_uploads", "qna_private.write_windows",
    "qna_private.question_revisions", "qna_private.answer_revisions", "storage.objects", "notice_private.subscriptions", "notice_private.subscription_initializations", "notice_private.source_requests"];
  // Preserve every pre-041 field; Issue 28 recovery separately compares full new incarnation rows.
  const snapshot = async (db: ReturnType<typeof postgres>) => Promise.all(tables.map(table => db.unsafe(`select ${table === "auth_private.operational_restrictions" ? "to_jsonb(t)-'sanction_version'" : "to_jsonb(t)"} value from ${table} t order by to_jsonb(t)::text`)));
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true }); await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    for (const file of files.slice(0, 27)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile("supabase/migrations/" + file));
    for (const name of names) { assert.match(name, /^aichive_issue19_[a-f0-9]{16}_(apply|restore|history)$/); await main.unsafe(`create database "${name}"`); created.push(name); }
    const db = postgres(urlFor(names[0]), { max: 2 }); connections.push(db);
    await db.unsafe("create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to anon,authenticated,service_role;");
    await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8")); await db.unsafe(await readFile("db/schema.sql", "utf8")); migrate(names[0]);
    const id = "11111111-1111-4111-8111-111111111111";
    await db`insert into auth.users values(${id},now())`;
    const own = <T>(action: (tx: postgres.TransactionSql) => Promise<T>) => db.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`; return action(tx); });
    await own(tx => tx`select public.ensure_my_account()`); await own(tx => tx`select public.set_my_nickname('보존할이름')`);
    const account = (await db`select account_id from auth_private.accounts`)[0].account_id;
    await db`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${account}`;
    const qid = (await own(tx => tx`select public.create_qna_question('보존 제목','보존 본문','academic') id`))[0].id;
    const slot = (await own(tx => tx`select public.begin_qna_evidence(${qid},'image/png',67) id`))[0].id;
    await db`insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',${slot},' {"mimetype":"image/png","size":67}'::jsonb)`;
    const aid = (await own(tx => tx`select public.create_qna_answer(${qid},'보존 공식 답변','official','보존 출처',null,${slot}) id`))[0].id;
    await db`insert into notices(id,source_id,source_name,category,title,url,external_id,published_at,published_date,first_seen_at,scraped_at)
      values('knu-haksa:issue19','knu-haksa','학사공지','학사','보존 공지','https://example.invalid/issue19','issue19','2026-01-02Z','2026-01-02','2026-01-03Z','2026-01-04Z')`;
    await own(tx => tx`select public.set_my_notice_subscription('knu-haksa',true)`);
    const application = (await db`insert into auth_private.verification_applications(account_id,eligibility,state,submitted_at,expires_at,decided_at,reviewer_account_id,reason,notice_at)
      values(${account},'current_student','rejected','2026-08-01Z','2026-08-31Z','2026-08-03Z',${account},'insufficient_evidence','2026-08-04Z') returning application_id`)[0].application_id;
    await db`insert into auth_private.verification_proofs(application_id,mime_type,byte_size,upload_expires_at,uploaded_at,delete_by,cleanup_state,last_attempted_at,next_attempt_at,attempts)
      values(${application},'image/png',67,'2026-08-01T00:10:00Z','2026-08-01Z','2026-08-11Z','retry','2026-08-12Z','2026-08-12T00:01:00Z',2)`;
    await db`insert into auth_private.verification_events(application_id,subject_account_id,actor_account_id,transition,occurred_at,reason) values(${application},${account},${account},'rejected','2026-08-03Z','insufficient_evidence')`;
    const baselineRevision = (await db`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    await own(tx => tx`select public.edit_qna_answer(${aid},${baselineRevision},'보존 수정 답변','official','수정 출처')`);
    const original = await snapshot(db), oldQuestion = (await db`select * from qna_private.questions where question_id=${qid}`)[0], oldAnswer = (await db`select * from qna_private.answers where answer_id=${aid}`)[0];
    const baselineBackup = archive("pg_dump", names[0]);
    for (const file of files.slice(27)) {
      const beforeRPC = (await db`select pg_get_functiondef('public.get_public_qna(uuid,integer,integer)'::regprocedure) value`)[0].value;
      const canonical = await readFile("supabase/migrations/" + file, "utf8"), versions = await db`select version from supabase_migrations.schema_migrations order by version`;
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical.replace(/commit;\s*$/, "select 1/0; commit;")); migrate(names[0], false);
      assert.deepEqual(await snapshot(db), original); assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versions);
      if (file.includes('0028')) assert.equal((await db`select to_regclass('qna_private.acceptance_events') id`)[0].id, null);
      assert.equal((await db`select pg_get_functiondef('public.get_public_qna(uuid,integer,integer)'::regprocedure) value`)[0].value,beforeRPC);
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical); migrate(names[0]); migrate(names[0]); assert.deepEqual(await snapshot(db), original);
    }
    const qr = (await db`select * from qna_private.question_revisions where question_id=${qid}`)[0], ar = (await db`select * from qna_private.answer_revisions where answer_id=${aid} order by revision_number desc`)[0];
    assert.equal(qr.body, oldQuestion.body); assert.equal(String(qr.revision_at), String(oldQuestion.created_at)); assert.equal(qr.author_nickname, oldQuestion.author_nickname);
    assert.equal(ar.evidence_upload_id, oldAnswer.evidence_upload_id); assert.equal(ar.source_description, oldAnswer.source_description); assert.equal(String(ar.revision_at), String(oldAnswer.edited_at));
    console.log("PASS real acceptance migrations: populated 27 baseline, deliberate forward failures roll back schema/RPC/ledger, retry/repeat and zero existing content/revision/evidence mutation; 22 prior table snapshots preserved");
    const restored = postgres(urlFor(names[1]), { max: 2 }); connections.push(restored); archive("pg_restore", names[1], baselineBackup);
    assert.deepEqual(await snapshot(restored), original); migrate(names[1]); migrate(names[1]); assert.deepEqual(await snapshot(restored), original);
    assert.equal((await restored`select version from supabase_migrations.schema_migrations`).length, files.length);
    for (const table of ["qna_private.acceptance_events", "qna_private.acceptance_state"]) {
      const flags = (await restored`select relrowsecurity,has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${table}::regclass`)[0]; assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
    }
    const accepted = (await own(tx => tx`select public.set_qna_acceptance(${qid},${aid},null) value`))[0].value;
    await own(tx => tx`select public.set_qna_acceptance(${qid},null,${accepted})`);
    const acceptanceSnapshot = async (conn: ReturnType<typeof postgres>) => Promise.all(['qna_private.acceptance_events','qna_private.acceptance_state'].map(table => conn.unsafe(`select to_jsonb(t) value from ${table} t order by to_jsonb(t)::text`)));
    const preservedHistory = await acceptanceSnapshot(db), postBackup = archive('pg_dump',names[0]);
    const historyDB = postgres(urlFor(names[2]),{max:2}); connections.push(historyDB); archive('pg_restore',names[2],postBackup);
    migrate(names[2]); assert.deepEqual(await snapshot(historyDB),original); assert.deepEqual(await acceptanceSnapshot(historyDB),preservedHistory);
    const saved = (await historyDB`select public.get_qna_answer_revision(${aid},${baselineRevision}) value`)[0].value;
    assert.equal(saved.body,'보존 공식 답변'); assert.equal(saved.has_evidence,true);
    console.log('PASS post-feature pg_dump/pg_restore/repeat retains complete acceptance chain/state and historical accepted evidence/revisions');
    console.log("PASS real acceptance recovery: pre-feature pg_dump/pg_restore then all canonical forward migrations/repeat preserve Notice/Auth/Verification/Q&A fixtures and enforce new acceptance RLS/grants without resetting repository DB");
  } finally {
    for (const db of connections) await db.end();
    for (const name of created.reverse()) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); }
    await main.end(); const resolved = await realpath(scratch), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue19-migrations-"));
    await rm(resolved, { recursive: true, force: true }); console.log("PASS generated revision scratch databases/files cleaned; repository local data retained");
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual revision migration recovery", errorClass: e.name, code: e.code, source: e.stack?.match(/acceptance-migrations\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
