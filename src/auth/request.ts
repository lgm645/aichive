import { AuthError } from "./public";

const fields: Record<string, string[]> = { signup: ["email", "password"], resend_signup: ["email"], login: ["email", "password", "next"], recovery: ["email"], password: ["password"], logout: [], profile: ["nickname"], withdraw: ["confirm"] };
export async function authForm(request: Request) {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/x-www-form-urlencoded") throw new AuthError("invalid_input");
  if (Number(request.headers.get("content-length")) > 8192) throw new AuthError("invalid_input");
  const reader = request.body?.getReader(); if (!reader) throw new AuthError("invalid_input");
  const chunks: Uint8Array[] = []; let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      bytes += value.byteLength;
      if (bytes > 8192) { await reader.cancel(); throw new AuthError("invalid_input"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const buffer = new Uint8Array(bytes); let offset = 0;
  for (const part of chunks) { buffer.set(part, offset); offset += part.length; }
  const form = new URLSearchParams(new TextDecoder("utf-8", { fatal: true }).decode(buffer));
  const operation = form.get("operation");
  if (!operation || !Object.hasOwn(fields, operation)) throw new AuthError("invalid_input");
  for (const key of form.keys()) if ((key !== "operation" && !fields[operation].includes(key)) || form.getAll(key).length !== 1) throw new AuthError("invalid_input");
  return { form, operation };
}
