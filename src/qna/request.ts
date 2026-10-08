import { QnaError } from "./public";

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
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/x-www-form-urlencoded") throw new QnaError("invalid_input");
  let form: URLSearchParams;
  try {
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(await boundedBody(request, formMaxBytes));
    // URLSearchParams alone silently repairs malformed percent-encoded UTF-8.
    decodeURIComponent(raw.replace(/\+/g, " "));
    form = new URLSearchParams(raw);
  } catch { throw new QnaError("invalid_input"); }
  if (form.get("operation") !== "question") throw new QnaError("invalid_input");
  for (const field of form.keys()) if (!["operation", "title", "body", "category"].includes(field) || form.getAll(field).length !== 1) throw new QnaError("invalid_input");
  return form;
}
