import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import postgres from "postgres";
import { qnaFixtures, png } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { publicEvidence, evidencePolicy } from "../../../src/qna/evidence";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

// Actual local Storage characterization, NOT a moderation-hide acceptance test.
// No migration/policy/function is replaced. Only an owned synthetic evidence
// row has its existing public-read predicate withdrawn, then restored in finally.
// Signed URLs, keys, IDs, SQL connection strings and raw errors are never logged.
async function run() {
  assert.equal(process.version, "v24.11.1", "Pinned runtime required");
  const f = await qnaFixtures();
  const { sql, users: [author], anon, admin, target } = f;
  let objectName: string | null = null;
  let withheld = false;
  let bypass = false;
  try {
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    assert.equal(files.length, 34, "Characterize protected pre-feature baseline only");
    const ledger = await sql`select version from supabase_migrations.schema_migrations order by version`;
    assert.deepEqual(ledger.map(v => v.version), files.map(n => n.split("_")[0]));
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${author.account_id}`;
    const questionId = await createQuestion(author.client, {
      title: `Storage visibility probe ${f.tag}`, body: "Synthetic signed URL revocation characterization", category: "other",
    });
    const answerId = await createAnswer(author.client, {
      question_id: questionId, body: "Synthetic official evidence", answer_type: "official", source_description: "Synthetic 2x2 pixels",
    }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const descriptor = await anon.rpc("public_qna_evidence", { p_answer_id: answerId });
    assert.equal(descriptor.error, null);
    objectName = descriptor.data.object_name as string;
    assert.match(objectName, /^[0-9a-f-]{36}$/);
    assert.deepEqual((await publicEvidence(anon, answerId)).bytes, png);
    assert.equal((await anon.rpc("qna_evidence_is_public", { p_name: objectName })).data, true);

    const signed: { label: string; url: string }[] = [];
    for (const [label, client] of [["anon", anon], ["authenticated", author.client]] as const) {
      const result = await client.storage.from(evidencePolicy.bucket).createSignedUrl(objectName, 3600);
      assert.equal(result.error, null);
      assert.ok(result.data?.signedUrl);
      signed.push({ label, url: result.data.signedUrl });
    }
    const bulk = await anon.storage.from(evidencePolicy.bucket).createSignedUrls([objectName], 3600);
    assert.equal(bulk.error, null);
    assert.ok(bulk.data?.[0]?.signedUrl);
    signed.push({ label: "anon-bulk", url: bulk.data[0].signedUrl });
    for (const entry of signed) {
      const response = await fetch(entry.url, { cache: "no-store", headers: { "Cache-Control": "no-cache" } });
      assert.equal(response.status, 200);
      assert.deepEqual(new Uint8Array(await response.arrayBuffer()), png);
    }
    console.log("PASS actual local Storage: visible Q&A evidence allows anon/authenticated/bulk signing; all original bytes match");

    const changed = await sql`update qna_private.evidence_uploads set state='abandoned'
      where upload_id=${objectName}::uuid and author_account_id=${author.account_id} and state='attached'
      returning upload_id`;
    assert.equal(changed.length, 1, "Withdraw only this owned fixture's public-read predicate");
    withheld = true;
    assert.equal((await anon.rpc("qna_evidence_is_public", { p_name: objectName })).data, false);
    const allowedRows = await sql.begin(async tx => {
      await tx.unsafe("set local role anon");
      await tx`select set_config('request.jwt.claims','{"role":"anon"}',true)`;
      return tx`select name from storage.objects where bucket_id=${evidencePolicy.bucket} and name=${objectName}`;
    });
    assert.equal(allowedRows.length, 0);
    for (const client of [anon, author.client]) {
      assert.ok((await client.storage.from(evidencePolicy.bucket).download(objectName)).error);
      assert.ok((await client.storage.from(evidencePolicy.bucket).createSignedUrl(objectName, 3600)).error);
    }
    assert.ok((await anon.storage.from(evidencePolicy.bucket).createSignedUrls([objectName], 3600)).data?.[0]?.error);
    console.log("PASS actual local Storage: public-read predicate false; RLS returns zero objects; new downloads/signing denied");

    for (const entry of signed) {
      const response = await fetch(entry.url, { cache: "no-store", headers: { "Cache-Control": "no-cache" } });
      const bytes = new Uint8Array(await response.arrayBuffer());
      const exposesOriginal = response.status === 200 && Buffer.from(bytes).equals(Buffer.from(png));
      bypass ||= exposesOriginal;
      console.log(`${exposesOriginal ? "FAIL" : "PASS"} prior ${entry.label} signed URL after read withdrawal: status=${response.status}, original_bytes=${exposesOriginal}`);
    }
    // URLs exist only in memory. No logs/artifacts contain tokens.
    signed.length = 0;
  } finally {
    try {
      if (withheld && objectName) {
        const restored = await sql`update qna_private.evidence_uploads set state='attached'
          where upload_id=${objectName}::uuid and author_account_id=${author.account_id} and state='abandoned'
          returning upload_id`;
        assert.equal(restored.length, 1);
        assert.equal((await anon.rpc("qna_evidence_is_public", { p_name: objectName })).data, true);
        console.log("PASS owned synthetic evidence state restored before cleanup");
      }
    } finally {
      await f.cleanup();
    }
    const verification = postgres(target.database, { max: 1, connect_timeout: 5 });
    try {
      assert.equal((await verification`select account_id from auth_private.accounts where account_id=any(${f.users.map(u => u.account_id)}::uuid[])`).length, 0);
      if (objectName) assert.equal((await verification`select name from storage.objects where bucket_id=${evidencePolicy.bucket} and name=${objectName}`).length, 0);
      console.log("PASS probe fixture accounts and Storage object removed; existing stack/data/backups preserved");
    } finally { await verification.end(); }
  }
  if (bypass) {
    console.log("BLOCKED AC-5: previously signed bytes survive public-read withdrawal; explicit architecture/permission/Storage approval required");
    process.exitCode = 2;
  } else {
    console.log("PASS characterization only; actual moderation-hide/revision/cache/concurrency acceptance still NOT_RUN");
  }
}

run().catch(() => {
  console.error("FAIL actual local Storage probe; raw diagnostics suppressed to protect keys/tokens");
  process.exitCode = 1;
});
