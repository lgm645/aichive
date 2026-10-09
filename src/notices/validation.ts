import { NoticeError } from "./public";

export function text(input: unknown, max: number, required = true): string {
  if (typeof input !== "string" || input.length > max * 4 + 32 || /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\p{Cs}]/u.test(input)) throw new NoticeError("invalid_input");
  const value = input.normalize("NFC").trim();
  if ((required && !value) || Array.from(value).length > max) throw new NoticeError("invalid_input");
  return value;
}
export function multiline(input: unknown, max: number, required = true): string {
  if (typeof input !== "string" || input.length > max * 4 + 32) throw new NoticeError("invalid_input");
  const value = input.replace(/\r\n/g, "\n").normalize("NFC").trim();
  text(value.replace(/[\n\t]/g, ""), max, false);
  if ((required && !value) || Array.from(value).length > max) throw new NoticeError("invalid_input");
  return value;
}
export function publicId(input: unknown): string {
  if (typeof input !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input)) throw new NoticeError("invalid_input");
  return input;
}
// Source/notice keys are opaque stored identities, not human search text.
export function opaqueId(input: unknown, max = 256): string {
  if (typeof input !== "string" || !input || Array.from(input).length > max || /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\p{Cs}]/u.test(input)) throw new NoticeError("invalid_input");
  return input;
}
export function routeIdentifier(input: unknown, max = 256): string {
  if (typeof input !== "string" || input.length > max * 12) throw new NoticeError("invalid_input");
  try { return opaqueId(decodeURIComponent(input), max); } catch { throw new NoticeError("invalid_input"); }
}
export function pageNumber(input: unknown): number {
  if (input === undefined) return 1;
  if (!(typeof input === "number" || typeof input === "string" && /^[1-9][0-9]{0,4}$/.test(input))) throw new NoticeError("invalid_input");
  const number = Number(input);
  if (!Number.isSafeInteger(number) || number < 1 || number > 10000) throw new NoticeError("invalid_input");
  return number;
}
// URL validation never makes a network request. Keep valid legacy links byte-identical.
export function safeHttpUrl(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 2048 || /[\s\\\u0000-\u001F\u007F-\u009F]/u.test(input) || !/^https?:\/\//.test(input)) return null;
  try { const url = new URL(input); return url.hostname && !url.username && !url.password ? input : null; } catch { return null; }
}
export function safeNoticeUrl(input: unknown, source: string): string | null {
  if (source === "knu-main" && typeof input === "string" && /^\/go\/knu-main\?doc_no=[0-9]{1,20}&note_div=(top|row)$/.test(input)) return input;
  return safeHttpUrl(input);
}
export function payload(input: unknown, fields: string[]): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(key => !fields.includes(key))) throw new NoticeError("invalid_input");
  return input as Record<string, unknown>;
}
