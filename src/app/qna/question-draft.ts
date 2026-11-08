import { preparedAttachmentValue, type PreparedTimetableAttachment } from "../../timetable/attachments-public";
import { categories } from "../../qna/public";
export interface QuestionDraft { title: string; body: string; category: string; attachments: PreparedTimetableAttachment[]; }
export function isQuestionDraft(value: unknown): value is QuestionDraft {
  try {
    if (!value || typeof value !== "object") return false;
    const row = value as QuestionDraft;
    if (typeof row.title !== "string" || row.title.length > 300 || typeof row.body !== "string" || row.body.length > 30000 || typeof row.category !== "string" || (row.category !== "" && !Object.hasOwn(categories, row.category)) || !Array.isArray(row.attachments) || row.attachments.length > 3) return false;
    row.attachments.forEach(preparedAttachmentValue);
    return true;
  } catch { return false; }
}

