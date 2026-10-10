import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { providerFixture } from "../auth/provider-fixture";
import { editQuestion, editAnswer } from "../../src/qna/revisions";
import { questionHistory, answerHistory, answerDetail, type QnaClient } from "../../src/qna/read";
import { qnaForm } from "../../src/qna/request";
import type { CommunityClient } from "../../src/auth/community";
import type { EvidenceStorage } from "../../src/qna/evidence";
import { png, invalidImages } from "./image-fixtures";

async function fixture() {
  const f = await databaseFixture();
  for (const [id, nickname] of [[userA, "원작성자"], [userB, "다른작성자"]]) {
    await f.asUser(id, tx => tx.query("select public.ensure_my_account()"));
    await f.asUser(id, tx => tx.query("select public.set_my_nickname($1)", [nickname]));
  }
  await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26; update qna_private.settings set questions_per_window=100,answers_per_window=100");
  const query = async <T>(who: string | null, text: string, values: unknown[] = []) => (await f.asUser(who, tx => tx.query<{ value: T }>(text, values))).rows[0].value;
  const qid = await query<string>(userA, "select public.create_qna_question('원래 제목','원래 본문','academic') value");
  const current = async () => (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.questions where question_id=$1", [qid])).rows[0].revision_id;
  const edit = (who: string | null, version: string, body = "수정 본문", confirm = false) => query<string>(who, "select public.edit_qna_question($1,$2,'수정 제목',$3,'academic',$4) value", [qid, version, body, confirm]);
  return { ...f, query, qid, current, edit };
}

test("Forward revision backfill/failure/retry/backup preserves populated Auth, Notice and Q&A identities/content", async () => {
  const f = await databaseFixture({ applyMigrations: false }); let restored: PGlite | undefined;
  try {
    for (const m of f.migrations.slice(0, 24)) await f.db.exec(m.sql);
    await f.asUser(userA, tx => tx.query("select public.ensure_my_account()"));
    await f.asUser(userA, tx => tx.query("select public.set_my_nickname('최초이름')"));
    await f.db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const qid = (await f.asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('이전 제목','이전 본문','academic') id"))).rows[0].id;
    await f.asUser(userA, tx => tx.query("select public.create_qna_answer($1,'이전 답변','opinion')", [qid]));
    const before = async () => (await f.db.query<{ value: unknown }>(`select jsonb_build_object(
      'accounts',(select jsonb_agg(to_jsonb(a)) from auth_private.accounts a),
      'membership',(select jsonb_agg(to_jsonb(a)) from auth_private.member_verifications a),
      'notices',(select jsonb_agg(to_jsonb(a)) from public.notices a),
      'questions',(select jsonb_agg(to_jsonb(a)-'revision_id'-'revision_number'-'edited_at'-'first_answer_at') from qna_private.questions a),
      'answers',(select jsonb_agg(to_jsonb(a)-'revision_id'-'revision_number'-'edited_at') from qna_private.answers a)) value`)).rows[0].value;
    const original = await before(), forward = f.migrations[24];
    assert.match(forward.name, /0025/);
    await assert.rejects(f.db.exec(forward.sql.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/); await f.db.exec("rollback");
    assert.deepEqual(await before(), original);
    assert.equal((await f.db.query<{ value: null }>("select to_regclass('qna_private.question_revisions') value")).rows[0].value, null);
    for (const m of f.migrations.slice(24)) await f.db.exec(m.sql);
    assert.deepEqual(await before(), original);
    const snapshots = (await f.db.query<{ revision_id: string; revision_at: Date }>("select * from qna_private.question_revisions")).rows;
    assert.equal(snapshots.length, 1);
    assert.equal((await f.db.query("select * from qna_private.answer_revisions")).rows.length, 1);
    const q = (await f.db.query<{ revision_id: string; created_at: Date; first_answer_at: Date }>("select * from qna_private.questions")).rows[0];
    assert.ok(q.first_answer_at); assert.equal(snapshots[0].revision_id, q.revision_id); assert.equal(String(snapshots[0].revision_at), String(q.created_at));
    await assert.rejects(f.db.exec(forward.sql), /already exists/); await f.db.exec("rollback");
    assert.deepEqual(await before(), original);
    const backup = await f.db.dumpDataDir(); restored = new PGlite({ loadDataDir: backup }); await restored.waitReady;
    assert.deepEqual((await restored.query("select * from qna_private.question_revisions")).rows, snapshots);
    assert.equal((await restored.query<{ revision_id: string }>("select revision_id from qna_private.questions")).rows[0].revision_id, q.revision_id);
  } finally { await restored?.close(); await f.db.close(); }
});

test("Author/version/first-answer lock checks are authoritative; unanswered no-op keeps version; denied states preserve content", async () => {
  const f = await fixture();
  try {
    const initial = await f.current();
    for (const who of [null, userB, unconfirmed]) await assert.rejects(f.edit(who, initial), /permission denied|Author required|Authentication required/);
    const version = await f.edit(userA, initial);
    assert.notEqual(version, initial); assert.equal(await f.edit(userA, version), version);
    await assert.rejects(f.edit(userA, initial), /Revision conflict/);
    assert.equal((await f.db.query("select * from qna_private.question_revisions")).rows.length, 2);
    await f.query(userB, "select public.create_qna_answer($1,'공동 답변','opinion') value", [f.qid]);
    assert.equal(await f.current(), version, "first answer metadata is not a content edit");
    await assert.rejects(f.edit(userA, version, "답변 후 수정"), /Question locked/);
    await assert.rejects(f.edit(userA, version, "답변 후 수정", true), /Question locked/);
    await assert.rejects(f.edit(userA, version), /Question locked/);
    const final = version;
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    for (const state of ["unverified", "revoked"]) {
      await f.db.query("update auth_private.member_verifications set state=$1 where account_id=$2", [state, account]);
      await assert.rejects(f.edit(userA, final, "금지", true), /Member verification required/);
    }
    await f.db.query("update auth_private.member_verifications set state='verified' where account_id=$1", [account]);
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]);
    await assert.rejects(f.edit(userA, final, "금지", true), /Writing restricted/);
    await f.db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [account]);
    await f.asUser(userA, tx => tx.query("select public.withdraw_my_account()"));
    await assert.rejects(f.edit(userA, final, "금지", true), /Account withdrawn/);
    assert.equal(await f.current(), final);
    const history = await f.query<{ revisions: { body: string; author: { nickname: string; withdrawn: boolean } }[] }>(null, "select public.get_qna_question_history($1) value", [f.qid]);
    assert.deepEqual(history.revisions.map(r => r.body), ["수정 본문", "원래 본문"]);
    assert.ok(history.revisions.every(r => r.author.nickname === "원작성자" && r.author.withdrawn));
  } finally { await f.db.close(); }
});

