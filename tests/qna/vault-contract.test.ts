import assert from "node:assert/strict";
import test from "node:test";
import { vaultObject, vaultDelivery } from "../../src/platform/qna/evidence-vault-contract";

const id = "11111111-1111-4111-8111-111111111111";
const object = { evidence_id: id, object_name: "objects/22222222-2222-4222-8222-222222222222", mime_type: "image/png", byte_size: 67 };
test("Vault descriptors reject arbitrary paths, buckets, active MIME and unbounded/malformed bytes", () => {
  assert.equal(vaultObject(object).objectName, object.object_name);
  for (const object_name of [id, "../" + id, "objects/../" + id, "https://example.invalid/image", "other/" + id, "objects/" + id + "/extra", "objects/%2e%2e"]) {
    assert.throws(() => vaultObject({ ...object, object_name }));
  }
  for (const byte_size of [0, -1, 5242881, 1.5, "67", null]) assert.throws(() => vaultObject({ ...object, byte_size }));
  for (const mime_type of ["text/html", "image/svg+xml", "image/png; charset=utf-8"]) assert.throws(() => vaultObject({ ...object, mime_type }));
  const delivery = { ...object, permit_id: id, answer_id: id, question_id: id, revision_id: id, sha256: "a".repeat(64) };
  assert.equal(vaultDelivery(delivery).sha256, delivery.sha256);
  for (const field of ["permit_id", "answer_id", "question_id", "revision_id", "evidence_id"]) assert.throws(() => vaultDelivery({ ...delivery, [field]: "forged" }));
  assert.throws(() => vaultDelivery({ ...delivery, sha256: "a".repeat(63) }));
});
