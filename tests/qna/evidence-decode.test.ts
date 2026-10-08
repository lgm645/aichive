import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { providerFixture } from "../auth/provider-fixture";
import { createAnswer } from "../../src/qna/write";
import { QnaError } from "../../src/qna/public";
import { evidencePolicy, type EvidenceImage, type EvidenceStorage } from "../../src/qna/evidence";
import type { CommunityClient } from "../../src/auth/community";
import { png, jpeg, invalidImages } from "./image-fixtures";

function publication() {
  const f = providerFixture(), effects: string[] = [], stored: EvidenceImage[] = [];
  const slot = "22222222-2222-4222-8222-222222222222", id = "33333333-3333-4333-8333-333333333333";
  const client = { ...f.client, rpc: async (name: string, args?: Record<string, unknown>) => {
    if (name === "my_qna_access") return { data: "eligible", error: null };
    if (name === "qna_limits") return { data: { title_max: 160, body_max: 12000 }, error: null };
    if (name === "begin_qna_evidence") { effects.push(name); return { data: slot, error: null }; }
    if (name === "create_qna_answer") { assert.equal(args?.p_evidence_upload_id, slot); effects.push(name); return { data: id, error: null }; }
    return f.client.rpc(name);
  } } as unknown as CommunityClient;
  const storage: EvidenceStorage = { put: async (_, image) => { effects.push("upload"); stored.push(image); }, removeUnpublished: async () => { effects.push("remove"); } };
  const input = { question_id: "11111111-1111-4111-8111-111111111111", body: "공식자료 답변", answer_type: "official", source_description: "합성 학사공지" };
  return { submit: (image: EvidenceImage) => createAnswer(client, input, image, storage), effects, stored, id };
}

for (const image of invalidImages) test(`Official evidence rejects ${image.name} before any slot/upload/publication`, async () => {
  const p = publication();
  await assert.rejects(p.submit(image), error => error instanceof QnaError && ["invalid_input", "invalid_evidence"].includes(error.code));
  assert.deepEqual(p.effects, []); assert.deepEqual(p.stored, []);
});

for (const image of [{ bytes: png, mimeType: "image/png" }, { bytes: jpeg, mimeType: "image/jpeg" }] as const)
  test(`Official ${image.mimeType} fully decodes and stores exact original bytes`, async () => {
    const p = publication(); assert.equal(await p.submit(image), p.id);
    assert.deepEqual(p.effects, ["begin_qna_evidence", "upload", "create_qna_answer"]);
    assert.deepEqual(p.stored[0].bytes, image.bytes); assert.equal(p.stored[0].mimeType, image.mimeType);
  });

test("Otherwise-decodable PNG exceeding existing five-MiB limit still denies before upload", async () => {
  const bytes = new Uint8Array(evidencePolicy.maxBytes + 1); bytes.set(png);
  assert.equal((await sharp(bytes).raw().toBuffer({ resolveWithObject: true })).info.width, 2);
  const p = publication(); await assert.rejects(p.submit({ bytes, mimeType: "image/png" }), QnaError); assert.deepEqual(p.effects, []);
});

for (const [name, width, height] of [["excessive dimension", 8193, 1], ["excessive decoded pixel count", 5000, 4000]] as const)
  test(`Small compressed PNG with ${name} denies before slot/upload`, async () => {
    const bytes = await sharp({ create: { width, height, channels: 3, background: "white" } }).png().toBuffer();
    assert.ok(bytes.length < evidencePolicy.maxBytes);
    const metadata = await sharp(bytes).metadata(); assert.equal(metadata.width, width); assert.equal(metadata.height, height);
    const p = publication(); await assert.rejects(p.submit({ bytes, mimeType: "image/png" }), QnaError); assert.deepEqual(p.effects, []);
  });
