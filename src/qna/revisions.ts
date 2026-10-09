import type { CommunityClient } from "../auth/community";
import { QnaError } from "./public";
import { answerDetail, questionDetail, qnaRPC } from "./read";
import { payload, qnaLimits, requireWriter } from "./write";
import { categoryValue, normalizedText, publicId } from "./validation";
import { validEvidenceBytes, type EvidenceImage, type EvidenceStorage } from "./evidence";
import { validDecodedEvidence } from "../platform/qna/evidence-decoder";

export async function editQuestion(client: CommunityClient, input: unknown): Promise<string> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "expected_revision_id", "title", "body", "category", "preserve_topic"]), limits = await qnaLimits(client);
  const p_question_id = publicId(value.question_id), p_expected_revision_id = publicId(value.expected_revision_id);
  if (value.preserve_topic !== undefined && typeof value.preserve_topic !== "boolean") throw new QnaError("invalid_input");
  const p_preserve_topic = value.preserve_topic === true;
  const p_title = normalizedText(value.title, limits.title_max, true), p_body = normalizedText(value.body, limits.body_max), p_category = categoryValue(value.category);
  const { question } = await questionDetail(client, p_question_id);
  if (!question.is_mine) throw new QnaError("forbidden");
  if (question.revision_id !== p_expected_revision_id) throw new QnaError("conflict");
  if (question.has_replies && !p_preserve_topic) throw new QnaError("topic_confirmation_required");
  // RPC repeats ownership/version/attestation checks after taking the row lock.
  return publicId(await qnaRPC(client, "edit_qna_question", { p_question_id, p_expected_revision_id, p_title, p_body, p_category, p_preserve_topic }));
}

export async function deleteQuestion(client: CommunityClient, input: unknown): Promise<void> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "expected_revision_id"]);
  await qnaRPC(client, "delete_qna_question", { p_question_id: publicId(value.question_id), p_expected_revision_id: publicId(value.expected_revision_id) });
}

export async function editAnswer(client: CommunityClient, input: unknown, image?: EvidenceImage, storage?: EvidenceStorage): Promise<string> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "answer_id", "expected_revision_id", "body", "answer_type", "source_description", "experience_period"]), limits = await qnaLimits(client);
  const p_answer_id = publicId(value.answer_id), p_expected_revision_id = publicId(value.expected_revision_id), p_body = normalizedText(value.body, limits.body_max);
  const current = await answerDetail(client, p_answer_id, value.question_id);
  if (!current.is_mine) throw new QnaError("forbidden");
  if (current.revision_id !== p_expected_revision_id) throw new QnaError("conflict");
  if (typeof value.answer_type !== "string" || !["official", "experience", "opinion"].includes(value.answer_type)) throw new QnaError("invalid_input");
  const optional = (v: unknown, max: number) => v === undefined || v === null || v === "" ? null : normalizedText(v, max, true);
  const p_answer_type = value.answer_type, p_source_description = optional(value.source_description, 300), p_experience_period = optional(value.experience_period, 80);
  if ((p_answer_type === "official" && (!p_source_description || p_experience_period || (!image && !current.has_evidence) || (image && !validEvidenceBytes(image.bytes, image.mimeType))))
    || (p_answer_type === "experience" && (!p_experience_period || p_source_description || image))
    || (p_answer_type === "opinion" && (p_source_description || p_experience_period || image))) throw new QnaError("invalid_input");
  if (image && !await validDecodedEvidence(image)) throw new QnaError("invalid_evidence");
  let slot: string | null = null;
  try {
    if (image) {
      if (!storage) throw new QnaError("unavailable");
      slot = publicId(await qnaRPC(client, "begin_qna_evidence", { p_question_id: current.question_id, p_mime_type: image.mimeType, p_byte_size: image.bytes.byteLength }));
      await storage.put(slot, image);
    }
    return publicId(await qnaRPC(client, "edit_qna_answer", { p_answer_id, p_expected_revision_id, p_body, p_answer_type, p_source_description,
      p_experience_period, p_evidence_upload_id: slot }));
  } catch (error) {
    // Timeout may mean the transaction attached the replacement successfully.
    // The locked abandonment RPC is the authority for compensating removal.
    if (slot && storage) {
      const abandoned = await qnaRPC(client, "abandon_qna_evidence", { p_upload_id: slot }).catch(() => false);
      if (abandoned === true) await storage.removeUnpublished(slot).catch(() => undefined);
    }
    throw error;
  }
}
