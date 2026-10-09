import type { CommunityClient } from "../auth/community";
import { payload, requireWriter } from "./write";
import { qnaRPC } from "./read";
import { publicId } from "./validation";

export async function setAcceptance(client: CommunityClient, input: unknown): Promise<string | null> {
  await requireWriter(client);
  const value = payload(input, ["question_id", "answer_id", "expected_event_id"]);
  const result = await qnaRPC(client, "set_qna_acceptance", {
    p_question_id: publicId(value.question_id),
    p_answer_id: value.answer_id === null ? null : publicId(value.answer_id),
    p_expected_event_id: value.expected_event_id === null ? null : publicId(value.expected_event_id),
  });
  // RPC derives owner/current eligibility after locks; no submitted actor/role.
  return result === null ? null : publicId(result);
}
