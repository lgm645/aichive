import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editQuestion, editAnswer, deleteQuestion } from "../../../src/qna/revisions";
import { answerDetail, answerHistory, questionDetail, questionHistory } from "../../../src/qna/read";
import { evidencePolicy } from "../../../src/qna/evidence";
import { proxyEvidence } from "./evidence-fixture";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u], anon, admin, tag } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS actual Q&A revisions: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${[a.account_id, b.account_id]}::uuid[])`;
  const create = (title: string) => createQuestion(a.client, { title: `${title} ${tag}`, body: "원래 본문", category: "academic" });
  const current = async (qid: string) => (await questionDetail(a.client, qid)).question;
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id]}::uuid[])`;
    const qid = await create("수정 질문"), q = await current(qid);
    const args = { p_question_id: qid, p_expected_revision_id: q.revision_id, p_title: "수정 제목", p_body: "수정 본문", p_category: "academic" };
    for (const client of [anon, u.client, b.client]) assert.ok((await client.rpc("edit_qna_question", args)).error);
    assert.ok((await a.client.rpc("edit_qna_question", { ...args, p_author_account_id: b.account_id })).error);
    assert.ok((await a.client.rpc("delete_qna_question", { p_question_id: qid, p_expected_revision_id: q.revision_id, p_owner: a.account_id })).error);
    const edited = await editQuestion(a.client, { question_id: qid, expected_revision_id: q.revision_id, title: "수정 제목", body: "수정 본문", category: "academic" });
    assert.equal(await editQuestion(a.client, { question_id: qid, expected_revision_id: edited, title: "수정 제목", body: "수정 본문", category: "academic" }), edited);
    assert.equal((await questionHistory(anon, qid)).revisions.length, 2);
    await createAnswer(b.client, { question_id: qid, body: "공동 답변", answer_type: "opinion" });
    assert.equal((await a.client.rpc("edit_qna_question", { ...args, p_expected_revision_id: edited })).error?.code, "P2101");
    assert.equal((await a.client.rpc("delete_qna_question", { p_question_id: qid, p_expected_revision_id: edited })).error?.code, "P1702");
    await clearRate();
    await assert.rejects(editQuestion(a.client, { question_id: qid, expected_revision_id: edited, title: "2027-1학기 수정 질문", body: "답변 맥락 유지 보완", category: "academic", preserve_topic: true }), /question_locked/);
    assert.equal((await a.client.rpc("edit_qna_question", { ...args, p_expected_revision_id: edited, p_preserve_topic: true })).error?.code, "P2101");
    pass("actual author/guest/unverified/cross-author and forged-owner denials, no-op/stale versions, approved answered-question edit/delete lock with no attestation bypass");

    await clearRate();
    const editQid = await create("답변 전 수정 경합"), before = await current(editQid), concurrent = await Promise.all(["동시 수정 A", "동시 수정 B"].map(p_body => a.client.rpc("edit_qna_question", { ...args, p_question_id: editQid, p_expected_revision_id: before.revision_id, p_preserve_topic: true, p_body })));
    assert.equal(concurrent.filter(r => !r.error).length, 1); assert.equal(concurrent.filter(r => r.error?.code === "40001").length, 1);
    const after = await current(editQid), history = await questionHistory(anon, editQid);
    assert.equal(after.revision_number, before.revision_number + 1); assert.equal(after.revision_id, history.revisions[0].revision_id); assert.equal(after.body, history.revisions[0].body);
    pass("concurrent independent PostgREST question edits: one commit/one 40001, exactly one new snapshot and matching current content");

    await clearRate();
    const answerFirst = await create("답변 먼저 경합"), answerQuestion = await current(answerFirst), answerReady = latch(), answerRelease = latch();
    const answerTx = sql.begin(async tx => {
      await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${b.id},true)`;
      await tx`select public.create_qna_answer(${answerFirst},'경합 답변','opinion')`; answerReady.release(); await answerRelease.promise;
    });
    await answerReady.promise;
    let deletionSettled = false;
    const deletion = a.client.rpc("delete_qna_question", { p_question_id: answerFirst, p_expected_revision_id: answerQuestion.revision_id }).then(r => { deletionSettled = true; return r; });
    try { await delay(150); assert.equal(deletionSettled, false); } finally { answerRelease.release(); }
    await answerTx; assert.equal((await deletion).error?.code, "P1702"); assert.equal((await current(answerFirst)).answer_count, 1);
    await clearRate();
    const deleteFirst = await create("삭제 먼저 경합"), deleteQuestionSnapshot = await current(deleteFirst), deleteReady = latch(), deleteRelease = latch();
    const deleteTx = sql.begin(async tx => {
      await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      await tx`select public.delete_qna_question(${deleteFirst},${deleteQuestionSnapshot.revision_id})`; deleteReady.release(); await deleteRelease.promise;
    });
    await deleteReady.promise;
    let creationSettled = false;
    const creation = b.client.rpc("create_qna_answer", { p_question_id: deleteFirst, p_body: "늦은 답변", p_answer_type: "opinion" }).then(r => { creationSettled = true; return r; });
    try { await delay(150); assert.equal(creationSettled, false); } finally { deleteRelease.release(); }
    await deleteTx; assert.equal((await creation).error?.code, "P0002");
    assert.equal((await anon.rpc("get_qna_question_history", { p_question_id: deleteFirst })).data, null);
    assert.equal((await sql`select count(*)::int n from qna_private.answers where question_id=${deleteFirst}`)[0].n, 0);
    pass("real independent SQL/PostgREST locks in both first-answer/delete orders: blocked loser, contribution retained or late answer rejected; no TOCTOU/orphan");

    await clearRate();
    const storage = evidenceStorage(f.env), aid = await createAnswer(b.client, { question_id: qid, body: "공식 초기", answer_type: "official", source_description: "초기 출처" }, { bytes: png, mimeType: "image/png" }, storage);
    const initial = await answerDetail(b.client, aid), originalDescriptor = (await anon.rpc("public_qna_evidence", { p_answer_id: aid })).data;
    // Public metadata intentionally has no physical path after035. Obtain the
    // owned fixture ID privately for preservation/forged-reuse assertions.
    const originalUpload = (await sql`select evidence_upload_id from qna_private.answers where answer_id=${aid}`)[0].evidence_upload_id;
    assert.deepEqual(originalDescriptor,{mime_type:"image/png",byte_size:png.length});
    const edit = async (answer_type: string, extra: Record<string, string> = {}, image?: { bytes: Uint8Array; mimeType: "image/png" | "image/jpeg" }) => {
      const a = await answerDetail(b.client, aid); await clearRate();
      return editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: a.revision_id, body: `본문 ${answer_type}`, answer_type, ...extra }, image, image ? storage : undefined);
    };
    await edit("official", { source_description: "설명 수정" });
    assert.equal((await sql`select evidence_upload_id from qna_private.answers where answer_id=${aid}`)[0].evidence_upload_id,originalUpload);
    assert.deepEqual((await anon.rpc("public_qna_evidence", { p_answer_id: aid })).data,originalDescriptor);
    const replacementVersion = await edit("official", { source_description: "JPEG 교체" }, { bytes: jpeg, mimeType: "image/jpeg" });
    const replacementDescriptor = (await anon.rpc("public_qna_evidence", { p_answer_id: aid })).data;
    assert.notEqual((await sql`select evidence_upload_id from qna_private.answers where answer_id=${aid}`)[0].evidence_upload_id,originalUpload);
    assert.deepEqual(replacementDescriptor,{mime_type:"image/jpeg",byte_size:jpeg.length});
    await edit("experience", { experience_period: "2026-2학기" }); await edit("opinion");
    assert.deepEqual((await proxyEvidence(f.env, anon, aid, initial.revision_id)).bytes, png);
    assert.deepEqual((await proxyEvidence(f.env, anon, aid, replacementVersion)).bytes, jpeg);
    assert.equal((await anon.rpc("public_qna_evidence", { p_answer_id: aid })).data, null);
    const base = await answerDetail(b.client, aid);
    assert.equal((await b.client.rpc("edit_qna_answer", { p_answer_id: aid, p_expected_revision_id: base.revision_id, p_body: "위조 재사용", p_answer_type: "official", p_source_description: "출처", p_evidence_upload_id: originalUpload })).error?.code, "42501");
    const slot = (await b.client.rpc("begin_qna_evidence", { p_question_id: qid, p_mime_type: "image/png", p_byte_size: png.length })).data as string;
    assert.equal((await admin.storage.from(evidencePolicy.bucket).upload(slot, png, { contentType: "image/png" })).error, null);
    assert.ok((await anon.storage.from(evidencePolicy.bucket).download(slot)).error); assert.ok((await anon.storage.from(evidencePolicy.bucket).createSignedUrl(slot, 60)).error);
    await edit("official", { source_description: "새 공식 자료" }, { bytes: png, mimeType: "image/png" });
    const targetAnswer = await answerDetail(b.client, aid);
    for (const client of [anon, a.client, b.client, u.client]) {
      assert.ok((await client.storage.from(evidencePolicy.bucket).upload(originalUpload, jpeg, { contentType: "image/jpeg", upsert: true })).error);
      await client.storage.from(evidencePolicy.bucket).remove([originalUpload]);
      assert.deepEqual((await proxyEvidence(f.env, anon, aid, initial.revision_id)).bytes, png);
    }
    assert.equal((await b.client.rpc("abandon_qna_evidence", { p_upload_id: originalUpload })).data, false);
    const answerConcurrent = await Promise.all(["편집 A", "편집 B"].map(p_body => b.client.rpc("edit_qna_answer", { p_answer_id: aid, p_expected_revision_id: targetAnswer.revision_id, p_body, p_answer_type: "official", p_source_description: "새 공식 자료" })));
    assert.equal(answerConcurrent.filter(r => !r.error).length, 1); assert.equal(answerConcurrent.filter(r => r.error?.code === "40001").length, 1);
    const latestAnswer = await answerDetail(b.client, aid), ah = await answerHistory(anon, aid, qid);
    assert.equal(latestAnswer.revision_number, targetAnswer.revision_number + 1); assert.equal(latestAnswer.body, ah.revisions[0].body);
    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${b.account_id},${b.nickname},26,'페이지 답변 '||n,'opinion' from generate_series(1,21)n`;
    assert.equal((await answerDetail(anon, aid)).answer_page, 2);
    assert.ok((await questionDetail(anon, qid, 2)).answers.some(a => a.answer_id === aid));
    pass("real decoded PNG/JPEG replace/retain/type transitions, original exact historical bytes, attached assets cannot abandon/overwrite/delete, unpublished read/sign denied; answer edit/edit atomic conflict");

    for (const who of [null, a.id, b.id]) for (const table of ["question_revisions", "answer_revisions"]) await assert.rejects(sql.begin(async tx => {
      await tx.unsafe(`set local role ${who ? "authenticated" : "anon"}`); await tx`select set_config('request.jwt.claim.sub',${who ?? ""},true)`; await tx.unsafe(`select * from qna_private.${table}`);
    }));
    await assert.rejects(sql`update qna_private.question_revisions set body='수정' where question_id=${qid}`);
    await assert.rejects(sql`delete from qna_private.answer_revisions where answer_id=${aid}`);
    for (const client of [anon, a.client, b.client]) for (const table of ["question_revisions", "answer_revisions"]) assert.ok((await client.from(table).select("*")).error);
    assert.ok((await b.client.rpc("delete_qna_answer", { p_answer_id: aid })).error);
    const safe = JSON.stringify({ q: await questionHistory(anon, qid), a: ah });
    assert.doesNotMatch(safe, /account_id|auth_user_id|email|capability|verified_cohort|evidence_upload_id|object_name/);
    for (const user of f.users) assert.ok(!safe.includes(user.id) && !safe.includes(user.account_id) && !safe.includes(user.email));
    for (let n = 0; n < 43; n++) await sql`update qna_private.questions set body=${`한글 페이지 ${n}`} where question_id=${qid}`;
    const pages = await Promise.all([1, 2, 3].map(p => questionHistory(anon, qid, p)));
    assert.deepEqual(pages.map(p => p.revisions.length), [20, 20, 5]);
    assert.equal(new Set(pages.flatMap(p => p.revisions.map(r => r.revision_id))).size, 45);
    assert.equal((await anon.rpc("get_qna_question_history", { p_question_id: qid, p_limit: 21 })).error?.code, "22023");
    pass("actual immutable tables, raw SQL/PostgREST denial, safe history DTOs without private identities and deterministic disjoint 20/page paging");

    await clearRate();
    const orphanQuestion = await create("미게시 근거 삭제"), orphanVersion = await current(orphanQuestion);
    const detachedSlot = (await b.client.rpc("begin_qna_evidence", { p_question_id: orphanQuestion, p_mime_type: "image/png", p_byte_size: png.length })).data as string;
    await storage.put(detachedSlot, { bytes: png, mimeType: "image/png" });
    await deleteQuestion(a.client, { question_id: orphanQuestion, expected_revision_id: orphanVersion.revision_id });
    assert.equal((await b.client.rpc("abandon_qna_evidence", { p_upload_id: detachedSlot })).data, true); await storage.removeUnpublished(detachedSlot);
    assert.equal((await sql`select state from qna_private.evidence_uploads where upload_id=${detachedSlot}`)[0].state, "abandoned");
    assert.equal((await sql`select question_id from qna_private.evidence_uploads where upload_id=${detachedSlot}`)[0].question_id, null);
    assert.equal((await sql`select public_attribution from auth_private.archive_identity where account_id=${a.account_id}`)[0].public_attribution, "retained");
    // This runner deliberately removes its synthetic target to verify missing
    // history access. Respect the new durable permit FKs; never prune a sender.
    await sql.begin(async tx => {
      assert.equal((await tx`select count(*)::int n from qna_private.evidence_serving_permits where answer_id=${aid} and finished_at is null`)[0].n,0);
      await tx`delete from qna_private.evidence_serving_permits where answer_id=${aid} and finished_at is not null`;
      await tx`delete from qna_private.answers where answer_id=${aid}`;
      await tx`delete from qna_private.content_visibility where kind='answer' and target_id=${aid}`;
    });
    assert.equal((await anon.rpc("public_qna_revision_evidence", { p_answer_id: aid, p_revision_id: initial.revision_id })).data, null);
    assert.ok((await anon.storage.from(evidencePolicy.bucket).download(originalUpload)).error);
    pass("deleted unanswered parent preserves private detached slot until safe compensation; removed synthetic answer gates all historical evidence and does not expose unpublished content");

    const rev = (await current(qid)).revision_id;
    for (const state of ["unverified", "revoked"]) {
      await sql`update auth_private.member_verifications set state=${state} where account_id=${a.account_id}`;
      assert.equal((await a.client.rpc("edit_qna_question", { ...args, p_expected_revision_id: rev, p_preserve_topic: true })).error?.code, "42501");
      assert.equal((await a.client.rpc("delete_qna_question", { p_question_id: qid, p_expected_revision_id: rev })).error?.code, "42501");
    }
    await sql`update auth_private.member_verifications set state='verified' where account_id=${a.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`;
    assert.equal((await a.client.rpc("edit_qna_question", { ...args, p_expected_revision_id: rev, p_preserve_topic: true })).error?.code, "42501");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    assert.equal((await a.client.rpc("set_my_nickname", { p_nickname: `later_${tag}` })).error, null);
    assert.equal((await a.client.rpc("withdraw_my_account")).error, null);
    assert.equal((await a.client.rpc("edit_qna_question", { ...args, p_expected_revision_id: rev, p_preserve_topic: true })).error?.code, "42501");
    assert.equal((await admin.auth.admin.deleteUser(a.id)).error, null);
    assert.equal((await admin.rpc("finish_account_cleanup", { p_account_id: a.account_id })).data, true);
    const archived = await questionHistory(anon, qid);
    assert.ok(archived.revisions.every(r => r.author.nickname === a.nickname && r.author.cohort === 26 && r.author.withdrawn));
    assert.equal((await sql`select revision_id from qna_private.questions where question_id=${qid}`)[0].revision_id, rev);
    assert.ok((await u.client.rpc("set_my_nickname", { p_nickname: a.nickname })).error);
    pass("actual revoke/restriction/withdrawn stale JWT edit/delete denials; provider cleanup retains historical nickname/cohort, revision identities and withdrawn public attribution");

    const w = f.users[3];
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${w.account_id}`;
    const only = await createQuestion(w.client, { title: `유일 질문 ${tag}`, body: "삭제 예정", category: "other" });
    const onlyVersion = (await questionDetail(w.client, only)).question.revision_id;
    const newNickname = `new_${tag}`;
    assert.equal((await w.client.rpc("set_my_nickname", { p_nickname: newNickname })).error, null);
    await deleteQuestion(w.client, { question_id: only, expected_revision_id: onlyVersion });
    assert.equal((await sql`select public_attribution from auth_private.archive_identity where account_id=${w.account_id}`)[0].public_attribution, "none");
    assert.equal((await sql`select count(*)::int n from auth_private.archive_nickname_reservations where account_id=${w.account_id}`)[0].n, 0);
    assert.equal((await u.client.rpc("set_my_nickname", { p_nickname: w.nickname })).error, null);
    assert.ok((await u.client.rpc("set_my_nickname", { p_nickname: newNickname })).error);
    assert.equal((await w.client.rpc("withdraw_my_account")).error, null);
    assert.equal((await admin.auth.admin.deleteUser(w.id)).error, null);
    assert.equal((await admin.rpc("finish_account_cleanup", { p_account_id: w.account_id })).data, true);
    assert.equal((await u.client.rpc("set_my_nickname", { p_nickname: newNickname })).error, null);
    pass("last unanswered deletion updates existing archive truth, releases absent historical nickname only, preserves active claim until withdrawal cleanup; surviving contributions retain attribution");
    console.log(`PASS actual isolated Q&A revision provider suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL isolated Q&A revisions", errorClass: e.name, code: e.code, source: e.stack?.match(/revisions\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
