import type { CommunityClient } from "../auth/community";
import { QnaError } from "./public";
import { answerDetail, qnaRPC } from "./read";
import { publicId } from "./validation";
import { payload, requireWriter } from "./write";

export async function setHelpfulness(client: CommunityClient, input: unknown): Promise<string | null> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "answer_id", "expected_revision_id", "value", "expected_event_id"]);
  const p_answer_id = publicId(value.answer_id), p_expected_revision_id = publicId(value.expected_revision_id);
  if (value.value !== null && value.value !== "helpful" && value.value !== "not_helpful") throw new QnaError("invalid_input");
  const p_expected_event_id = value.expected_event_id === null ? null : publicId(value.expected_event_id);
  const current = await answerDetail(client, p_answer_id, publicId(value.question_id));
  if (current.is_mine) throw new QnaError("forbidden");
  if (current.revision_id !== p_expected_revision_id) throw new QnaError("conflict");
  const result = await qnaRPC(client, "set_qna_helpfulness", { p_answer_id, p_expected_revision_id, p_value: value.value, p_expected_event_id });
  // The database repeats eligibility/self/revision/token checks under locks.
  return result === null ? null : publicId(result);
}
