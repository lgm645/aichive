import { communityAccess, type CommunityClient } from "../auth/community";
import { QnaError } from "./public";
import { qnaRPC, type QnaClient } from "./read";
import { categoryValue, normalizedText, publicId } from "./validation";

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
  const value = payload(input, ["title", "body", "category"]), limits = await qnaLimits(client);
  const id = await qnaRPC(client, "create_qna_question", { p_title: normalizedText(value.title, limits.title_max, true),
    p_body: normalizedText(value.body, limits.body_max), p_category: categoryValue(value.category) });
  return publicId(id);
}
