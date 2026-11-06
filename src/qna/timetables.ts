import { attachmentValue, questionTimetableIds, type TimetableAttachment } from "../timetable/attachments-public";
import { QnaError } from "./public";
import { qnaRPC, type QnaClient } from "./read";
import { publicId } from "./validation";

export function attachedTimetableIds(value: unknown): string[] {
  try { return questionTimetableIds(value); } catch { throw new QnaError("invalid_input"); }
}
export async function questionTimetables(client: QnaClient, id: unknown): Promise<TimetableAttachment[]> {
  const data = await qnaRPC(client, "get_qna_timetables", { p_question_id: publicId(id) });
  if (data === null) throw new QnaError("not_found");
  if (!Array.isArray(data) || data.length > 3) throw new QnaError("unavailable");
  try { return data.map(attachmentValue); } catch { throw new QnaError("unavailable"); }
}
