import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import postgres from "postgres";
import { localStackEnvironment, localDatabaseContainer, pinnedCli } from "./local-stack";
import { localIntegrationTarget } from "./target";

async function run() {
  const target = localIntegrationTarget(localStackEnvironment()), { docker, name: container } = localDatabaseContainer();
  const tag = randomBytes(8).toString("hex"), names = ["apply", "pre_restore", "post_restore"].map(s => `aichive_issue28_aba_${tag}_${s}`);
  const scratch = await mkdtemp(path.join(tmpdir(), "aichive-issue28-aba-migrations-")), main = postgres(target.database, { max: 1 });
  const created: string[] = [], connections: ReturnType<typeof postgres>[] = [];
  const urlFor = (name: string) => { assert.ok(names.includes(name)); const u = new URL(target.database); u.pathname = "/" + name; return u.href; };
  const migrate = (name: string, success = true) => {
    const r = pinnedCli(["migration", "up", "--db-url", urlFor(name)], scratch);
    assert.equal(!r.error && r.status === 0, success, "Isolated migration exit"); if (!success) assert.match(r.stdout + r.stderr, /division by zero|22012/);
  };
  const archive = (command: "pg_dump" | "pg_restore", name: string, input?: Buffer) => {
    assert.ok(names.includes(name)); const u = new URL(target.database);
    const r = spawnSync(docker, ["exec", "-i", "-e", "PGPASSWORD", container, command, "--username", decodeURIComponent(u.username), "--dbname", name,
      ...(command === "pg_dump" ? ["--format=custom"] : ["--no-owner", "--exit-on-error"])], { input, env: { ...process.env, PGPASSWORD: decodeURIComponent(u.password) }, windowsHide: true, timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
    assert.equal(r.status, 0, "Generated database archive result"); return r.stdout;
  };
  const catalog = async (db: ReturnType<typeof postgres>) => db`select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args,pg_get_functiondef(p.oid) definition,p.proacl,p.provolatile,p.prosecdef,p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','auth_private','qna_private','notice_private') and p.prokind='f' order by 1,2,3`;
  const snapshot = async (db: ReturnType<typeof postgres>, tables: string[]) => Promise.all(tables.map(table => db.unsafe(
    `select to_jsonb(t) value from ${table} t order by to_jsonb(t)::text`)));
  try {
    await mkdir(path.join(scratch, "supabase", "migrations"), { recursive: true }); await writeFile(path.join(scratch, "supabase", "config.toml"), await readFile("supabase/config.toml"));
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort(); assert.equal(files.slice(0, 43).length, 43); assert.match(files[43], /0044_/);
    for (const file of files.slice(0, 43)) await writeFile(path.join(scratch, "supabase", "migrations", file), await readFile("supabase/migrations/" + file));
    for (const name of names) { assert.match(name, /^aichive_issue28_aba_[a-f0-9]{16}_(apply|pre_restore|post_restore)$/); await main.unsafe(`create database "${name}"`); created.push(name); }
    const db = postgres(urlFor(names[0]), { max: 2 }); connections.push(db);
    await db.unsafe("create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant usage on schema auth to anon,authenticated,service_role;");
    await db.unsafe(await readFile("tests/auth/storage-fixture.sql", "utf8")); await db.unsafe(await readFile("db/schema.sql", "utf8")); migrate(names[0]);
    const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333", "44444444-4444-4444-8444-444444444444"];
    const asUser = <T>(id: string, action: (tx: postgres.TransactionSql) => Promise<T>) => db.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${id},true)`; return action(tx); });
    for (const [i, id] of ids.entries()) { await db`insert into auth.users values(${id},now())`; await asUser(id, tx => tx`select public.ensure_my_account()`); await asUser(id, tx => tx`select public.set_my_nickname(${"보존회원" + i})`); }
    const accounts = await db`select account_id,auth_user_id from auth_private.accounts`, account = (id: string) => accounts.find(a => a.auth_user_id === id)!.account_id;
    await db`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[account(ids[0]), account(ids[1])]}::uuid[])`;
    await db`insert into auth_private.account_capabilities values(${account(ids[2])},'account_sanction_manager'),(${account(ids[3])},'qna_moderator')`;
    const q = (await asUser(ids[0], tx => tx`select public.create_qna_question('복구 질문','원래 본문','academic') id`))[0].id;
    const a = (await asUser(ids[1], tx => tx`select public.create_qna_answer(${q},'원래 답변','opinion',null,null,null) id`))[0].id;
    const revision = (await db`select revision_id from qna_private.answers where answer_id=${a}`)[0].revision_id;
    await asUser(ids[0], tx => tx`select public.set_qna_acceptance(${q},${a},null)`);
    await asUser(ids[0], tx => tx`select public.set_qna_helpfulness(${a},${revision},'helpful',null)`);
    await asUser(ids[0], tx => tx`select public.set_qna_currentness(${a},${revision},'valid',null)`);
    await asUser(ids[1], tx => tx`select public.edit_qna_answer(${a},${revision},'개정된 답변','opinion',null,null,null)`);
    await asUser(ids[1], tx => tx`select public.submit_qna_report('user','question',${q},'other','보존 신고')`);
    const c = (await db`select case_id,version from qna_private.report_cases`)[0];
    await asUser(ids[3], tx => tx`select public.moderate_qna_report(${c.case_id},${c.version},'escalate',null,'보존 검토 메모',null,null)`);
    await asUser(ids[0], tx => tx`select public.set_my_notice_subscription('cse',true)`);
    await db`insert into notices(id,source_id,source_name,category,title,url,external_id,first_seen_at,published_at,published_date)
      values('cse:issue28','cse','보존출처','학사','보존공지','https://example.invalid/28','issue28','2026-01-02Z','2026-01-01Z','2026-01-01')`;
    // Populate 043 through existing RPCs before applying repair SQL.
    await db`insert into auth_private.account_capabilities(account_id,capability) values(${account(ids[2])},'notice_source_manager')`;
    const request = (await asUser(ids[0], tx => tx`select public.create_notice_source_request('보존 요청','https://example.invalid/preserve','보존 사유') value`))[0].value;
    await asUser(ids[2], tx => tx`select public.review_notice_source_request(${request.request_id},'planned','보존 처리',null)`);
    const application = (await asUser(ids[3], tx => tx`select public.create_my_verification('current_student','image/png',8) value`))[0].value;
    await db`insert into storage.objects(bucket_id,name,metadata) values('verification-proofs',${application.object_name},'{"mimetype":"image/png","size":8}'::jsonb)`;
    await asUser(ids[3], tx => tx`select public.finalize_my_verification(${application.application_id})`);
    const access = (await asUser(ids[2], tx => tx`select public.my_account_sanction_access() value`))[0].value;
    const detail = (await asUser(ids[2], tx => tx`select public.get_account_sanction_case(${c.case_id}) value`))[0].value;
    const restriction = (await asUser(ids[2], tx => tx`select public.manage_account_sanction(${c.case_id},${detail.version},${access.grant_version},${access.restriction_version},'restrict','보존 제한 사유','보존 내부 근거',${detail.referral_version}) value`))[0].value;
    const appeal = (await asUser(ids[0], tx => tx`select public.appeal_my_account_sanction(${restriction.action_id},'보존 이의제기') value`))[0].value;
    const appealState = (await db`select version from auth_private.account_sanction_appeal_state where appeal_id=${appeal.appeal_id}`)[0];
    await asUser(ids[2], tx => tx`select public.review_account_sanction_appeal(${appeal.appeal_id},${appealState.version},${access.grant_version},${access.restriction_version},'review','보존 재검토 안내','보존 재검토 근거')`);
    assert.equal((await db`select count(*)::int n from auth_private.account_sanction_actions`)[0].n,1);
    assert.equal((await db`select count(*)::int n from auth_private.account_sanction_appeal_events`)[0].n,1);
    const tables = (await db`select schemaname||'.'||tablename name from pg_tables where schemaname in ('public','auth_private','qna_private','notice_private','auth','storage') order by schemaname,tablename`).map(r => r.name);
    const baseline = await snapshot(db, tables), pre = archive("pg_dump", names[0]);
    await writeFile(path.resolve(`.recon/issue28-aba-${tag}-before.dump`), pre, { flag: "wx" });
    for (const file of files.slice(43)) {
      const before = await snapshot(db, tables), functions = await catalog(db), versions = await db`select version from supabase_migrations.schema_migrations order by version`;
      const canonical = await readFile("supabase/migrations/" + file, "utf8");
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical.replace(/commit;\s*$/, "select 1/0; commit;")); migrate(names[0], false);
      assert.deepEqual(await snapshot(db, tables), before); assert.deepEqual(await catalog(db), functions); assert.deepEqual(await db`select version from supabase_migrations.schema_migrations order by version`, versions);
      await writeFile(path.join(scratch, "supabase", "migrations", file), canonical); migrate(names[0]); migrate(names[0]);
      assert.deepEqual(await snapshot(db, tables), baseline);
    }
    assert.equal((await db`select version from supabase_migrations.schema_migrations`).length, files.length);
    const signatures = await db`select proname,count(*)::int n from pg_proc where pronamespace='public'::regnamespace and proname=any(${['decide_verification','revoke_verification','review_notice_source_request','manage_notice_source','set_notice_default_sources','moderate_qna_report','finalize_qna_hide','review_qna_reconsideration']}::text[]) group by proname`;
    assert.equal(signatures.length,8); assert.ok(signatures.every(r=>r.n===1));
    assert.equal((await db`select to_regprocedure('public.decide_verification(uuid,text,text,integer)') old`)[0].old,null);
    console.log('PASS actual044 migrations: populated043; injected failure rolls back data, every function definition/ACL and migration ledger; retry/repeat preserve all existing data and role/version rows; eight sole mutation signatures');

    const allTables = (await db`select schemaname||'.'||tablename name from pg_tables where schemaname in ('public','auth_private','qna_private','notice_private','auth','storage') order by schemaname,tablename`).map(r => r.name);
    const complete = await snapshot(db, allTables), post = archive("pg_dump", names[0]);
    await writeFile(path.resolve(`.recon/issue28-aba-${tag}-after.dump`), post, { flag: "wx" });
    const preRestore = postgres(urlFor(names[1]), { max: 2 }); connections.push(preRestore); archive("pg_restore", names[1], pre); assert.deepEqual(await snapshot(preRestore, tables), baseline); migrate(names[1]); migrate(names[1]); assert.deepEqual(await snapshot(preRestore, tables), baseline);
    const postRestore = postgres(urlFor(names[2]), { max: 2 }); connections.push(postRestore); archive("pg_restore", names[2], post); migrate(names[2]); assert.deepEqual(await snapshot(postRestore, allTables), complete);
    for (const table of allTables.filter(t => t.startsWith("auth_private.account_sanction_"))) {
      const flags = (await postRestore`select relrowsecurity,has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${table}::regclass`)[0]; assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
    }
    console.log("PASS actual044 recovery: pre-feature restore-forward and post-feature full history restore/repeat preserve notices/subscriptions/Auth/Verification/Q&A/revisions/D09/D10/D11/#25 and all new audit/version rows");
    console.log(JSON.stringify({ before_sha256: createHash("sha256").update(pre).digest("hex"), after_sha256: createHash("sha256").update(post).digest("hex"), archive_tag: tag, archives_retained: true }));
  } finally {
    for (const db of connections) await db.end(); for (const name of created.reverse()) { assert.ok(names.includes(name)); await main.unsafe(`drop database "${name}"`); } await main.end();
    const resolved = await realpath(scratch), root = await realpath(tmpdir()); assert.ok(resolved.startsWith(root + path.sep) && path.basename(resolved).startsWith("aichive-issue28-aba-migrations-")); await rm(resolved, { recursive: true, force: true });
    console.log("PASS generated migration scratch DBs removed; existing DB volumes and retained new archives preserved");
  }
}
run().catch((e: Error & { code?: string }) => { console.error(JSON.stringify({ result: "FAIL admin freshness migration recovery", name: e.name, code: e.code, source: e.stack?.match(/admin-freshness-migrations\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
