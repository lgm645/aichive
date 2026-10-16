import {freshAdminRPC} from '../../auth/admin-form-fixture';
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { qnaFixtures, png } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { listQuestions, questionDetail } from "../../../src/qna/read";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";
import { evidencePolicy } from "../../../src/qna/evidence";
import { proxyEvidence } from "./evidence-fixture";

async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u, ordinary], anon, admin, env, tag } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS actual Q&A: " + name); };
  const questionArgs = { p_title: "질문", p_body: "본문", p_category: "academic" };
  try {
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    // Fresh Issue 28 stack records the existing notice schema as a test-only bootstrap.
    const expected = files.map(n => n.split("_")[0]); if (process.env.AUTH_TEST_STACK) expected.unshift("202610060000");
    assert.deepEqual((await sql`select version from supabase_migrations.schema_migrations order by version`).map(v => v.version), expected);
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${ordinary.account_id},'admin'),(${u.account_id},'verification_reviewer')`;
    const qid = await createQuestion(a.client, { title: `수강신청 일정 ${tag}`, body: `장학금 신청 한글 본문 ${tag}`, category: "courses" });
    const answerArgs = { p_question_id: qid, p_body: "답변", p_answer_type: "opinion" };
    for (const client of [anon, u.client, ordinary.client]) {
      assert.ok((await client.rpc("create_qna_question", questionArgs)).error);
      assert.ok((await client.rpc("create_qna_answer", answerArgs)).error);
      assert.ok((await listQuestions(client, { q: tag })).questions.some(q => q.question_id === qid));
    }
    await u.client.auth.updateUser({ data: { member_verification: "verified", account_id: a.account_id, capability: "admin", verified_cohort: 26 } });
    assert.ok((await u.client.rpc("create_qna_question", questionArgs)).error);
    assert.ok((await a.client.rpc("create_qna_question", { ...questionArgs, p_account_id: b.account_id })).error);
    assert.ok((await b.client.rpc("create_qna_answer", { ...answerArgs, p_author_account_id: a.account_id })).error);
    pass("canonical ledger, actual confirmed Auth, guest/unverified/admin and forged metadata/identity RPC denial; public read remains available");

    for (const payload of [{ ...questionArgs, p_title: " " }, { ...questionArgs, p_body: "x".repeat(12001) }, { ...questionArgs, p_category: "forged" }]) assert.ok((await a.client.rpc("create_qna_question", payload)).error);
    assert.ok((await b.client.rpc("create_qna_answer", { ...answerArgs, p_question_id: randomUUID() })).error);
    await createAnswer(a.client, { question_id: qid, body: "자기 질문에 답변", answer_type: "opinion" });
    await createAnswer(b.client, { question_id: qid, body: "직접 경험 답변", answer_type: "experience", experience_period: "2026-2학기" });
    const storage = evidenceStorage(env);
    const official = await createAnswer(b.client, { question_id: qid, body: "공식 근거 답변", answer_type: "official", source_description: "학사공지" }, { bytes: png, mimeType: "image/png" }, storage);
    assert.equal((await proxyEvidence(f.env, anon, official)).mimeType, "image/png");
    const descriptor = (await anon.rpc("public_qna_evidence", { p_answer_id: official })).data;
    assert.deepEqual(descriptor, { mime_type: "image/png", byte_size: png.length });
    const stored = (await sql`select e.upload_id,m.vault_path from qna_private.answers a
      join qna_private.evidence_uploads e on e.upload_id=a.evidence_upload_id
      join qna_private.evidence_object_map m on m.evidence_id=e.upload_id where a.answer_id=${official}`)[0];
    const path = stored.vault_path as string;
    for (const client of [anon, a.client, b.client, ordinary.client]) {
      assert.ok((await client.storage.from(evidencePolicy.bucket).upload(randomUUID(), png, { contentType: "image/png" })).error);
      assert.ok((await client.storage.from("qna-evidence-vault").upload(path, png, { contentType: "image/png", upsert: true })).error);
      await client.storage.from("qna-evidence-vault").remove([path]);
      assert.ok((await anon.storage.from("qna-evidence-vault").download(path)).error);
      assert.ok((await client.storage.from("qna-evidence-vault").createSignedUrl(path, 86400)).error);
      assert.deepEqual((await proxyEvidence(env, anon, official)).bytes, png);
    }
    const slot = (await a.client.rpc("begin_qna_evidence", { p_question_id: qid, p_mime_type: "image/png", p_byte_size: png.length })).data as string;
    assert.ok(slot);
    assert.equal((await admin.storage.from(evidencePolicy.bucket).upload(slot, png, { contentType: "image/png" })).error, null);
    assert.ok((await anon.storage.from(evidencePolicy.bucket).download(slot)).error);
    assert.ok((await anon.storage.from(evidencePolicy.bucket).createSignedUrl(slot, 86400)).error);
    assert.ok((await b.client.rpc("create_qna_answer", { ...answerArgs, p_answer_type: "official", p_source_description: "출처", p_evidence_upload_id: slot })).error);
    assert.notEqual((await fetch(admin.storage.from(evidencePolicy.bucket).getPublicUrl(slot).data.publicUrl)).status, 200);
    assert.equal((await a.client.rpc("abandon_qna_evidence", { p_upload_id: stored.upload_id })).data, false);
    pass("multiple/self typed answers; real private-vault PNG/source publication and authorized proxy read; direct read/sign/upload/overwrite/delete/unlinked/public/wrong-owner evidence bypass denied");

    const safe = JSON.stringify(await questionDetail(anon, qid));
    assert.doesNotMatch(safe, /account_id|auth_user_id|email|capability|verified_cohort|evidence_upload_id/);
    for (const user of f.users) assert.ok(!safe.includes(user.id) && !safe.includes(user.account_id) && !safe.includes(user.email));
    for (const client of [anon, a.client, b.client]) {
      for (const table of ["questions", "answers"]) {
        assert.ok((await client.from(table).select("*")).error);
        assert.ok((await client.from(table).delete().eq("question_id", qid)).error);
        assert.ok((await client.from(table).update({ body: "forged" }).eq("question_id", qid)).error);
      }
      for (const rpc of ["delete_qna_question", "delete_qna_answer", "edit_qna_question", "edit_qna_answer"]) assert.ok((await client.rpc(rpc, { p_id: qid })).error);
    }
    for (const role of ["anon", "authenticated"]) {
      for (const verb of ["select", "insert", "update", "delete"]) {
        assert.equal((await sql`select has_table_privilege(${role},'qna_private.questions',${verb}) ok`)[0].ok, false);
        assert.equal((await sql`select has_table_privilege(${role},'qna_private.answers',${verb}) ok`)[0].ok, false);
      }
      for (const text of ["select * from qna_private.questions", "delete from qna_private.answers", "update qna_private.questions set title='forged'"]) await assert.rejects(sql.begin(async tx => { await tx.unsafe(`set local role ${role}`); return tx.unsafe(text); }));
    }
    assert.equal((await sql`select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='qna_private' and c.relkind='r' and not c.relrowsecurity`)[0].n, 0);
    assert.equal((await sql`select count(*)::int n from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','auth_private') and p.prosecdef and p.proname like '%qna%' and not coalesce(p.proconfig,'{}') @> array['search_path=""']`)[0].n, 0);
    pass("actual PostgREST/raw SQL privileges, RLS/SECURITY DEFINER path and invalid/unsupported edit/delete payload denial; explicit public DTO contains no provider/account/private identity fields");

    const malicious = `<script>window.__qna_xss=1</script><img src=x onerror="window.__qna_xss=2">javascript:alert(1) <broken ${tag}`;
    const xss = await createQuestion(a.client, { title: `보안 텍스트 ${tag}`, body: malicious, category: "other" });
    assert.equal((await questionDetail(anon, xss)).question.body, malicious);
    await sql`insert into qna_private.questions(author_account_id,author_nickname,author_cohort,title,body,category,created_at)
      select ${a.account_id},${a.nickname},26,'수강신청 동일시각 '||n,${`장학금 신청 ${tag}`},'courses','2026-10-08Z'::timestamptz from generate_series(1,43)n`;
    const pages = await Promise.all([1, 2, 3].map(page => listQuestions(anon, { q: `수강 ${tag}`, category: "courses", page })));
    assert.deepEqual(pages.map(p => p.questions.length), [20, 20, 4]);
    assert.equal(new Set(pages.flatMap(p => p.questions.map(q => q.question_id))).size, 44);
    assert.deepEqual(pages[0], await listQuestions(anon, { q: `수강 ${tag}`, category: "courses" }));
    assert.equal((await listQuestions(anon, { q: `수강 ${tag}` })).questions.length, 20);
    assert.equal((await listQuestions(anon, { q: `장학금 신청 ${tag}` })).questions.length, 20);
    assert.equal((await listQuestions(anon, { q: `없는단어 ${tag}` })).questions.length, 0);
    pass("actual Korean composed/decomposed/prefix/AND search, no results, category and tied deterministic disjoint pagination; malicious input stored as literal text");

    await sql`delete from qna_private.write_windows where account_id=${b.account_id} and operation='answer'`;
    const concurrent = await Promise.all(Array.from({ length: 12 }, (_, i) => b.client.rpc("create_qna_answer", { ...answerArgs, p_body: `동시 답변 ${i}` })));
    assert.equal(concurrent.filter(r => !r.error).length, 10); assert.equal(concurrent.filter(r => r.error?.code === "P0001").length, 2);
    assert.equal(new Set(concurrent.filter(r => !r.error).map(r => r.data)).size, 10);
    const count = (await sql`select count(*)::int n from qna_private.answers where question_id=${qid}`)[0].n;
    assert.equal(count, 13);
    assert.equal((await questionDetail(anon, qid)).answers.length, 13);
    pass("independent concurrent direct RPCs preserve ten distinct new answers; exactly two rapid writes denied by atomic per-account configurable limiter");

    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${b.account_id}`;
    assert.ok((await b.client.rpc("create_qna_question", questionArgs)).error); assert.ok((await b.client.rpc("create_qna_answer", answerArgs)).error);
    assert.equal((await questionDetail(anon, qid)).answers.length, 13);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${b.account_id}`;
    const application = randomUUID();
    await sql`insert into auth_private.verification_applications(application_id,account_id,eligibility,state,submitted_at,expires_at,decided_at,reviewer_account_id,reason)
      values(${application},${b.account_id},'current_student','approved',clock_timestamp()-interval '1 minute',clock_timestamp()+interval '29 days',clock_timestamp(),${u.account_id},'eligible')`;
    await sql`insert into auth_private.verification_proofs(application_id,object_name,mime_type,byte_size,uploaded_at,delete_by)
      select application_id,application_id::text,'image/png',8,decided_at,decided_at+interval '7 days' from auth_private.verification_applications where application_id=${application}`;
    assert.equal((await freshAdminRPC(u.client,"revoke_verification",{ p_application_id: application, p_reason: "wrong_approval" })).error, null);
    assert.ok((await b.client.rpc("create_qna_question", questionArgs)).error); assert.ok((await b.client.rpc("create_qna_answer", answerArgs)).error);
    assert.equal((await sql`select restricted from auth_private.operational_restrictions where account_id=${b.account_id}`)[0].restricted, false);
    const historical = await questionDetail(anon, qid); assert.equal(historical.answers.length, 13);
    assert.ok(historical.answers.filter(answer => answer.author.nickname === b.nickname).every(answer => answer.author.cohort === 26));
    pass("restriction denies both writes while retaining public archive; real reviewer revoke RPC independently denies future writes without changing restriction or historical cohort");

    const nextName = `new_${tag}`;
    assert.equal((await a.client.rpc("set_my_nickname", { p_nickname: nextName })).error, null);
    await createAnswer(a.client, { question_id: qid, body: "이름 변경 후 답변", answer_type: "opinion" });
    assert.equal((await a.client.rpc("withdraw_my_account")).error, null);
    assert.ok((await a.client.rpc("create_qna_question", questionArgs)).error); assert.ok((await a.client.rpc("create_qna_answer", answerArgs)).error);
    assert.equal((await admin.auth.admin.deleteUser(a.id)).error, null);
    for (let n = 0; n < 2; n++) assert.equal((await admin.rpc("finish_account_cleanup", { p_account_id: a.account_id })).data, true);
    const archived = await questionDetail(anon, qid);
    assert.deepEqual(archived.question.author, { nickname: a.nickname, cohort: 26, withdrawn: true });
    assert.ok(archived.answers.some(answer => answer.author.nickname === nextName && answer.author.withdrawn && answer.author.cohort === 26));
    for (const name of [a.nickname, nextName]) assert.ok((await u.client.rpc("set_my_nickname", { p_nickname: name })).error);
    assert.equal((await sql`select auth_user_id from auth_private.accounts where account_id=${a.account_id}`)[0].auth_user_id, null);
    assert.equal(archived.answers.length, 14); assert.equal(archived.question.answer_count, 14);
    pass("actual withdrawal/stale JWT denial, provider deletion and idempotent service cleanup preserve stable archive and all creation-time nickname/cohort reservations");
    console.log(`PASS actual isolated Q&A provider suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL isolated Q&A provider", errorClass: e.name, code: e.code, source: e.stack?.match(/provider\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
