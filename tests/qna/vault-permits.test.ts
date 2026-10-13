import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { userA, userB } from "../auth/database-fixture";
import { vaultFoundationFixture } from "./vault-foundation-fixture";

test("035 vault model closes direct access, preserves every revision and fails closed through conversion and durable delivery", async t => {
  const f = await vaultFoundationFixture(), worker = randomUUID();
  await f.db.exec(await readFile("supabase/migrations/202610120039_qna_evidence_response_fence.sql", "utf8"));
  const begin = (identity: string | null = null, mode = "public", revision: string | null = null) => f.asService(tx => tx.query<{ value: { permit_id: string; evidence_id: string } }>(
    "select public.begin_qna_evidence_delivery($1,$2,$3,$4,$5) value", [f.answer, revision, identity, mode, worker]));
  try {
    await t.test("legacy/current objects are all inventoried; clients cannot invoke service permits, discover paths or bypass restrictive RLS", async () => {
      const inventory = (await f.asService(tx => tx.query<{ value: Record<string, unknown>[] }>("select public.qna_evidence_vault_inventory(50) value"))).rows[0].value;
      assert.equal(inventory.length, 2);
      assert.deepEqual(new Set(inventory.map(i => i.evidence_id)), new Set([f.initial.id, f.replacement.id]));
      await f.db.exec("create policy unrelated_permissive on storage.objects for all to anon,authenticated using(true) with check(true)");
      for (const who of [null, userA, userB]) {
        assert.equal((await f.asUser(who, tx => tx.query("select * from storage.objects where bucket_id in ('qna-evidence','qna-evidence-vault')"))).rows.length, 0);
        await assert.rejects(f.asUser(who, tx => tx.query("select public.begin_qna_evidence_delivery($1,null,null,'public',$2)", [f.answer, worker])), /permission denied/);
        await assert.rejects(f.asUser(who, tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [f.answer, worker])), /permission denied/);
        await assert.rejects(f.asUser(who, tx => tx.query("select public.qna_evidence_vault_inventory(50)")), /permission denied/);
      }
      assert.equal((await f.asUser(null, tx => tx.query<{ value: unknown }>("select public.public_qna_evidence($1) value", [f.answer]))).rows[0].value, null);
      assert.equal((await f.asUser(null, tx => tx.query<{ value: boolean }>("select public.qna_evidence_is_public($1) value", [f.initial.id]))).rows[0].value, false);
      await assert.rejects(begin(), /Evidence unavailable/);
    });
    await t.test("copy/digest mismatch preserves original; ready is impossible until physical source closure and fresh denial", async () => {
      for (const image of [f.initial, f.replacement]) {
        const path = (await f.db.query<{ vault_path: string }>("select vault_path from qna_private.evidence_object_map where evidence_id=$1", [image.id])).rows[0].vault_path;
        await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence-vault',$1,$2)", [path, JSON.stringify({ mimetype: image.mimeType, size: image.bytes.length })]);
        await assert.rejects(f.asService(tx => tx.query("select public.verify_qna_evidence_conversion($1,$2,$3,$4,$5)", [image.id, image.sha256, "0".repeat(64), image.bytes.length, image.mimeType])), /Evidence integrity/);
        assert.equal((await f.db.query("select * from storage.objects where bucket_id='qna-evidence' and name=$1", [image.id])).rows.length, 1);
        await f.asService(tx => tx.query("select public.verify_qna_evidence_conversion($1,$2,$2,$3,$4)", [image.id, image.sha256, image.bytes.length, image.mimeType]));
        await f.asService(tx => tx.query("select public.retire_qna_evidence_conversion($1)", [image.id]));
        await assert.rejects(f.asService(tx => tx.query("select public.close_qna_evidence_conversion($1,true)", [image.id])), /closure incomplete/);
        await f.db.query("delete from storage.objects where bucket_id='qna-evidence' and name=$1", [image.id]);
        await assert.rejects(f.asService(tx => tx.query("select public.close_qna_evidence_conversion($1,false)", [image.id])), /closure incomplete/);
        await f.asService(tx => tx.query("select public.close_qna_evidence_conversion($1,true)", [image.id]));
        await f.asService(tx => tx.query("select public.close_qna_evidence_conversion($1,true)", [image.id]));
        await assert.rejects(f.asService(tx => tx.query("insert into storage.objects(bucket_id,name,metadata) values('qna-evidence',$1,'{}')", [image.id])), /Retired Q&A evidence path/);
        await assert.rejects(f.asService(tx => tx.query("update storage.objects set bucket_id='qna-evidence',name=$1 where bucket_id='qna-evidence-vault' and name=$2", [image.id, path])), /Retired Q&A evidence path/);
      }
      assert.equal((await f.asService(tx => tx.query<{ value: unknown[] }>("select public.qna_evidence_vault_inventory(50) value"))).rows[0].value.length, 0);
      const metadata = (await f.asUser(null, tx => tx.query<{ value: Record<string, unknown> }>("select public.public_qna_revision_evidence($1,$2) value", [f.answer, f.revision]))).rows[0].value;
      assert.deepEqual(Object.keys(metadata).sort(), ["byte_size", "mime_type"]);
      assert.equal(metadata.mime_type, "image/png");
    });
    await t.test("guest/current/history permits persist across closing; wrong-worker completion fails and no TTL reclaims them", async () => {
      const historical = (await begin(null, "public", f.revision)).rows[0].value;
      assert.equal(historical.evidence_id, f.initial.id);
      const current = (await begin(userA)).rows[0].value;
      assert.equal(current.evidence_id, f.replacement.id);
      for (const permit of [historical, current]) await f.asService(tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [permit.permit_id, worker]));
      await assert.rejects(f.asService(tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [current.permit_id, randomUUID()])), /Evidence unavailable/);
      await f.db.query("update qna_private.content_visibility set state='closing',version=gen_random_uuid() where kind='question' and target_id=$1", [f.question]);
      await assert.rejects(begin(), /Evidence unavailable/);
      for (const permit of [historical, current]) await assert.rejects(f.asService(tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [permit.permit_id, worker])), /Evidence unavailable/);
      await f.db.exec("update qna_private.evidence_serving_permits set created_at='2000-01-01T00:00:00Z'");
      assert.equal((await f.db.query<{ n: number }>("select count(*)::int n from qna_private.evidence_serving_permits where finished_at is null and mode='public'")).rows[0].n, 2);
      await assert.rejects(f.asService(tx => tx.query("select public.finish_qna_evidence_delivery($1,$2)", [current.permit_id, randomUUID()])), /delivery unavailable/);
      for (const permit of [historical, current]) {
        await f.asService(tx => tx.query("select public.finish_qna_evidence_delivery($1,$2)", [permit.permit_id, worker]));
        await assert.rejects(f.asService(tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [permit.permit_id, worker])), /Evidence unavailable/);
        await f.asService(tx => tx.query("select public.finish_qna_evidence_delivery($1,$2)", [permit.permit_id, worker]));
      }
      assert.equal((await f.db.query<{ n: number }>("select count(*)::int n from qna_private.evidence_serving_permits where finished_at is null")).rows[0].n, 0);
      await f.db.query("update qna_private.content_visibility set state='hidden',version=gen_random_uuid() where kind='question' and target_id=$1", [f.question]);
      assert.equal((await f.asUser(null, tx => tx.query<{ value: unknown }>("select public.public_qna_revision_evidence($1,$2) value", [f.answer, f.revision]))).rows[0].value, null);
    });
    await t.test("only confirmed active qna_moderator can admit hidden history; other capabilities and withdrawn identities fail", async () => {
      await assert.rejects(begin(userB, "moderator", f.revision), /Evidence unavailable/);
      await f.db.query("insert into auth_private.account_capabilities values($1,'admin'),($1,'verification_reviewer')", [f.reviewerAccount]);
      await assert.rejects(begin(userB, "moderator", f.revision), /Evidence unavailable/);
      await f.db.query("insert into auth_private.account_capabilities values($1,'qna_moderator')", [f.reviewerAccount]);
      await f.db.query("update auth_private.member_verifications set state='revoked' where account_id=$1", [f.reviewerAccount]);
      await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=$1", [f.reviewerAccount]);
      const moderator = (await begin(userB, "moderator", f.revision)).rows[0].value;
      await f.asService(tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [moderator.permit_id, worker]));
      await f.db.query("delete from auth_private.account_capabilities where account_id=$1 and capability='qna_moderator'", [f.reviewerAccount]);
      await assert.rejects(f.asService(tx => tx.query("select public.revalidate_qna_evidence_delivery($1,$2)", [moderator.permit_id, worker])), /Evidence unavailable/);
      await f.asService(tx => tx.query("select public.finish_qna_evidence_delivery($1,$2)", [moderator.permit_id, worker]));
      await assert.rejects(begin(userB, "moderator", f.revision), /Evidence unavailable/);
      await f.db.query("update auth_private.accounts set lifecycle='withdrawn',withdrawn_at=clock_timestamp() where account_id=$1", [f.reviewerAccount]);
      await assert.rejects(begin(userB), /Evidence unavailable/);
    });
    await t.test("restore keeps logical image/revision/content identity and exact stored journal digests", async () => {
      await f.db.query("update qna_private.content_visibility set state='visible',version=gen_random_uuid() where kind='question' and target_id=$1", [f.question]);
      const original = (await f.db.query<{ value: unknown }>(`select jsonb_build_object(
        'questions',(select jsonb_agg(to_jsonb(q)) from qna_private.questions q),
        'answers',(select jsonb_agg(to_jsonb(a)) from qna_private.answers a),
        'revisions',(select jsonb_agg(to_jsonb(r) order by revision_number) from qna_private.answer_revisions r)) value`)).rows[0].value;
      assert.deepEqual(original, f.original);
      for (const image of [f.initial, f.replacement]) {
        const mapping = (await f.db.query<{ sha256: string; state: string }>("select sha256,state from qna_private.evidence_object_map where evidence_id=$1", [image.id])).rows[0];
        assert.equal(mapping.sha256, image.sha256); assert.equal(mapping.state, "ready");
      }
    });
  } finally { await f.db.close(); }
});
