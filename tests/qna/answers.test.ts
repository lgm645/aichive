import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { providerFixture } from "../auth/provider-fixture";
import { createAnswer } from "../../src/qna/write";
import { evidenceFile, evidencePolicy, type EvidenceImage, type EvidenceStorage } from "../../src/qna/evidence";
import { qnaForm } from "../../src/qna/request";
import type { CommunityClient } from "../../src/auth/community";

const png = new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1EAAAAASUVORK5CYII=", "base64"));

test("Multiple/self typed answers persist; wrong parent/type/evidence/identity denies and Storage exposes only linked evidence", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const [who, name] of [[userA, "답변자A"], [userB, "답변자B"]]) { await asUser(who, tx => tx.query("select public.ensure_my_account()")); await asUser(who, tx => tx.query("select public.set_my_nickname($1)", [name])); }
    const account = (await db.query<{ account_id: string }>("select account_id from auth_private.accounts where auth_user_id=$1", [userA])).rows[0].account_id;
    await db.exec("update auth_private.member_verifications set state='verified',verified_cohort=26");
    const qid = (await asUser(userA, tx => tx.query<{ id: string }>("select public.create_qna_question('제목','본문','academic') id"))).rows[0].id;
    const answer = (who: string | null, type = "opinion", period: string | null = null, source: string | null = null, evidence: string | null = null, parent = qid) => asUser(who, tx => tx.query<{ id: string }>("select public.create_qna_answer($1,'답변 본문',$2,$3,$4,$5) id", [parent, type, source, period, evidence]));
    await answer(userA); await answer(userA); await answer(userB, "experience", "2026-2학기");
    assert.equal((await db.query("select * from qna_private.answers")).rows.length, 3);
    await assert.rejects(answer(null), /permission denied/); await assert.rejects(answer(userA, "opinion", null, null, null, userB), /Question unavailable/);
    for (const type of ["official", "experience", "unknown"]) await assert.rejects(answer(userA, type), /Invalid answer/);
    await assert.rejects(answer(userA, "opinion", "2026년"), /Invalid answer/);
    const slot = (await asUser(userA, tx => tx.query<{ id: string }>("select public.begin_qna_evidence($1,'image/png',$2) id", [qid, png.length]))).rows[0].id;
    await assert.rejects(answer(userA, "official", null, "학사공지", slot), /Evidence unavailable/);
    await db.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',$1,$2)", [slot, JSON.stringify({ mimetype: "image/png", size: png.length })]);
    assert.equal((await asUser(null, tx => tx.query("select * from storage.objects where name=$1", [slot]))).rows.length, 0);
    await assert.rejects(answer(userB, "official", null, "학사공지", slot), /Evidence unavailable/);
    const aid = (await answer(userA, "official", null, "학사공지", slot)).rows[0].id;
    assert.equal((await asUser(null, tx => tx.query("select * from storage.objects where name=$1", [slot]))).rows.length, 1);
    assert.equal((await asUser(userA, tx => tx.query<{ ok: boolean }>("select public.abandon_qna_evidence($1) ok", [slot]))).rows[0].ok, false);
    await assert.rejects(answer(userA, "official", null, "학사공지", slot), /Evidence unavailable/);
    for (const who of [null, userA, userB]) {
      assert.equal((await asUser(who, tx => tx.query("delete from storage.objects where name=$1 returning *", [slot]))).rows.length, 0);
      assert.equal((await asUser(who, tx => tx.query("update storage.objects set metadata='{}' where name=$1 returning *", [slot]))).rows.length, 0);
      await assert.rejects(asUser(who, tx => tx.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence','forged','{}')")), /row-level security/);
    }
    assert.equal((await asUser(null, tx => tx.query<{ value: { object_name: string } }>("select public.public_qna_evidence($1) value", [aid]))).rows[0].value.object_name, slot);
    assert.equal((await asUser(null, tx => tx.query<{ ok: boolean }>("select public.qna_evidence_is_public('not-a-uuid') ok"))).rows[0].ok, false);
    await db.query("update auth_private.member_verifications set state='revoked' where account_id=$1", [account]); await assert.rejects(answer(userA), /Member verification required/);
    await db.query("update auth_private.member_verifications set state='verified' where account_id=$1", [account]);
    await db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [account]); await assert.rejects(answer(userA), /Writing restricted/);
    await db.query("update auth_private.operational_restrictions set restricted=false where account_id=$1", [account]);
    await asUser(userA, tx => tx.query("select public.withdraw_my_account()")); await assert.rejects(answer(userA), /Account withdrawn/);
    assert.equal((await db.query("select * from qna_private.answers")).rows.length, 4);
    await assert.rejects(asUser(userB, tx => tx.query("select public.create_qna_answer($1,'body','opinion',null,null,null,$2)", [qid, account])), /does not exist/);
  } finally { await db.close(); }
});

