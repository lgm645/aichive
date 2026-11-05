import { QnaError } from "./public";
import { evidencePolicy } from "./evidence";

export const formMaxBytes = 256 * 1024;
export async function boundedBody(request: Request, maximum: number): Promise<Uint8Array> {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^[0-9]+$/.test(length) || Number(length) > maximum)) throw new QnaError("invalid_input");
  const reader = request.body?.getReader();
  if (!reader) throw new QnaError("invalid_input");
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > maximum) { await reader.cancel(); throw new QnaError("invalid_input"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const part of chunks) { bytes.set(part, offset); offset += part.length; }
  return bytes;
}
export async function qnaForm(request: Request) {
  const contentType = request.headers.get("content-type") ?? "", mime = contentType.split(";", 1)[0].trim();
  let form: URLSearchParams | FormData;
  try {
    if (mime === "application/x-www-form-urlencoded") {
      const raw = new TextDecoder("utf-8", { fatal: true }).decode(await boundedBody(request, formMaxBytes));
      // URLSearchParams alone silently repairs malformed percent-encoded UTF-8.
      decodeURIComponent(raw.replace(/\+/g, " "));
      form = new URLSearchParams(raw);
    } else if (mime === "multipart/form-data") {
      const bytes = await boundedBody(request, evidencePolicy.maxBytes + formMaxBytes);
      form = await new Response(bytes as BodyInit, { headers: { "content-type": contentType } }).formData();
    } else throw new QnaError("invalid_input");
  } catch { throw new QnaError("invalid_input"); }
  const operation = form.get("operation"), question = ["title", "body", "category"], answer = ["question_id", "body", "answer_type", "source_description", "experience_period", "evidence"];
  const fields = operation === "question" ? ["operation", ...question, "timetable_ids"] : operation === "answer" ? ["operation", ...answer]
    : operation === "edit_question" ? ["operation", "question_id", "expected_revision_id", "preserve_topic", ...question]
    : operation === "edit_answer" ? ["operation", "answer_id", "expected_revision_id", ...answer]
    : operation === "delete_question" ? ["operation", "question_id", "expected_revision_id"]
    : operation === "accept_answer" || operation === "cancel_acceptance" ? ["operation", "question_id", "answer_id", "expected_event_id", "sort"]
    : operation === "set_helpfulness" ? ["operation", "question_id", "answer_id", "expected_revision_id", "expected_event_id", "value", "sort"]
    : operation === "set_currentness" ? ["operation", "question_id", "answer_id", "expected_revision_id", "expected_token", "value", "sort"] : null;
  if (!fields) throw new QnaError("invalid_input");
  const required = operation === "question" ? question : operation === "answer" ? ["question_id", "body", "answer_type"]
    : operation === "edit_question" ? ["question_id", "expected_revision_id", ...question]
    : operation === "edit_answer" ? ["question_id", "answer_id", "expected_revision_id", "body", "answer_type"]
    : operation === "accept_answer" ? ["question_id", "answer_id", "expected_event_id"]
    : operation === "set_helpfulness" ? ["question_id", "answer_id", "expected_revision_id", "expected_event_id", "value"]
    : operation === "set_currentness" ? ["question_id", "answer_id", "expected_revision_id", "expected_token", "value"]
    : operation === "cancel_acceptance" ? ["question_id", "expected_event_id"] : ["question_id", "expected_revision_id"];
  if (required.some(field => !form.has(field))) throw new QnaError("invalid_input");
  for (const field of form.keys()) {
    if (!fields.includes(field) || form.getAll(field).length !== 1 || (field !== "evidence" && typeof form.get(field) !== "string")) throw new QnaError("invalid_input");
  }
  if (form.has("preserve_topic") && form.get("preserve_topic") !== "confirmed") throw new QnaError("invalid_input");
  if (operation === "cancel_acceptance" && form.has("answer_id")) throw new QnaError("invalid_input");
  return form;
}
