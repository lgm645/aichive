import { moderationRPC } from "./moderation-preconditions";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import type { SupabaseClient } from "@supabase/supabase-js";
import { qnaFixtures, png, jpeg } from "./fixture";
import { proxyEvidence } from "./evidence-fixture";
import { pinnedCli, canonicalLocalMigrationVersions } from "../../auth/integration/local-stack";
import { createAnswer, createQuestion } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { answerDetail } from "../../../src/qna/read";
import type { EvidenceStorage } from "../../../src/platform/qna/evidence-policy";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";
import { convertQnaEvidenceVault } from "../../../src/platform/qna/evidence-vault-conversion";
import { EvidenceDeliveryError, openQnaEvidenceDelivery } from "../../../src/platform/qna/evidence-vault";

const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
interface OldURL { url: string; etag: string | null; hash: string; }
let stage = "guard";
async function run() {
  assert.equal(process.version, "v24.11.1");
  const upgrade = process.argv.includes("--upgrade"), f = await qnaFixtures();
  const { sql, admin, anon, users: [author, voter, reporter, moderator] } = f;
  const oldURLs: OldURL[] = [];
  const denied = async (client: SupabaseClient, bucket: string, path: string) => {
    assert.ok((await client.storage.from(bucket).download(path)).error);
    assert.ok((await client.storage.from(bucket).createSignedUrl(path, 3600)).error);
    const bulk = await client.storage.from(bucket).createSignedUrls([path], 3600);
    assert.ok(bulk.error || !bulk.data?.[0]?.signedUrl);
    const listed = await client.storage.from(bucket).list(path.includes("/") ? "objects" : "");
    assert.ok(listed.error || listed.data?.length === 0);
  };
  const freshOldURLsDenied = async () => {
    let requests = 0;
    const observations = new Set<string>();
    for (let retry = 0; retry < 3; retry++) for (const entry of oldURLs) {
      for (const mode of ["default", "no-cache", "conditional"] as const) {
        const headers: Record<string, string> = mode === "no-cache" ? { "Cache-Control": "no-cache" }
          : mode === "conditional" && entry.etag ? { "If-None-Match": entry.etag } : {};
        const response = await fetch(entry.url, { headers, redirect: "error", ...(mode === "no-cache" ? { cache: "no-store" as const } : {}) });
        const bytes = new Uint8Array(await response.arrayBuffer());
        assert.ok([400, 401, 403, 404, 410].includes(response.status));
        assert.notEqual(response.status, 304); assert.notEqual(digest(bytes), entry.hash); requests++;
        observations.add(JSON.stringify({ status: response.status, cacheControl: response.headers.get("cache-control"),
          expires: response.headers.get("expires"), age: response.headers.get("age") }));
      }
    }
    return { requests, observations: [...observations].map(value => JSON.parse(value)) };
  };
  try {
    const files = (await readdir("supabase/migrations")).filter(n => n.endsWith(".sql")).sort();
    const historical = files.slice(0, 34), hashes = JSON.parse(await readFile("tests/auth/migration-hashes.json", "utf8"));
    assert.equal(historical.at(-1), "202610100034_qna_currentness_reads.sql");
    for (const name of historical) assert.equal(digest(new TextEncoder().encode((await readFile(`supabase/migrations/${name}`, "utf8")).replace(/\r\n/g, "\n"))), hashes[name]);
    const ledger = (await sql`select version from supabase_migrations.schema_migrations order by version`).map(r => r.version);
    assert.deepEqual(ledger, upgrade ? historical.map(n => n.split("_")[0]) : canonicalLocalMigrationVersions());
    if (!upgrade) assert.equal((await sql`select count(*)::int n from qna_private.evidence_conversion_journal where state<>'closed'`)[0].n, 0,
      "Never operate on an unrelated incomplete conversion during a fixture run");
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[author.account_id, voter.account_id]}::uuid[])`;
    const question = await createQuestion(author.client, { title: `Vault conversion ${f.tag}`, body: "Synthetic original question", category: "other" });
    let answer: string;
    stage = "legacy preparation";
    if (upgrade) {
      // Pre-035 only: ordinary historical create/edit RPCs attach real private
      // Storage objects. This fixture adapter is never used by production.
      const legacy: EvidenceStorage = {
        put: async (id, image) => { assert.equal((await admin.storage.from("qna-evidence").upload(id, image.bytes, { contentType: image.mimeType, upsert: false })).error, null); },
        removeUnpublished: async id => { assert.equal((await admin.storage.from("qna-evidence").remove([id])).error, null); },
      };
      answer = await createAnswer(author.client, { question_id: question, body: "Original PNG", answer_type: "official", source_description: "Original synthetic source" }, { bytes: png, mimeType: "image/png" }, legacy);
      const initial = await answerDetail(author.client, answer);
      await editAnswer(author.client, { question_id: question, answer_id: answer, expected_revision_id: initial.revision_id,
        body: "Replacement JPEG", answer_type: "official", source_description: "Replacement synthetic source" }, { bytes: jpeg, mimeType: "image/jpeg" }, legacy);
    } else {
      // An upgraded rerun creates only this fixture's legacy source, before its
      // permanent reservation. It does not bypass any global Storage policy.
      const slots: string[] = [];
      for (const image of [{ bytes: png, mimeType: "image/png" }, { bytes: jpeg, mimeType: "image/jpeg" }]) {
        const slot = await author.client.rpc("begin_qna_evidence", { p_question_id: question, p_mime_type: image.mimeType, p_byte_size: image.bytes.length });
        assert.equal(slot.error, null); assert.equal(typeof slot.data, "string"); slots.push(slot.data);
        assert.equal((await admin.storage.from("qna-evidence").upload(slot.data, image.bytes, { contentType: image.mimeType, upsert: false })).error, null);
      }
      answer = (await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,source_description,evidence_upload_id)
        values(${question},${author.account_id},${author.nickname},26,'Original PNG','official','Original synthetic source',${slots[0]}) returning answer_id`)[0].answer_id;
      await sql`update qna_private.answers set body='Replacement JPEG',source_description='Replacement synthetic source',evidence_upload_id=${slots[1]} where answer_id=${answer}`;
      await sql`update qna_private.evidence_uploads set state='attached' where upload_id=any(${slots}::uuid[])`;
    }
    const revisions = await sql`select revision_id,revision_number,evidence_upload_id from qna_private.answer_revisions where answer_id=${answer} order by revision_number`;
    assert.equal(revisions.length, 2);
    const uploads = await sql`select upload_id,mime_type,byte_size from qna_private.evidence_uploads where author_account_id=${author.account_id} and state='attached' order by created_at`;
    assert.equal(uploads.length, 2);
    assert.equal((await author.client.rpc("set_qna_acceptance", { p_question_id: question, p_answer_id: answer, p_expected_event_id: null })).error, null);
    assert.equal((await voter.client.rpc("set_qna_helpfulness", { p_answer_id: answer, p_expected_revision_id: revisions[1].revision_id, p_value: "helpful", p_expected_event_id: null })).error, null);
    assert.equal((await voter.client.rpc("set_qna_currentness", { p_answer_id: answer, p_expected_revision_id: revisions[1].revision_id, p_value: "valid", p_expected_token: null })).error, null);
    const snapshot = async () => (await sql`select jsonb_build_object(
      'question',(select to_jsonb(q) from qna_private.questions q where question_id=${question}),
      'answer',(select to_jsonb(a) from qna_private.answers a where answer_id=${answer}),
      'question_revisions',(select jsonb_agg(to_jsonb(r) order by revision_number) from qna_private.question_revisions r where question_id=${question}),
      'answer_revisions',(select jsonb_agg(to_jsonb(r) order by revision_number) from qna_private.answer_revisions r where answer_id=${answer}),
      'uploads',(select jsonb_agg(to_jsonb(e) order by upload_id) from qna_private.evidence_uploads e where upload_id=any(${uploads.map(e => e.upload_id)}::uuid[])),
      'acceptance',(select jsonb_agg(to_jsonb(e) order by occurred_at) from qna_private.acceptance_events e where question_id=${question}),
      'helpfulness',(select jsonb_agg(to_jsonb(e) order by occurred_at) from qna_private.helpfulness_events e where answer_id=${answer}),
      'currentness',(select jsonb_agg(to_jsonb(e) order by occurred_at) from qna_private.currentness_events e where answer_id=${answer})) value`)[0].value;
    const original = await snapshot();
    stage = "old URL preparation";
    const warmHeaders = new Set<string>();
    for (const upload of uploads) {
      const hash = digest(upload.mime_type === "image/png" ? png : jpeg);
      const issuers = upgrade ? [anon, author.client] : [admin];
      const urls: string[] = [];
      for (const client of issuers) {
        const single = await client.storage.from("qna-evidence").createSignedUrl(upload.upload_id, 3600);
        const bulk = await client.storage.from("qna-evidence").createSignedUrls([upload.upload_id], 3600);
        assert.equal(single.error, null); assert.ok(single.data?.signedUrl);
        assert.equal(bulk.error, null); assert.ok(bulk.data?.[0]?.signedUrl);
        urls.push(single.data.signedUrl, bulk.data[0].signedUrl);
      }
      const versions = await sql`select to_jsonb(o)->>'version' version from storage.objects o where bucket_id='qna-evidence' and name=${upload.upload_id}`;
      assert.equal(versions.length, 1);
      if (versions[0].version) {
        const explicit = await admin.storage.from("qna-evidence").createSignedUrl(upload.upload_id, 3600, { versionId: versions[0].version });
        assert.equal(explicit.error, null); assert.ok(explicit.data?.signedUrl); urls.push(explicit.data.signedUrl);
      }
      for (const url of urls) {
        const response = await fetch(url); assert.equal(response.status, 200);
        assert.equal(digest(new Uint8Array(await response.arrayBuffer())), hash);
        oldURLs.push({ url, hash, etag: response.headers.get("etag") });
        warmHeaders.add(JSON.stringify({ cacheControl: response.headers.get("cache-control"), expires: response.headers.get("expires"),
          age: response.headers.get("age") }));
      }
    }
    console.log(`PASS pre-retirement current/history PNG/JPEG URL status=200 and exact bytes; issuers=${upgrade ? "actual anon/auth single/bulk and explicit service version" : "service single/bulk/version (upgraded rerun)"}; tokens remain in memory`);
    console.log(JSON.stringify({ observedWarmSignedHeaders: [...warmHeaders].map(value => JSON.parse(value)) }));
    if (upgrade) {
      stage = "local migration cutover";
      const pushed = pinnedCli(["db", "push", "--local"]);
      assert.equal(pushed.status, 0, "Isolated local migration push must succeed; raw logs suppressed");
      assert.deepEqual((await sql`select version from supabase_migrations.schema_migrations order by version`).map(r => r.version), canonicalLocalMigrationVersions());
    } else {
      await sql.begin(async tx => {
        await tx`insert into qna_private.evidence_object_map(evidence_id,state) select upload_id,'legacy' from qna_private.evidence_uploads where upload_id=any(${uploads.map(e => e.upload_id)}::uuid[])`;
        await tx`insert into qna_private.evidence_conversion_journal(evidence_id,source_path) select evidence_id,evidence_id::text from qna_private.evidence_object_map where evidence_id=any(${uploads.map(e => e.upload_id)}::uuid[])`;
        await tx`insert into qna_private.retired_evidence_paths(bucket_id,object_name) select 'qna-evidence',source_path from qna_private.evidence_conversion_journal where evidence_id=any(${uploads.map(e => e.upload_id)}::uuid[])`;
      });
    }
    const inventory = await admin.rpc("qna_evidence_vault_inventory", { p_limit: 50 });
    assert.equal(inventory.error, null); assert.equal(inventory.data.length, 2);
    assert.deepEqual(inventory.data.map((r: { evidence_id: string }) => r.evidence_id).sort(), uploads.map(e => e.upload_id).sort());
    for (const client of [anon, author.client]) assert.ok((await client.rpc("qna_evidence_vault_inventory", { p_limit: 50 })).error);

    stage = "copy integrity fault";
    const initialObject = inventory.data.find((r: { mime_type: string }) => r.mime_type === "image/png");
    const corrupt = png.slice(); corrupt[corrupt.length - 1] ^= 255;
    assert.equal((await admin.storage.from("qna-evidence-vault").upload(initialObject.object_name, corrupt, { contentType: "image/png", upsert: false })).error, null);
    const first = await convertQnaEvidenceVault(f.env, 50);
    assert.deepEqual(first, { converted: 1, blocked: 1, failures: ["integrity_failed"] });
    const preserved = await admin.storage.from("qna-evidence").download(initialObject.evidence_id);
    assert.equal(preserved.error, null); assert.ok(preserved.data); assert.equal(digest(new Uint8Array(await preserved.data.arrayBuffer())), digest(png));
    assert.equal((await sql`select state,last_error_code from qna_private.evidence_conversion_journal where evidence_id=${initialObject.evidence_id}`)[0].state, "blocked");
    assert.equal((await admin.storage.from("qna-evidence-vault").remove([initialObject.object_name])).error, null);
    // Inject a transport failure solely before this generated old object's
    // DELETE reaches Storage. The verified copy/journal survive independently
    // of Storage retirement; a retry must verify the duplicate destination.
    const originalFetch = globalThis.fetch;
    let retirementFaultObserved = false;
    globalThis.fetch = async (input, init) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (!retirementFaultObserved && url.origin === f.target.url && url.pathname === "/storage/v1/object/qna-evidence"
        && init?.method === "DELETE" && typeof init.body === "string" && init.body.includes(initialObject.evidence_id)) {
        retirementFaultObserved = true; throw new TypeError("Synthetic owned retirement transport failure");
      }
      return originalFetch(input, init);
    };
    try {
      assert.deepEqual(await convertQnaEvidenceVault(f.env, 50), { converted: 0, blocked: 1, failures: ["retire_failed"] });
      assert.equal(retirementFaultObserved, true);
    } finally { globalThis.fetch = originalFetch; }
    const partial = await admin.storage.from("qna-evidence").download(initialObject.evidence_id);
    assert.equal(partial.error, null); assert.ok(partial.data); assert.equal(digest(new Uint8Array(await partial.data.arrayBuffer())), digest(png));
    const partialJournal = (await sql`select state,source_sha256,copied_at,verified_at,mapped_at,retired_at,closed_at,last_error_code from qna_private.evidence_conversion_journal where evidence_id=${initialObject.evidence_id}`)[0];
    assert.equal(partialJournal.state, "blocked"); assert.equal(partialJournal.last_error_code, "retire_failed");
    assert.equal(partialJournal.source_sha256, digest(png)); assert.ok(partialJournal.copied_at && partialJournal.verified_at && partialJournal.mapped_at);
    assert.equal(partialJournal.retired_at, null); assert.equal(partialJournal.closed_at, null);
    assert.deepEqual(await convertQnaEvidenceVault(f.env, 50), { converted: 1, blocked: 0, failures: [] });
    assert.deepEqual(await convertQnaEvidenceVault(f.env, 50), { converted: 0, blocked: 0, failures: [] });
    const maps = await sql`select m.evidence_id,m.vault_path,m.state,m.sha256,j.state journal_state,j.closed_at from qna_private.evidence_object_map m join qna_private.evidence_conversion_journal j using(evidence_id) where m.evidence_id=any(${uploads.map(e => e.upload_id)}::uuid[])`;
    assert.equal(maps.length, 2);
    for (const map of maps) {
      assert.equal(map.state, "ready"); assert.equal(map.journal_state, "closed"); assert.ok(map.closed_at);
      assert.notEqual(map.vault_path, map.evidence_id); assert.equal(map.sha256, digest(map.evidence_id === initialObject.evidence_id ? png : jpeg));
      assert.equal((await sql`select count(*)::int n from storage.objects where bucket_id='qna-evidence' and name=${map.evidence_id}`)[0].n, 0);
    }
    assert.deepEqual(await snapshot(), original);
    console.log("PASS real copy digest mismatch preserves source; injected owned retirement transport failure preserves verified copy/source/journal; duplicate retry closes current/history idempotently with exact IDs/content/history/acceptance/evaluations");

    stage = "fresh old URL denial";
    const freshRequests = await freshOldURLsDenied();
    for (const map of maps) for (const client of [anon, author.client]) {
      await denied(client, "qna-evidence", map.evidence_id); await denied(client, "qna-evidence-vault", map.vault_path);
    }
    console.log(`PASS immediate fresh old URL requests=${freshRequests.requests}; default/no-cache/conditional retries deny status and original bytes without expiry wait; direct anon/auth legacy/vault download/list/single/bulk signing deny`);
    console.log(JSON.stringify({ observedRetiredSignedHeaders: freshRequests.observations }));
    console.log("NOT_RUN hosted CDN (this guarded stack has no CDN); previously delivered browser-cache bytes retain the explicitly approved PG-4 B residual");

    stage = "permanent old path reuse";
    for (const map of maps) {
      const image = map.evidence_id === initialObject.evidence_id ? { bytes: png, mime: "image/png" } : { bytes: jpeg, mime: "image/jpeg" };
      for (const upsert of [false, true]) assert.ok((await admin.storage.from("qna-evidence").upload(map.evidence_id, image.bytes, { contentType: image.mime, upsert })).error);
      assert.ok((await admin.storage.from("qna-evidence-vault").copy(map.vault_path, map.evidence_id, { destinationBucket: "qna-evidence" })).error);
      assert.ok((await admin.storage.from("qna-evidence-vault").move(map.vault_path, map.evidence_id, { destinationBucket: "qna-evidence" })).error);
      const retained = await admin.storage.from("qna-evidence-vault").download(map.vault_path);
      assert.equal(retained.error, null); assert.ok(retained.data); assert.equal(digest(new Uint8Array(await retained.data.arrayBuffer())), map.sha256);
    }
    await freshOldURLsDenied();
    console.log("PASS actual privileged upload/upsert/copy/move cannot reuse retired names; retained vault bytes and old URL denial survive every attempt");

    stage = "proxy and metadata";
    assert.equal(digest((await proxyEvidence(f.env, anon, answer, revisions[0].revision_id)).bytes), digest(png));
    assert.equal(digest((await proxyEvidence(f.env, author.client, answer)).bytes), digest(jpeg));
    const singleResponse = await openQnaEvidenceDelivery(f.env, anon, answer);
    try {
      assert.equal(digest((await singleResponse.read()).bytes), digest(jpeg));
      await assert.rejects(singleResponse.read());
    } finally { await singleResponse.finishAfterResponse(); }
    await assert.rejects(singleResponse.read());
    const metadata = await anon.rpc("public_qna_evidence", { p_answer_id: answer });
    assert.equal(metadata.error, null); assert.deepEqual(metadata.data, { mime_type: "image/jpeg", byte_size: jpeg.length });
    await assert.rejects(openQnaEvidenceDelivery(f.env, anon, randomUUID()), e => e instanceof EvidenceDeliveryError && e.code === "not_found");
    await assert.rejects(openQnaEvidenceDelivery(f.env, anon, answer, randomUUID()), e => e instanceof EvidenceDeliveryError && e.code === "not_found");
    await sql`insert into auth_private.account_capabilities values(${moderator.account_id},'qna_moderator')`;
    const moderate = async (value: { case_id: string; version: string }, operation: string) => {
      const response = await moderationRPC(moderator.client, "moderate_qna_report", { p_case_id: value.case_id, p_expected_version: value.version,
        p_operation: operation, p_safe_reason: "Safe synthetic reason", p_internal_reason: "Private synthetic reason" });
      assert.equal(response.error, null); return response.data;
    };
    for (const [kind, target] of [["answer", answer], ["question", question]] as const) {
      const report = await reporter.client.rpc("submit_qna_report", { p_target_kind: kind, p_context_kind: kind, p_context_id: target,
        p_reason_code: "other", p_explanation: "Synthetic conversion visibility verification" }); assert.equal(report.error, null);
      const reportCase = (await sql<{ case_id: string; version: string }[]>`select case_id,version from qna_private.report_cases where reporter_account_id=${reporter.account_id} and target_kind=${kind} and target_id=${target}`)[0];
      const reviewed = await moderate(reportCase, "review"), hidden = await moderate(reviewed, "hide"); assert.equal(hidden.completion, "complete");
      for (const revision of revisions) await assert.rejects(openQnaEvidenceDelivery(f.env, anon, answer, revision.revision_id), e => e instanceof EvidenceDeliveryError && e.code === "not_found");
      assert.equal((await anon.rpc("public_qna_evidence", { p_answer_id: answer })).data, null);
      const privileged = await openQnaEvidenceDelivery(f.env, moderator.client, answer, revisions[0].revision_id, "moderator");
      try { assert.equal(digest((await privileged.read()).bytes), digest(png)); } finally { await privileged.finishAfterResponse(); }
      await freshOldURLsDenied();
      const restored = await moderate(hidden, "restore"); assert.equal(restored.completion, "complete");
      assert.equal(digest((await proxyEvidence(f.env, anon, answer)).bytes), digest(jpeg)); assert.deepEqual(await snapshot(), original);
    }
    console.log("PASS real hide answer/parent question denies all ordinary current/history proxy admission, permits explicit moderator review, and restores identical originals/history without legacy URL revival");
    stage = "new upload";
    const newAnswer = await createAnswer(voter.client, { question_id: question, body: "New vault evidence", answer_type: "official", source_description: "Synthetic new source" }, { bytes: png, mimeType: "image/png" }, evidenceStorage(f.env));
    const newMap = (await sql`select m.* from qna_private.evidence_object_map m join qna_private.answers a on a.evidence_upload_id=m.evidence_id where a.answer_id=${newAnswer}`)[0];
    assert.equal(newMap.state, "ready"); assert.equal(newMap.sha256, digest(png));
    assert.equal((await sql`select count(*)::int n from storage.objects where bucket_id='qna-evidence' and name=${newMap.evidence_id}`)[0].n, 0);
    assert.equal(digest((await proxyEvidence(f.env, anon, newAnswer)).bytes), digest(png));
    for (const client of [anon, voter.client]) await denied(client, "qna-evidence-vault", newMap.vault_path);
    assert.equal((await sql`select count(*)::int n from qna_private.evidence_serving_permits where answer_id=any(${[answer, newAnswer]}::uuid[]) and finished_at is null`)[0].n, 0);
    console.log("PASS new evidence uses fresh fixed vault mappings and bounded verified proxy bytes; all owned provider-test permits completed");
    console.log(`PASS actual isolated vault suite (${upgrade ? "034→037 cutover" : "upgraded fixture rerun"}); HTTP response/hide overlap is independently tested by the HTTP suite`);
  } finally { oldURLs.length = 0; await f.cleanup(); }
}
run().catch((error: unknown) => {
  const e = error as Error & { code?: string };
  console.error(JSON.stringify({ result: "FAIL actual vault suite", stage, errorClass: e.name, code: e.code,
    source: e.stack?.match(/vault\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1;
});
