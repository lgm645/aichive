import type { SupabaseClient } from "@supabase/supabase-js";
import { QnaError } from "./public";
import { publicId } from "./validation";
import { qnaRPC } from "./read";
import { evidencePolicy, validEvidenceBytes, type EvidenceImage } from "../platform/qna/evidence-policy";
export { evidencePolicy, validEvidenceBytes, type EvidenceImage, type EvidenceStorage } from "../platform/qna/evidence-policy";
export async function evidenceFile(file: File): Promise<EvidenceImage> {
  if (!evidencePolicy.mimeTypes.includes(file.type as EvidenceImage["mimeType"]) || file.size < 1 || file.size > evidencePolicy.maxBytes) throw new QnaError("invalid_input");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validEvidenceBytes(bytes, file.type)) throw new QnaError("invalid_input");
  return { bytes, mimeType: file.type as EvidenceImage["mimeType"] };
}
export async function publicEvidence(client: Pick<SupabaseClient, "rpc" | "storage">, answerId: unknown, revisionId?: unknown) {
  const data = await qnaRPC(client, revisionId === undefined ? "public_qna_evidence" : "public_qna_revision_evidence",
    { p_answer_id: publicId(answerId), ...(revisionId === undefined ? {} : { p_revision_id: publicId(revisionId) }) }) as Record<string, unknown> | null;
  if (data === null) throw new QnaError("not_found");
  if (!data || !evidencePolicy.mimeTypes.includes(data.mime_type as EvidenceImage["mimeType"])
    || typeof data.byte_size !== "number" || !Number.isInteger(data.byte_size) || data.byte_size < 1 || data.byte_size > evidencePolicy.maxBytes) throw new QnaError("unavailable");
  const { data: blob, error } = await client.storage.from(evidencePolicy.bucket).download(publicId(data.object_name));
  if (error || !blob || blob.size !== data.byte_size || blob.type !== data.mime_type) throw new QnaError("unavailable");
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: data.mime_type as EvidenceImage["mimeType"] };
}
