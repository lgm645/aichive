import { categories, answerSorts, QnaError, type Category, type AnswerSort } from "./public";

export function answerSort(input: unknown): AnswerSort {
  if (input === undefined) return "newest";
  if (typeof input !== "string" || !Object.hasOwn(answerSorts, input)) throw new QnaError("invalid_input");
  return input as AnswerSort;
}

export function normalizedText(input: unknown, maximum: number, singleLine = false, required = true): string {
  if (typeof input !== "string" || input.length > maximum * 4 + 32 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\p{Cs}]/u.test(input)) throw new QnaError("invalid_input");
  let value = input.normalize("NFC").replace(/\r\n?/g, "\n");
  value = (singleLine ? value.replace(/\s+/gu, " ") : value.replace(/\t/g, " ")).trim();
  if ((required && !value) || Array.from(value).length > maximum) throw new QnaError("invalid_input");
  return value;
}
export function publicId(input: unknown): string {
  if (typeof input !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input)) throw new QnaError("invalid_input");
  return input.toLowerCase();
}
export function categoryValue(input: unknown): Category {
  if (typeof input !== "string" || !Object.hasOwn(categories, input)) throw new QnaError("invalid_input");
  return input as Category;
}
export function pageNumber(input: unknown): number {
  if (input === undefined) return 1;
  if (!(typeof input === "number" || (typeof input === "string" && /^[1-9][0-9]{0,4}$/.test(input)))) throw new QnaError("invalid_input");
  const value = Number(input);
  if (!Number.isInteger(value) || value < 1 || value > 10000) throw new QnaError("invalid_input");
  return value;
}