test("Immutable history is private at table boundary and bounded/disjoint/public at DTO boundary", async () => {
  const f = await fixture();
  try {
    for (let n = 0; n < 43; n++) await f.db.query("update qna_private.questions set body=$1 where question_id=$2", [`추가 본문 ${n}`, f.qid]);
    for (const sql of ["update qna_private.question_revisions set body='변조'", "delete from qna_private.question_revisions"]) await assert.rejects(f.db.exec(sql), /Immutable revision/);
    await assert.rejects(f.db.query("update qna_private.questions set author_nickname='변조' where question_id=$1", [f.qid]), /Immutable archive identity/);
    for (const role of ["anon", "authenticated"]) for (const table of ["question_revisions", "answer_revisions"]) {
      const flags = (await f.db.query<{ rls: boolean; access: boolean }>("select relrowsecurity rls,has_table_privilege($1,oid,'SELECT,INSERT,UPDATE,DELETE') access from pg_class where oid=$2::regclass", [role, `qna_private.${table}`])).rows[0];
      assert.equal(flags.rls, true); assert.equal(flags.access, false);
    }
    for (const who of [null, userA, userB]) await assert.rejects(f.asUser(who, tx => tx.query("select * from qna_private.question_revisions")), /permission denied/);
    const client = { rpc: async (name: string, args: Record<string, unknown>) => ({ data: await f.query(null, `select public.${name}($1,$2,$3) value`, [args.p_question_id, args.p_page, args.p_limit]), error: null }) } as unknown as QnaClient;
    const pages = await Promise.all([1, 2, 3].map(p => questionHistory(client, f.qid, p)));
    assert.deepEqual(pages.map(p => p.revisions.length), [20, 20, 4]); assert.deepEqual(pages.map(p => p.has_more), [true, true, false]);
    assert.equal(new Set(pages.flatMap(p => p.revisions.map(r => r.revision_id))).size, 44);
    assert.deepEqual(pages[0], await questionHistory(client, f.qid));
    assert.equal(pages[2].revisions.at(-1)?.revision_number, 1);
    assert.doesNotMatch(JSON.stringify(pages), /account_id|auth_user_id|email|evidence_upload_id/);
    for (const [page, limit] of [[0, 20], [10001, 20], [1, 21], [1, null]]) await assert.rejects(f.query(null, "select public.get_qna_question_history($1,$2,$3) value", [f.qid, page, limit]), /Invalid query/);
  } finally { await f.db.close(); }
});

