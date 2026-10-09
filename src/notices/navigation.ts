import { AuthError } from "../auth/public";
import { NoticeError } from "./public";
export function messageCode(error: unknown): string { return error instanceof NoticeError || error instanceof AuthError ? error.code : "unavailable"; }
export function sourcePath(id: string): string { return `/notices/sources/${encodeURIComponent(id)}`; }
