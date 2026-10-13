import { evidencePolicy, type EvidenceImage } from "./evidence-policy";

export const vaultPolicy = { bucket: "qna-evidence-vault", legacyBucket: "qna-evidence", deliverySeconds: 10, workerConcurrency: 32 } as const;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function evidenceUUID(value: unknown): string {
  if (typeof value !== "string" || !uuidPattern.test(value.toLowerCase())) throw new Error("Invalid Q&A evidence identity");
  return value.toLowerCase();
}
export interface VaultObject { evidenceId: string; objectName: string; mimeType: EvidenceImage["mimeType"]; byteSize: number; }
export interface VaultDelivery extends VaultObject { permitId: string; questionId: string; answerId: string; revisionId: string; sha256: string; }
export function vaultObject(value: unknown): VaultObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid Q&A evidence descriptor");
  const row = value as Record<string, unknown>;
  if (typeof row.object_name !== "string" || !row.object_name.startsWith("objects/") || !uuidPattern.test(row.object_name.slice(8))
    || !evidencePolicy.mimeTypes.includes(row.mime_type as EvidenceImage["mimeType"])
    || typeof row.byte_size !== "number" || !Number.isInteger(row.byte_size) || row.byte_size < 1 || row.byte_size > evidencePolicy.maxBytes) {
    throw new Error("Invalid Q&A evidence descriptor");
  }
  return { evidenceId: evidenceUUID(row.evidence_id), objectName: row.object_name, mimeType: row.mime_type as EvidenceImage["mimeType"], byteSize: row.byte_size };
}
export function vaultDelivery(value: unknown): VaultDelivery {
  const object = vaultObject(value), row = value as Record<string, unknown>;
  if (typeof row.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(row.sha256)) throw new Error("Invalid Q&A evidence digest");
  return { ...object, permitId: evidenceUUID(row.permit_id), questionId: evidenceUUID(row.question_id), answerId: evidenceUUID(row.answer_id),
    revisionId: evidenceUUID(row.revision_id), sha256: row.sha256 };
}