test("Answer type/source/period/image revisions retain published historical evidence and deny reuse/private assets", async () => {
  const f = await fixture();
  try {
    const upload = async (who: string, parent = f.qid) => {
      const id = await f.query<string>(who, "select public.begin_qna_evidence($1,'image/png',$2) value", [parent, png.length]);
      await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',$1,$2)", [id, JSON.stringify({ mimetype: "image/png", size: png.length })]); return id;
    };
    const oldImage = await upload(userA);
    const aid = await f.query<string>(userA, "select public.create_qna_answer($1,'초기 공식','official','초기 출처',null,$2) value", [f.qid, oldImage]);
    const current = async () => (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.answers where answer_id=$1", [aid])).rows[0].revision_id;
    const initial = await current();
    const edit = (type: string, source: string | null, period: string | null, image: string | null = null, who = userA, version?: string) => current().then(v => f.query<string>(who, "select public.edit_qna_answer($1,$2,$3,$4,$5,$6,$7) value", [aid, version ?? v, `본문 ${type} ${source ?? period}`, type, source, period, image]));
    await assert.rejects(edit("official", "침해", null, null, userB), /Author required/);
    await assert.rejects(edit("experience", null, null), /Invalid answer/);
    await edit("official", "수정 출처", null);
    assert.equal((await f.db.query<{ id: string }>("select evidence_upload_id id from qna_private.answers where answer_id=$1", [aid])).rows[0].id, oldImage);
    const replacement = await upload(userA), unpublished = await upload(userB);
    await assert.rejects(edit("official", "다른 사용자 자료", null, unpublished), /Evidence unavailable/);
    await edit("official", "교체 출처", null, replacement);
    await assert.rejects(edit("official", "재사용 거부", null, oldImage), /Evidence unavailable/);
    await assert.rejects(edit("official", "오래된 버전", null, null, userA, initial), /Revision conflict/);
    await edit("experience", null, "2026-2학기"); await edit("opinion", null, null);
    await assert.rejects(edit("official", "이미지 필요", null), /Invalid answer/);
    for (const id of [oldImage, replacement]) {
      assert.equal(await f.query(null, "select public.qna_evidence_is_public($1) value", [id]), true);
      assert.equal(await f.query(userA, "select public.abandon_qna_evidence($1) value", [id]), false);
    }
    assert.equal(await f.query(null, "select public.qna_evidence_is_public($1) value", [unpublished]), false);
    const descriptor = await f.query<{ object_name: string }>(null, "select public.public_qna_revision_evidence($1,$2) value", [aid, initial]); assert.equal(descriptor.object_name, oldImage);
    assert.equal(await f.query(null, "select public.public_qna_evidence($1) value", [aid]), null);
    const client = { rpc: async (_: string, args: Record<string, unknown>) => ({ data: await f.query(null, "select public.get_qna_answer_history($1,$2,$3) value", [args.p_answer_id, args.p_page, args.p_limit]), error: null }) } as unknown as QnaClient;
    const history = await answerHistory(client, aid, f.qid);
    assert.deepEqual(history.revisions.map(r => r.answer_type), ["opinion", "experience", "official", "official", "official"]);
    assert.equal(history.revisions.at(-1)?.revision_id, initial); assert.equal(history.revisions[0].is_current, true);
    assert.doesNotMatch(JSON.stringify(history), /evidence_upload_id|account_id|auth_user_id/);
    for (const text of ["update qna_private.answer_revisions set body='変造'", "delete from qna_private.answer_revisions"]) await assert.rejects(f.db.exec(text), /Immutable revision/);
  } finally { await f.db.close(); }
});

test("Unanswered delete is versioned, cascades history safely and detaches abandoned uploads; first answer is a permanent boundary", async () => {
  const f = await fixture();
  try {
    const old = await f.current(), version = await f.edit(userA, old);
    const remove = (who: string | null, v = version) => f.query(who, "select public.delete_qna_question($1,$2) value", [f.qid, v]);
    await assert.rejects(remove(userB), /Author required/); await assert.rejects(remove(null), /permission denied/); await assert.rejects(remove(userA, old), /Revision conflict/);
    const slot = await f.query<string>(userB, "select public.begin_qna_evidence($1,'image/png',$2) value", [f.qid, png.length]);
    await remove(userA);
    assert.equal(await f.query(null, "select public.get_qna_question_history($1) value", [f.qid]), null);
    assert.equal((await f.db.query("select * from qna_private.question_revisions")).rows.length, 0);
    const detached = (await f.db.query<{ question_id: null; state: string }>("select question_id,state from qna_private.evidence_uploads where upload_id=$1", [slot])).rows[0]; assert.deepEqual(detached, { question_id: null, state: "abandoned" });
    assert.equal(await f.query(userB, "select public.abandon_qna_evidence($1) value", [slot]), true);
    const second = await f.query<string>(userA, "select public.create_qna_question('다음 질문','본문','academic') value");
    await assert.rejects(f.query(userB, "select public.create_qna_answer($1,'자료','official','출처',null,$2) value", [second, slot]), /Evidence unavailable/);
    const aid = await f.query<string>(userB, "select public.create_qna_answer($1,'공동 기여','opinion') value", [second]);
    const rev = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.questions where question_id=$1", [second])).rows[0].revision_id;
    await assert.rejects(f.query(userA, "select public.delete_qna_question($1,$2) value", [second, rev]), /Question has answers/);
    // Generated fixture only: future privileged removal cannot restore author deletion.
    await f.db.query("delete from qna_private.answers where answer_id=$1", [aid]);
    await assert.rejects(f.query(userA, "select public.delete_qna_question($1,$2) value", [second, rev]), /Question has answers/);
    await assert.rejects(f.db.query("update qna_private.questions set first_answer_at=null where question_id=$1", [second]), /Immutable first answer event/);
  } finally { await f.db.close(); }
});

test("Replacement service denies malformed evidence/ownership before upload and compensates only unpublished conflict assets", async () => {
  const f = providerFixture(), aid = userB, slot = "44444444-4444-4444-8444-444444444444", calls: string[] = [];
  let mine = true, canAbandon = true;
  const client = { ...f.client, rpc: async (name: string) => {
    calls.push(name);
    if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name === "qna_limits") return { data: { title_max: 160, body_max: 12000 }, error: null };
    if (name === "get_public_qna_answer") return { data: { answer_id: aid, question_id: userA, answer_page: 1, revision_id: userA, revision_number: 1, edited_at: null,
      body: "기존", answer_type: "official", source_description: "기존 출처", experience_period: null, has_evidence: true,
      currentness: { valid_count: 0, changed_count: 0, inaccurate_count: 0, valid_latest_at: null, changed_latest_at: null, inaccurate_latest_at: null, first_changed_report_at: null, last_changed_report_at: null }, helpful_count: 0, not_helpful_count: 0, my_helpfulness: null, helpfulness_token: null,
      created_at: "2026-10-09Z", author: { nickname: "원작성자", cohort: 26, withdrawn: false }, is_mine: mine }, error: null };
    if (name === "begin_qna_evidence") return { data: slot, error: null };
    if (name === "edit_qna_answer") return { data: null, error: { code: "40001" } };
    if (name === "abandon_qna_evidence") return { data: canAbandon, error: null };
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const storage: EvidenceStorage = { put: async () => { calls.push("put"); }, removeUnpublished: async () => { calls.push("remove"); } };
  const input = { question_id: userA, answer_id: aid, expected_revision_id: userA, body: "수정", answer_type: "official", source_description: "출처" };
  for (const image of invalidImages) { calls.length = 0; await assert.rejects(editAnswer(client, input, image, storage)); assert.ok(!calls.includes("begin_qna_evidence")); }
  mine = false; calls.length = 0; await assert.rejects(editAnswer(client, input, { bytes: png, mimeType: "image/png" }, storage), /forbidden/); assert.ok(!calls.includes("put"));
  mine = true; calls.length = 0; await assert.rejects(editAnswer(client, input, { bytes: png, mimeType: "image/png" }, storage), /conflict/);
  assert.deepEqual(calls.slice(-4), ["put", "edit_qna_answer", "abandon_qna_evidence", "remove"]);
  canAbandon = false; calls.length = 0; await assert.rejects(editAnswer(client, input, { bytes: png, mimeType: "image/png" }, storage)); assert.ok(!calls.includes("remove"));
  await assert.rejects(editAnswer(client, { ...input, account_id: userA }), /invalid_input/);
});

test("Allowed question deletion releases only absent public attribution; active claims and surviving answers stay protected", async () => {
  const f = await fixture();
  try {
    const account = (await f.db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    await f.query(userA, "select public.set_my_nickname('현재이름') value");
    const keep = await f.query<string>(userA, "select public.create_qna_question('남은 질문','본문','other') value");
    await f.query(userA, "select public.delete_qna_question($1,$2) value", [f.qid, await f.current()]);
    assert.equal((await f.db.query<{ public_attribution: string }>("select public_attribution from auth_private.archive_identity where account_id=$1", [account])).rows[0].public_attribution, "retained");
    assert.equal((await f.db.query("select * from auth_private.archive_nickname_reservations where account_id=$1", [account])).rows.length, 1);
    await f.query(userB, "select public.set_my_nickname('원작성자') value");
    await assert.rejects(f.query(userB, "select public.set_my_nickname('현재이름') value"), /Nickname|duplicate/);
    const keepVersion = (await f.db.query<{ revision_id: string }>("select revision_id from qna_private.questions where question_id=$1", [keep])).rows[0].revision_id;
    await f.query(userA, "select public.delete_qna_question($1,$2) value", [keep, keepVersion]);
    assert.equal((await f.db.query<{ public_attribution: string }>("select public_attribution from auth_private.archive_identity where account_id=$1", [account])).rows[0].public_attribution, "none");
    await assert.rejects(f.query(userB, "select public.set_my_nickname('현재이름') value"), /Nickname|duplicate/);
    await f.query(userA, "select public.withdraw_my_account() value");
    await f.db.query("delete from auth.users where id=$1", [userA]);
    assert.equal((await f.db.query<{ ok: boolean }>("select public.finish_account_cleanup($1) ok", [account])).rows[0].ok, true);
    await f.query(userB, "select public.set_my_nickname('현재이름') value");
  } finally { await f.db.close(); }
  const g = await fixture();
  try {
    const other = await g.query<string>(userB, "select public.create_qna_question('다른 질문','본문','other') value");
    await g.query(userA, "select public.create_qna_answer($1,'남는 답변','opinion') value", [other]);
    await g.query(userA, "select public.delete_qna_question($1,$2) value", [g.qid, await g.current()]);
    await g.query(userA, "select public.set_my_nickname('새현재이름') value");
    await assert.rejects(g.query(userB, "select public.set_my_nickname('원작성자') value"), /Nickname reserved/);
    const state = (await g.db.query<{ public_attribution: string }>("select public_attribution from auth_private.archive_identity i join auth_private.accounts a using(account_id) where a.auth_user_id=$1", [userA])).rows[0];
    assert.equal(state.public_attribution, "retained");
  } finally { await g.db.close(); }
});

test("Current answer navigation preserves creation order beyond the first twenty answers", async () => {
  const f = await fixture();
  try {
    const aid = await f.query<string>(userA, "select public.create_qna_answer($1,'오래된 답변','opinion') value", [f.qid]);
    for (let n = 0; n < 21; n++) await f.query(userB, "select public.create_qna_answer($1,$2,'opinion') value", [f.qid, `새 답변 ${n}`]);
    const client = { rpc: async (_name: string, args: Record<string, unknown>) => ({ data: await f.query(null, "select public.get_public_qna_answer($1) value", [args.p_answer_id]), error: null }) } as unknown as QnaClient;
    const before = await answerDetail(client, aid, f.qid); assert.equal(before.answer_page, 2);
    await f.query(userA, "select public.edit_qna_answer($1,$2,'오래된 답변 수정','opinion') value", [aid, before.revision_id]);
    const after = await answerDetail(client, aid, f.qid); assert.equal(after.answer_page, 2); assert.equal(after.created_at, before.created_at);
    assert.equal(after.body, "오래된 답변 수정");
  } finally { await f.db.close(); }
});

test("Edit forms reject forged/duplicate/omitted fields; legacy topic attestation cannot bypass first-answer lock", async () => {
  const encoded = "operation=edit_question&question_id=" + userA + "&expected_revision_id=" + userB + "&title=title&body=body&category=academic";
  const request = (body: string) => new Request("http://localhost/qna/actions", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });
  assert.equal((await qnaForm(request(encoded + "&preserve_topic=confirmed"))).get("preserve_topic"), "confirmed");
  for (const tail of ["&preserve_topic=false", "&preserve_topic=confirmed&preserve_topic=confirmed", "&account_id=forged", "&expected_revision_id=" + userA]) await assert.rejects(qnaForm(request(encoded + tail)), /invalid_input/);
  await assert.rejects(qnaForm(request(encoded.replace(/&expected_revision_id=[^&]+/, ""))), /invalid_input/);
  const f = providerFixture(); let writes = 0;
  const client = { ...f.client, rpc: async (name: string) => {
    if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name === "qna_limits") return { data: { title_max: 160, body_max: 12000 }, error: null };
    if (name === "get_public_qna") return { data: { question: { question_id: userA, revision_id: userB, revision_number: 1, edited_at: null, has_replies: true,
      title: "제목", body: "본문", category: "academic", created_at: "2026-10-09Z", is_mine: true, answer_count: 1,
      author: { nickname: "원작성자", cohort: 26, withdrawn: false } }, answers: [], accepted_answer: null, acceptance_token: null, page: 1, page_size: 20, has_more: false, sort: "newest" }, error: null };
    if (name === "edit_qna_question") { writes++; return { data: userA, error: null }; } return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const input = { question_id: userA, expected_revision_id: userB, title: "수정", body: "본문", category: "academic" };
  await assert.rejects(editQuestion(client, input), /question_locked/); assert.equal(writes, 0);
  await assert.rejects(editQuestion(client, { ...input, preserve_topic: true }), /question_locked/); assert.equal(writes, 0);
});
