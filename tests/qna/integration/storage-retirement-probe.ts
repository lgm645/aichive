import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import postgres from "postgres";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { answerDetail } from "../../../src/qna/read";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";
import { disposableEdge } from "./browser-fixture";

// Synthetic provider characterization before the conversion implementation.
// This does not implement a journal, hide or admission/response serialization.
// All object names, credentials and signed tokens remain in memory.
const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
async function run() {
  assert.equal(process.version, "v24.11.1");
  const f = await qnaFixtures(), { sql, users: [author], admin, anon } = f;
  const bucket = `qna-vault-probe-${f.tag}`, vaultObjects: string[] = [];
  let createdBucket = false;
  let cachedBypass = false;
  let browser: Awaited<ReturnType<typeof disposableEdge>> | undefined;
  type Context = Awaited<ReturnType<Awaited<ReturnType<typeof disposableEdge>>["context"]>>;
  const browserContexts = new Map<string, Context>();
  try {
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    assert.equal(files.length, 34, "Characterize protected pre-feature baseline only");
    const hashes = JSON.parse(await readFile("tests/auth/migration-hashes.json", "utf8"));
    for (const name of files) assert.equal(createHash("sha256").update((await readFile(`supabase/migrations/${name}`, "utf8")).replace(/\r\n/g, "\n")).digest("hex"), hashes[name]);
    const ledger = await sql`select version from supabase_migrations.schema_migrations order by version`;
    assert.deepEqual(ledger.map(v => v.version), files.map(n => n.split("_")[0]));
    if (process.argv.includes("--edge")) {
      browser = await disposableEdge();
      for (const label of ["anon", "authenticated", "bulk"]) {
        const context = await browser.context(); await context.navigate(`${f.target.url}/storage/v1/status`);
        browserContexts.set(label, context);
      }
    }
    const browserFetch = async (label: string, url: string) => browserContexts.get(label)?.evaluate(`(async()=>{
      performance.clearResourceTimings();const url=${JSON.stringify(url)};const r=await fetch(url);const b=await r.arrayBuffer();
      const h=await crypto.subtle.digest('SHA-256',b);return {status:r.status,digest:[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join(''),cache:r.headers.get('cache-control'),lastModified:r.headers.get('last-modified'),expires:r.headers.get('expires'),transferSize:performance.getEntriesByName(url).at(-1)?.transferSize};})()`);
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${author.account_id}`;
    const qid = await createQuestion(author.client, { title: `Retirement probe ${f.tag}`, body: "Synthetic conversion characterization", category: "other" });
    const aid = await createAnswer(author.client, { question_id: qid, body: "Original PNG", answer_type: "official", source_description: "Synthetic original" },
      { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const original = await answerDetail(author.client, aid);
    await editAnswer(author.client, { question_id: qid, answer_id: aid, expected_revision_id: original.revision_id,
      body: "Replacement JPEG", answer_type: "official", source_description: "Synthetic replacement" },
      { bytes: jpeg, mimeType: "image/jpeg" }, evidenceStorage(f.env));
    const snapshot = await sql`select revision_id,revision_number,body,evidence_upload_id from qna_private.answer_revisions where answer_id=${aid} order by revision_number`;
    const uploads = await sql`select upload_id,mime_type,byte_size from qna_private.evidence_uploads where author_account_id=${author.account_id} and state='attached' order by created_at`;
    assert.equal(uploads.length, 2);
    assert.equal((await admin.storage.createBucket(bucket, { public: false, fileSizeLimit: 5242880, allowedMimeTypes: ["image/png", "image/jpeg"] })).error, null);
    createdBucket = true;
    for (const upload of uploads) {
      const expected = upload.mime_type === "image/png" ? png : jpeg;
      const urls: { label: string; url: string; etag: string | null }[] = [];
      for (const [label, client] of [["anon", anon], ["authenticated", author.client]] as const) {
        const signed = await client.storage.from("qna-evidence").createSignedUrl(upload.upload_id, 3600);
        assert.equal(signed.error, null); assert.ok(signed.data?.signedUrl);
        urls.push({ label, url: signed.data.signedUrl, etag: null });
      }
      const bulk = await anon.storage.from("qna-evidence").createSignedUrls([upload.upload_id], 3600);
      assert.equal(bulk.error, null); assert.ok(bulk.data?.[0]?.signedUrl);
      urls.push({ label: "bulk", url: bulk.data[0].signedUrl, etag: null });
      for (const entry of urls) {
        const response = await fetch(entry.url);
        assert.equal(response.status, 200); assert.deepEqual(new Uint8Array(await response.arrayBuffer()), expected);
        entry.etag = response.headers.get("etag");
        console.log(`PASS warm ${entry.label} signed image (${upload.mime_type}): status=200; cache_control=${response.headers.get("cache-control")}; expires=${response.headers.get("expires")}; age=${response.headers.get("age")}; cache_status=${response.headers.get("cf-cache-status")}`);
        const browserWarm = await browserFetch(entry.label, entry.url);
        if (browserWarm) {
          assert.equal(browserWarm.status, 200); assert.equal(browserWarm.digest, digest(expected));
          console.log(`PASS Edge warm ${entry.label}: status=200; cache_control=${browserWarm.cache}; expires=${browserWarm.expires}; last_modified=${browserWarm.lastModified}; transfer_size=${browserWarm.transferSize}`);
        }
      }
      const path = `evidence/${randomUUID()}`;
      const copied = await admin.storage.from("qna-evidence").copy(upload.upload_id, path, { destinationBucket: bucket });
      assert.equal(copied.error, null); vaultObjects.push(path);
      const source = await admin.storage.from("qna-evidence").download(upload.upload_id);
      const copy = await admin.storage.from(bucket).download(path);
      assert.equal(source.error, null); assert.equal(copy.error, null); assert.ok(source.data && copy.data);
      const sourceBytes = new Uint8Array(await source.data.arrayBuffer()), copiedBytes = new Uint8Array(await copy.data.arrayBuffer());
      assert.equal(digest(sourceBytes), digest(copiedBytes)); assert.equal(digest(copiedBytes), digest(expected));
      assert.equal(copy.data.type, upload.mime_type); assert.equal(copy.data.size, upload.byte_size);
      for (const client of [anon, author.client]) {
        assert.ok((await client.storage.from(bucket).download(path)).error);
        assert.ok((await client.storage.from(bucket).createSignedUrl(path, 3600)).error);
        const listed = await client.storage.from(bucket).list("evidence"); assert.ok(listed.error || listed.data?.length === 0);
      }
      assert.equal((await admin.storage.from("qna-evidence").remove([upload.upload_id])).error, null);
      if (browser) for (let reuse = 0; reuse < 3; reuse++) for (const entry of urls) {
        const result = await browserFetch(entry.label, entry.url);
        assert.ok(result);
        const exposesOriginal = result.status === 200 && result.digest === digest(expected);
        cachedBypass ||= exposesOriginal;
        console.log(`${exposesOriginal ? "FAIL" : "PASS"} Edge cached URL reuse ${entry.label} (${upload.mime_type}, ${reuse}): status=${result.status}; original_bytes=${exposesOriginal}; transfer_size=${result.transferSize}; expires=${result.expires}`);
        if (!exposesOriginal) { assert.notEqual(result.status, 304); assert.notEqual(result.digest, digest(expected)); }
      }
      for (let attempt = 0; attempt < 3; attempt++) for (const entry of urls) {
        for (const mode of ["default", "no-cache", "conditional"] as const) {
          const headers: Record<string, string> = mode === "no-cache" ? { "Cache-Control": "no-cache" }
            : mode === "conditional" && entry.etag ? { "If-None-Match": entry.etag } : {};
          const response = await fetch(entry.url, { headers, ...(mode === "no-cache" ? { cache: "no-store" as const } : {}) });
          const bytes = new Uint8Array(await response.arrayBuffer());
          assert.notEqual(response.status, 200); assert.notEqual(response.status, 304);
          assert.notEqual(digest(bytes), digest(expected));
          console.log(`PASS retired ${entry.label} URL (${upload.mime_type}, ${mode}, reuse=${attempt}): status=${response.status}; original_bytes=false; cache_control=${response.headers.get("cache-control")}; age=${response.headers.get("age")}`);
        }
      }
      // The retained original remains readable only by the bounded server key.
      const retained = await admin.storage.from(bucket).download(path);
      assert.ok(retained.data && !retained.error); assert.equal(digest(new Uint8Array(await retained.data.arrayBuffer())), digest(expected));
      urls.length = 0;
    }
    assert.deepEqual(await sql`select revision_id,revision_number,body,evidence_upload_id from qna_private.answer_revisions where answer_id=${aid} order by revision_number`, snapshot);
    console.log("PASS current and historical originals copied with exact SHA-256/size/MIME; fresh-origin anon/auth/bulk old URL reuse denied immediately without expiry wait");
    if (cachedBypass) {
      console.log("BLOCKED AC-5: default Edge fetch of previously warmed signed URLs returns original cached bytes after physical retirement; no expiry wait or cache clearing accepted");
      process.exitCode = 2;
    }
    console.log("NOT_RUN conversion journal, old path reuse guard, actual hide/restore, proxy response races and hosted CDN; characterization is not AC-5 PASS");
    if (!browser) console.log("NOT_RUN warmed browser-cache gate; invoke with --edge for the mandatory cache test");
  } finally {
    try {
      try { if (browser) await browser.close(); } finally {
        if (vaultObjects.length) assert.equal((await admin.storage.from(bucket).remove(vaultObjects)).error, null);
        if (createdBucket) assert.equal((await admin.storage.deleteBucket(bucket)).error, null);
      }
    } finally { await f.cleanup(); }
    const check = postgres(f.target.database, { max: 1, connect_timeout: 5 });
    try {
      assert.equal((await check`select account_id from auth_private.accounts where account_id=any(${f.users.map(u => u.account_id)}::uuid[])`).length, 0);
      assert.equal((await check`select id from storage.buckets where id=${bucket}`).length, 0);
      assert.equal((await check`select name from storage.objects where bucket_id=${bucket}`).length, 0);
      console.log("PASS synthetic account/object/vault cleanup verified; protected ledger/hashes unchanged");
    } finally { await check.end(); }
  }
}
run().catch(() => { console.error("FAIL isolated Storage retirement characterization; sensitive diagnostics suppressed"); process.exitCode = 1; });
