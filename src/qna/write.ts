import { communityAccess, type CommunityClient } from "../auth/community";
import { QnaError } from "./public";
import { qnaRPC, type QnaClient } from "./read";
import { categoryValue, normalizedText, publicId } from "./validation";
import { validEvidenceBytes, type EvidenceImage, type EvidenceStorage } from "./evidence";
import { validDecodedEvidence } from "../platform/qna/evidence-decoder";
import { attachedTimetableIds } from "./timetables";

export interface QnaLimits { title_max: number; body_max: number; }
export async function qnaLimits(client: QnaClient): Promise<QnaLimits> {
  const data = await qnaRPC(client, "qna_limits") as Record<string, unknown> | null;
  if (!data || typeof data.title_max !== "number" || !Number.isInteger(data.title_max) || data.title_max < 1 || data.title_max > 160
    || typeof data.body_max !== "number" || !Number.isInteger(data.body_max) || data.body_max < 1 || data.body_max > 20000) throw new QnaError("unavailable");
  return { title_max: data.title_max, body_max: data.body_max };
}
export async function requireWriter(client: CommunityClient): Promise<void> {
  const state = await communityAccess(client);
  if (state === "guest") throw new QnaError("unauthenticated");
  if (state === "unverified" || state === "revoked") throw new QnaError("verification_required");
  if (state !== "eligible") throw new QnaError(state);
}
export function payload(input: unknown, fields: string[]): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new QnaError("invalid_input");
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some(key => !fields.includes(key))) throw new QnaError("invalid_input");
  return value;
}
export async function createQuestion(client: CommunityClient, input: unknown): Promise<string> {
  await requireWriter(client);
  const value = payload(input, ["title", "body", "category", "timetable_ids"]), limits = await qnaLimits(client);
  const ids = attachedTimetableIds(value.timetable_ids);
  const args = { p_title: normalizedText(value.title, limits.title_max, true), p_body: normalizedText(value.body, limits.body_max), p_category: categoryValue(value.category) };
  try { return publicId(await qnaRPC(client, ids.length ? "create_qna_question_with_timetables" : "create_qna_question", ids.length ? { ...args, p_attachment_ids: ids } : args)); }
  catch (error) { if (ids.length && error instanceof QnaError && error.code === "not_found") throw new QnaError("timetable_unavailable"); throw error; }
}

export async function createAnswer(client: CommunityClient, input: unknown, image?: EvidenceImage, storage?: EvidenceStorage): Promise<string> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "body", "answer_type", "source_description", "experience_period"]), limits = await qnaLimits(client);
  const p_question_id = publicId(value.question_id), p_body = normalizedText(value.body, limits.body_max);
  if (typeof value.answer_type !== "string" || !["official", "experience", "opinion"].includes(value.answer_type)) throw new QnaError("invalid_input");
  const optional = (v: unknown, max: number) => v === undefined || v === null || v === "" ? null : normalizedText(v, max, true);
  const p_source_description = optional(value.source_description, 300), p_experience_period = optional(value.experience_period, 80);
  const p_answer_type = value.answer_type;
  if ((p_answer_type === "official" && (!p_source_description || p_experience_period || !image || !validEvidenceBytes(image.bytes, image.mimeType)))
    || (p_answer_type === "experience" && (!p_experience_period || p_source_description || image))
    || (p_answer_type === "opinion" && (p_source_description || p_experience_period || image))) throw new QnaError("invalid_input");
  // Current identity is checked first; invalid evidence never creates even an
  // upload slot. This also protects direct service callers beyond File parsing.
  if (image && !await validDecodedEvidence(image)) throw new QnaError("invalid_evidence");
  let slot: string | null = null;
  try {
    if (image) {
      if (!storage) throw new QnaError("unavailable");
      slot = publicId(await qnaRPC(client, "begin_qna_evidence", { p_question_id, p_mime_type: image.mimeType, p_byte_size: image.bytes.byteLength }));
      await storage.put(slot, image);
    }
    return publicId(await qnaRPC(client, "create_qna_answer", { p_question_id, p_body, p_answer_type, p_source_description, p_experience_period, p_evidence_upload_id: slot }));
  } catch (error) {
    // Locking abandonment races safely with attachment; attached objects survive.
    if (slot && storage) {
      const abandoned = await qnaRPC(client, "abandon_qna_evidence", { p_upload_id: slot }).catch(() => false);
      if (abandoned === true) await storage.removeUnpublished(slot).catch(() => undefined);
    }
    throw error;
  }
}