test("Official answer service never accepts client object identity; failed publication removes only an abandoned unpublished slot", async () => {
  const f = providerFixture(), slot = "22222222-2222-4222-8222-222222222222", aid = "33333333-3333-4333-8333-333333333333";
  let fail = false, canAbandon = true; const calls: string[] = [];
  const client = { ...f.client, rpc: async (name: string, args?: Record<string, unknown>) => {
    calls.push(name);
    if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name === "qna_limits") return { data: { title_max: 160, body_max: 12000 }, error: null };
    if (name === "begin_qna_evidence") return { data: slot, error: null };
    if (name === "abandon_qna_evidence") return { data: canAbandon, error: null };
    if (name === "create_qna_answer") { assert.equal(args?.p_evidence_upload_id, slot); return { data: fail ? null : aid, error: fail ? { code: "42501" } : null }; }
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const storage: EvidenceStorage = { put: async id => { assert.equal(id, slot); calls.push("put"); }, removeUnpublished: async id => { assert.equal(id, slot); calls.push("remove"); } };
  const input = { question_id: userA, body: "본문", answer_type: "official", source_description: "학사공지" }, image: EvidenceImage = { bytes: png, mimeType: "image/png" };
  assert.equal(await createAnswer(client, input, image, storage), aid);
  for (const key of ["author", "account_id", "evidence_upload_id", "object_name", "created_at"]) await assert.rejects(createAnswer(client, { ...input, [key]: slot }, image, storage), /invalid_input/);
  fail = true; calls.length = 0; await assert.rejects(createAnswer(client, input, image, storage), /forbidden/); assert.deepEqual(calls.slice(-4), ["put", "create_qna_answer", "abandon_qna_evidence", "remove"]);
  canAbandon = false; calls.length = 0; await assert.rejects(createAnswer(client, input, image, storage)); assert.ok(!calls.includes("remove"));
});

test("Official image/form boundary rejects active MIME, invalid magic, oversized and duplicate multipart payloads", async () => {
  assert.equal((await evidenceFile(new File([png], "ignored.png", { type: "image/png" }))).mimeType, "image/png");
  for (const file of [new File(["<svg onload=alert(1)>"], "x.png", { type: "image/png" }), new File([png], "x.svg", { type: "image/svg+xml" }), new File([new Uint8Array(evidencePolicy.maxBytes + 1)], "x.png", { type: "image/png" })]) await assert.rejects(evidenceFile(file), /invalid_input/);
  const form = new FormData(); form.set("operation", "answer"); form.set("question_id", userA); form.set("body", "한글 답변"); form.set("answer_type", "official"); form.set("source_description", "학사공지"); form.set("evidence", new File([png], "x.png", { type: "image/png" }));
  const req = () => new Request("http://localhost/qna/actions", { method: "POST", body: form });
  assert.ok((await qnaForm(req())).get("evidence") instanceof File);
  form.append("body", "duplicate"); await assert.rejects(qnaForm(req()), /invalid_input/);
});
