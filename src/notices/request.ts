import { NoticeError } from "./public";
import { resourceAdminFields } from "../auth/admin-freshness";

const fields: Record<string, string[]> = {
  subscribe: ["source_id"], unsubscribe: ["source_id"],
  request: ["name", "url", "reason", "notes"], cancel_request: ["request_id"],
  review_request: ["request_id", "state", "public_reason", "source_id", ...resourceAdminFields],
  source: ["source_id", "display_name", "public_url", "description", "category", "state", "reason", ...resourceAdminFields],
  defaults: ["source_ids", "reason", ...resourceAdminFields],
};
export async function noticeForm(request: Request): Promise<URLSearchParams> {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/x-www-form-urlencoded" || Number(request.headers.get("content-length")) > 32768) throw new NoticeError("invalid_input");
  const reader = request.body?.getReader(); if (!reader) throw new NoticeError("invalid_input");
  const chunks: Uint8Array[] = []; let bytes = 0;
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; bytes += value.byteLength;
      if (bytes > 32768) { await reader.cancel(); throw new NoticeError("invalid_input"); } chunks.push(value); }
  } finally { reader.releaseLock(); }
  const buffer = new Uint8Array(bytes); let offset = 0;
  for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.length; }
  let body: string;
  try { body = new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { throw new NoticeError("invalid_input"); }
  // URLSearchParams replaces malformed percent-encoded UTF-8 silently. Reject
  // it before parsing rather than storing a repaired, different user input.
  try { for (const part of body.split("&")) decodeURIComponent(part.replace(/\+/g, " ")); } catch { throw new NoticeError("invalid_input"); }
  const form = new URLSearchParams(body), operation = form.get("operation");
  if (!operation || !Object.hasOwn(fields, operation)) throw new NoticeError("invalid_input");
  for (const key of new Set(form.keys())) {
    const count = form.getAll(key).length;
    const sourceList = operation === "defaults" && key === "source_ids";
    if (key !== "operation" && !fields[operation].includes(key) || (sourceList ? count > 50 : count !== 1)) throw new NoticeError("invalid_input");
  }
  return form;
}
