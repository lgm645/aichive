import {freshAdminSQL} from '../../auth/admin-form-fixture';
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
  const tag = randomBytes(8).toString("hex"), names = [`aichive_issue25_${tag}_apply`, `aichive_issue25_${tag}_restore`, `aichive_issue25_${tag}_history`];
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue25-migrations-"));
  const main = postgres(target.database, { max: 1 }), created: string[] = [], connections: ReturnType<typeof postgres>[] = [];
  const urlFor = (name: string) => { assert.ok(names.includes(name)); const u = new URL(target.database); u.pathname = "/" + name; return u.href; };
  const migrate = (name: string, success = true) => {
    const r = pinnedCli(["migration", "up", "--db-url", urlFor(name)], scratch);
    assert.equal(!r.error && r.status === 0, success, "Scratch migration status differs; sensitive diagnostics suppressed");
    if (!success) assert.match(r.stdout + r.stderr, /division by zero|22012/);
  };
  const archive = (command: "pg_dump" | "pg_restore", name: string, input?: Buffer) => {
    assert.ok(names.includes(name)); const u = new URL(target.database);
    const r = spawnSync(docker, ["exec", "-i", "-e", "PGPASSWORD", container, command, "--username", decodeURIComponent(u.username), "--dbname", name,
      ...(command === "pg_dump" ? ["--format=custom"] : ["--no-owner", "--exit-on-error"])], { input, env: { ...process.env, PGPASSWORD: decodeURIComponent(u.password) }, windowsHide: true, timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(r.status, 0, "Scratch archive failed; sensitive diagnostics suppressed"); return r.stdout;
  };
  const priorTables = ["public.notices", "public.app_meta", "auth_private.accounts", "public.account_profiles", "auth_private.nickname_claims", "auth_private.archive_identity",
    "auth_private.member_verifications", "auth_private.operational_restrictions", "auth_private.verification_applications", "auth_private.verification_proofs", "auth_private.verification_events",
    "auth_private.archive_nickname_reservations", "qna_private.questions", "qna_private.answers", "qna_private.evidence_uploads", "qna_private.write_windows", "qna_private.question_revisions",
    "qna_private.answer_revisions", "storage.objects", "notice_private.subscriptions", "notice_private.subscription_initializations", "notice_private.source_requests", "qna_private.acceptance_events",
    "qna_private.acceptance_state", "qna_private.helpfulness_events", "qna_private.helpfulness_state", "qna_private.currentness_events", "qna_private.currentness_state"];
  const newTables = ["qna_private.content_visibility", "qna_private.evidence_object_map", "qna_private.evidence_conversion_journal", "qna_private.retired_evidence_paths", "qna_private.evidence_serving_permits",
    "qna_private.report_cases", "qna_private.report_submissions", "qna_private.moderation_events", "qna_private.moderation_hide_requests", "qna_private.moderation_actions",
    "qna_private.reconsideration_requests", "qna_private.reconsideration_state", "qna_private.reconsideration_events"];
  // Preserve every pre-041 field; Issue 28 recovery separately compares full new incarnation rows.
  const snapshot = (db: ReturnType<typeof postgres>, tables = priorTables) => Promise.all(tables.map(table => db.unsafe(`select ${table === "auth_private.operational_restrictions" ? "to_jsonb(t)-'sanction_version'" : "to_jsonb(t)"} value from ${table} t order by to_jsonb(t)::text`)));
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true });
    await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    const baselineFiles = files.filter(n => n <= "202610100034_qna_currentness_reads.sql"), featureFiles = files.filter(n => n > "202610100034_qna_currentness_reads.sql");
    assert.equal(baselineFiles.length, 34); assert.ok(["0035", "0036", "0037", "0038", "0039", "0040"].every(version => featureFiles.some(n => n.includes(version))));
    for (const file of baselineFiles) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile("supabase/migrations/" + file));
    for (const name of names) { assert.match(name, /^aichive_issue25_[a-f0-9]{16}_(apply|restore|history)$/); await main.unsafe(`create database "${name}"`); created.push(name); }
    const db = postgres(urlFor(names[0]), { max: 2 }); connections.push(db);
    await db.unsafe("create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to anon,authenticated,service_role;");
    await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8")); await db.unsafe(await readFile("db/schema.sql", "utf8")); migrate(names[0]);
    const author = "11111111-1111-4111-8111-111111111111", answerer = "22222222-2222-4222-8222-222222222222", reporter = "44444444-4444-4444-8444-444444444444", moderator = "55555555-5555-4555-8555-555555555555";
    await db`insert into auth.users values(${author},now()),(${answerer},now()),(${reporter},now()),(${moderator},now())`;
    const asUser = <T>(id: string, action: (tx: postgres.TransactionSql) => Promise<T>) => db.begin(async tx => {
      await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`; return action(tx);
    });
    for (const id of [author, answerer, reporter, moderator]) await asUser(id, tx => tx`select public.ensure_my_account()`);
    for (const [id, nickname] of [[author, "보존질문작성자"], [answerer, "보존답변작성자"]]) await asUser(id, tx => tx`select public.set_my_nickname(${nickname})`);
    const accounts = await db`select account_id,auth_user_id from auth_private.accounts`, account = (id: string) => accounts.find(a => a.auth_user_id === id)!.account_id;
    await db`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[account(author), account(answerer)]}::uuid[])`;
    await db`insert into auth_private.account_capabilities values(${account(moderator)},'qna_moderator')`;
    const qid = (await asUser(author, tx => tx`select public.create_qna_question('이전 질문 제목','이전 질문 본문','academic') id`))[0].id;
    const slot = (await asUser(answerer, tx => tx`select public.begin_qna_evidence(${qid},'image/png',67) id`))[0].id;
    await db`insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',${slot},'{"mimetype":"image/png","size":67}'::jsonb)`;
    const aid = (await asUser(answerer, tx => tx`select public.create_qna_answer(${qid},'보존할 첫 공식 답변','official','첫 출처',null,${slot}) id`))[0].id;
    const originalRevision = (await db`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    await asUser(author, tx => tx`select public.set_qna_acceptance(${qid},${aid},null)`);
    await asUser(author, tx => tx`select public.set_qna_helpfulness(${aid},${originalRevision},'helpful',null)`);
    await asUser(author, tx => tx`select public.set_qna_currentness(${aid},${originalRevision},'changed',null)`);
    const secondSlot = (await asUser(answerer, tx => tx`select public.begin_qna_evidence(${qid},'image/jpeg',100) id`))[0].id;
    await db`insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',${secondSlot},'{"mimetype":"image/jpeg","size":100}'::jsonb)`;
    await asUser(answerer, tx => tx`select public.edit_qna_answer(${aid},${originalRevision},'보존할 수정 공식 답변','official','두번째 출처',null,${secondSlot})`);
    const currentRevision = (await db`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    await asUser(author, tx => tx`select public.set_qna_currentness(${aid},${currentRevision},'valid',null)`);
    const imageFree = (await asUser(answerer, tx => tx`select public.create_qna_answer(${qid},'이미지 없는 보존 답변','opinion',null,null,null) id`))[0].id;
    await db`insert into notices(id,source_id,source_name,category,title,url,external_id,published_at,published_date,first_seen_at,scraped_at)
      values('knu-haksa:issue25','knu-haksa','학사공지','학사','보존 공지','https://example.invalid/issue25','issue25','2026-01-02Z','2026-01-02','2026-01-03Z','2026-01-04Z')`;
    await asUser(author, tx => tx`select public.set_my_notice_subscription('knu-haksa',true)`);
    const baseline = await snapshot(db), backup = archive("pg_dump", names[0]);

    let preserved039Actions: readonly unknown[] = [], preserved039Events: readonly unknown[] = [], pre040Case: any;
    for (const file of featureFiles) {
      if (file.includes("0040")) {
        const receipt039 = (await asUser(reporter, tx => tx`select public.submit_qna_report('answer','answer',${imageFree},'privacy','039에서 보존할 사건') value`))[0].value;
        pre040Case = (await db`select * from qna_private.report_cases where receipt_id=${receipt039.receipt_id}`)[0];
        for (const op of ["review", "hide", "restore", "hide"]) pre040Case = (await asUser(moderator, tx => tx`select public.moderate_qna_report(${pre040Case.case_id},${pre040Case.version},${op},'039 안전 사유','039 내부 이력') value`))[0].value;
        preserved039Actions = await db`select to_jsonb(a) value from qna_private.moderation_actions a order by action_id`;
        preserved039Events = await db`select to_jsonb(e) value from qna_private.moderation_events e order by event_id`;
        assert.equal(preserved039Actions.length, 3);
      }
      const versions = await db`select version from supabase_migrations.schema_migrations order by version`;
      const buckets = await db`select to_jsonb(b) value from storage.buckets b order by id`;
      const policies = await db`select policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='storage' and tablename='objects' order by policyname`;
      const definitions = await db`select oid::regprocedure::text id,pg_get_functiondef(oid) value from pg_proc where pronamespace in ('public'::regnamespace,'qna_private'::regnamespace) and proname in ('get_public_qna','get_public_qna_answer','qna_evidence_is_public','finalize_qna_hide','evidence_target_closed','revalidate_qna_evidence_delivery','moderate_qna_report','get_qna_moderation_case') order by oid::regprocedure::text`;
      const canonical = await readFile("supabase/migrations/" + file, "utf8");
      assert.match(canonical, /commit;\s*$/);
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical.replace(/commit;\s*$/, "select 1/0; commit;")); migrate(names[0], false);
      assert.deepEqual(await snapshot(db), baseline); assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versions);
      assert.deepEqual(await db`select to_jsonb(b) value from storage.buckets b order by id`, buckets);
      assert.deepEqual(await db`select policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='storage' and tablename='objects' order by policyname`, policies);
      assert.deepEqual(await db`select oid::regprocedure::text id,pg_get_functiondef(oid) value from pg_proc where pronamespace in ('public'::regnamespace,'qna_private'::regnamespace) and proname in ('get_public_qna','get_public_qna_answer','qna_evidence_is_public','finalize_qna_hide','evidence_target_closed','revalidate_qna_evidence_delivery','moderate_qna_report','get_qna_moderation_case') order by oid::regprocedure::text`, definitions);
      if (file.includes("0035")) assert.equal((await db`select to_regclass('qna_private.content_visibility') id`)[0].id, null);
      if (file.includes("0036")) assert.equal((await db`select to_regclass('qna_private.report_cases') id`)[0].id, null);
      if (file.includes("0038")) assert.equal((await db`select to_regprocedure('qna_private.evidence_target_closed(text,uuid)') id`)[0].id, null);
      if (file.includes("0040")) {
        assert.deepEqual(await db`select to_jsonb(a) value from qna_private.moderation_actions a order by action_id`, preserved039Actions);
        assert.deepEqual(await db`select to_jsonb(e) value from qna_private.moderation_events e order by event_id`, preserved039Events);
        assert.equal((await db`select to_regprocedure('public.moderate_qna_report(uuid,uuid,text,text,text,uuid,uuid)') id`)[0].id, null);
        assert.equal((await db`select count(*)::int n from information_schema.columns where table_schema='qna_private' and column_name in ('restores_action_id','expected_visibility_version')`)[0].n, 0);
      }
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical); migrate(names[0]); migrate(names[0]); assert.deepEqual(await snapshot(db), baseline);
      if (file.includes("0040")) {
        assert.deepEqual(await db`select to_jsonb(a)-'restores_action_id' value from qna_private.moderation_actions a order by action_id`, preserved039Actions);
        assert.deepEqual(await db`select to_jsonb(e)-'expected_visibility_version' value from qna_private.moderation_events e order by event_id`, preserved039Events);
        assert.equal((await db`select to_regprocedure('public.moderate_qna_report(uuid,uuid,text,text,text)') id`)[0].id, null);
        const observed = (await asUser(moderator, tx => tx`select public.get_qna_moderation_case(${pre040Case.case_id}) value`))[0].value;
        assert.equal(observed.restore_action_id, pre040Case.action_id);
        const restored039 = (await asUser(moderator, tx => tx`select public.moderate_qna_report(${pre040Case.case_id},${pre040Case.version},'restore','040에서 정상 복구',null,${observed.target_visibility_version},${observed.restore_action_id}) value`))[0].value;
        assert.equal((await db`select restores_action_id from qna_private.moderation_actions where action_id=${restored039.action_id}`)[0].restores_action_id, pre040Case.action_id);
        console.log("PASS populated039-to040: failed transaction preserves old RPC/columns/actions/events; canonical retry preserves historical records and binds fresh restore to existing039 hide");
      }
    }
    assert.equal((await db`select count(*)::int n from qna_private.evidence_conversion_journal where evidence_id=any(${[slot, secondSlot]}::uuid[])`)[0].n, 2);
    assert.ok((await db`select source_path from qna_private.evidence_conversion_journal order by source_path`).every(r => [slot, secondSlot].includes(r.source_path)));
    assert.equal((await db`select count(*)::int n from qna_private.retired_evidence_paths`)[0].n, 2);
    console.log("PASS actual moderation migrations: populated001-034 with historical/current evidence, exact accepted revision and votes;035-040 each forced failure rolls back schema/RPC/ledger, canonical retry/repeat preserves prior28 table snapshots");

    const restored = postgres(urlFor(names[1]), { max: 2 }); connections.push(restored); archive("pg_restore", names[1], backup);
    assert.deepEqual(await snapshot(restored), baseline); migrate(names[1]); migrate(names[1]); assert.deepEqual(await snapshot(restored), baseline);
    assert.equal((await restored`select version from supabase_migrations.schema_migrations`).length, files.length);
    for (const table of newTables) {
      const flags = (await restored`select relrowsecurity,has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${table}::regclass`)[0];
      assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
    }
    const legacyReceipt = (await asUser(reporter, tx => tx`select public.submit_qna_report('answer','answer',${aid},'privacy','미완료 전환 신고') value`))[0].value;
    const legacyCase = (await db`select * from qna_private.report_cases where receipt_id=${legacyReceipt.receipt_id}`)[0];
    const legacyReview = (await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'review',null,null) value"),[legacyCase.case_id,legacyCase.version])))[0].value;
    const waiting = (await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'hide','완료 대기',null,(public.get_qna_moderation_case($3)->>'target_visibility_version')::uuid,null) value"),[legacyCase.case_id,legacyReview.version,legacyCase.case_id])))[0].value;
    assert.equal(waiting.completion, "waiting");
    assert.equal((await db`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state, "closing");
    const receipt = (await asUser(reporter, tx => tx`select public.submit_qna_report('answer','answer',${imageFree},'privacy','보존할 비공개 신고') value`))[0].value;
    let c = (await db`select * from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
    c = (await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'review',null,null) value"),[c.case_id,c.version])))[0].value;
    const hidden = (await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'hide','안전한 숨김 안내','보존할 내부 메모',(public.get_qna_moderation_case($3)->>'target_visibility_version')::uuid,null) value"),[c.case_id,c.version,c.case_id])))[0].value;
    assert.equal(hidden.completion, "complete");
    await asUser(answerer, tx => tx`select public.request_qna_reconsideration(${hidden.action_id},'보존할 소유자 재검토')`);
    const rs = (await db`select * from qna_private.reconsideration_state`)[0];
    const reviewed = (await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.review_qna_reconsideration($1,$2,'review',null,null) value"),[rs.request_id,rs.version])))[0].value;
    await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.review_qna_reconsideration($1,$2,'close','안전한 종료 안내','보존할 종료 내부 메모')"),[rs.request_id,reviewed.version]));
    await asUser(moderator, tx => tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'restore','안전한 복구 안내','복구 내부 메모',(public.get_qna_moderation_case($3)->>'target_visibility_version')::uuid,(public.get_qna_moderation_case($4)->>'restore_action_id')::uuid)"),[hidden.case_id,hidden.version,hidden.case_id,hidden.case_id]));
    assert.deepEqual(await snapshot(db), baseline);
    const allTables = [...priorTables, ...newTables], complete = await snapshot(db, allTables), postBackup = archive("pg_dump", names[0]);
    const historyDB = postgres(urlFor(names[2]), { max: 2 }); connections.push(historyDB); archive("pg_restore", names[2], postBackup); migrate(names[2]);
    assert.deepEqual(await snapshot(historyDB, allTables), complete);
    assert.equal((await historyDB`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id, currentRevision);
    assert.equal((await historyDB`select revision_id from qna_private.acceptance_events where question_id=${qid}`)[0].revision_id, originalRevision);
    assert.equal((await historyDB`select count(*)::int n from qna_private.moderation_actions`)[0].n, 6);
    assert.equal((await historyDB`select status from qna_private.reconsideration_state`)[0].status, "closed");
    assert.equal((await historyDB`select receipt_id from qna_private.report_cases where case_id=${c.case_id}`)[0].receipt_id, receipt.receipt_id);
    assert.equal((await historyDB`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state, "closing");
    assert.equal((await historyDB`select pending_hide_id from qna_private.report_cases where case_id=${legacyCase.case_id}`)[0].pending_hide_id, waiting.action_id);
    console.log("PASS actual pre-feature restore-forward and post-feature pg_dump/pg_restore/repeat retain stable IDs, both evidence generations, immutable reports/action/recourse audits, safe/internal reasons and exact accepted/voted historical revisions");
  } finally {
    for (const db of connections) await db.end();
    for (const name of created.reverse()) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); }
    await main.end();
    const resolved = await realpath(scratch), root = await realpath(tmpdir());
    assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue25-migrations-"));
    await rm(resolved, { recursive: true, force: true });
    console.log("PASS owned moderation scratch databases/files cleaned; repository stack and retained archive files unchanged");
  }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual moderation migration recovery", errorClass: e.name, code: e.code,
  source: e.stack?.match(/moderation-migrations\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
