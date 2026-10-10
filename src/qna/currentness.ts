import type { CommunityClient } from "../auth/community";
import { QnaError, currentnessOptions, type Currentness } from "./public";
import { answerDetail, qnaRPC, type QnaClient } from "./read";
import { publicId } from "./validation";
import { payload, requireWriter } from "./write";

// Requester-only state; never part of a public answer/revision DTO.
export interface MyCurrentness { revision_id: string; value: Currentness | null; token: string | null; }
export async function myCurrentness(client: QnaClient, answerIds: string[]): Promise<Record<string, MyCurrentness>> {
  if (!answerIds.length) return {};
  if (answerIds.length > 21 || new Set(answerIds).size !== answerIds.length) throw new QnaError("invalid_input");
  const ids = answerIds.map(publicId), data = await qnaRPC(client, "get_my_qna_currentness", { p_answer_ids: ids });
  if (!Array.isArray(data) || data.length > ids.length) throw new QnaError("unavailable");
  const result: Record<string, MyCurrentness> = {};
  for (const item of data) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new QnaError("unavailable");
    const r = item as Record<string, unknown>, id = publicId(r.answer_id), value = r.value;
    if (!ids.includes(id) || result[id] || (value !== null && (typeof value !== "string" || !Object.hasOwn(currentnessOptions, value)))) throw new QnaError("unavailable");
    const token = r.token === null ? null : publicId(r.token);
    if (value !== null && token === null) throw new QnaError("unavailable");
    result[id] = { revision_id: publicId(r.revision_id), value: value as Currentness | null, token };
  }
  return result;
}

export async function setCurrentness(client: CommunityClient, input: unknown): Promise<string | null> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "answer_id", "expected_revision_id", "value", "expected_token"]);
  const p_answer_id = publicId(value.answer_id), p_expected_revision_id = publicId(value.expected_revision_id);
  if (value.value !== null && (typeof value.value !== "string" || !Object.hasOwn(currentnessOptions, value.value))) throw new QnaError("invalid_input");
  const p_expected_token = value.expected_token === null ? null : publicId(value.expected_token);
  const current = await answerDetail(client, p_answer_id, publicId(value.question_id));
  if (current.is_mine) throw new QnaError("forbidden");
  if (current.revision_id !== p_expected_revision_id) throw new QnaError("conflict");
  const result = await qnaRPC(client, "set_qna_currentness", { p_answer_id, p_expected_revision_id, p_value: value.value, p_expected_token });
  return result === null ? null : publicId(result);
}
