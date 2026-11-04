import type { SupabaseClient } from "@supabase/supabase-js";
import { NoticeError, noticePageSize, pageSize, sourceStates, type Notice, type NoticePage, type NoticeSource, type SourcePage } from "./public";
import { opaqueId, pageNumber, safeHttpUrl, safeNoticeUrl, text } from "./validation";

export type NoticeClient = Pick<SupabaseClient, "rpc">;
export function row(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new NoticeError("unavailable");
  return input as Record<string, unknown>;
}
export function string(input: unknown): string { if (typeof input !== "string") throw new NoticeError("unavailable"); return input; }
export function boolean(input: unknown): boolean { if (typeof input !== "boolean") throw new NoticeError("unavailable"); return input; }
export function date(input: unknown): string { const value = string(input); if (!Number.isFinite(Date.parse(value))) throw new NoticeError("unavailable"); return value; }
export function sourceDTO(input: unknown): NoticeSource {
  const s = row(input), state = string(s.state);
  if (!Object.hasOwn(sourceStates, state)) throw new NoticeError("unavailable");
  // Expand the old school and major labels on read, including labels seeded by
  // historical migrations. This field is separate from a collected notice title.
  const display_name = string(s.display_name)
    .replace(/^경북대(?=$|[\s·])/u, "경북대학교")
    .replace(/(?<![A-Za-z])AI[ \t]*전공/giu, "인공지능전공");
  return { source_id: string(s.source_id), display_name, public_url: safeHttpUrl(s.public_url),
    description: string(s.description), category: string(s.category), state: state as NoticeSource["state"] };
}
export function noticeDTO(input: unknown): Notice {
  const n = row(input), source = sourceDTO(n.source);
  return { notice_id: string(n.notice_id), source, title: string(n.title), category: string(n.category), url: safeNoticeUrl(n.url, source.source_id),
    published_at: n.published_at === null ? null : date(n.published_at), first_seen_at: date(n.first_seen_at), display_at: date(n.display_at),
    has_attachment: boolean(n.has_attachment), is_fixed: boolean(n.is_fixed) };
}
export function pagination(data: Record<string, unknown>) {
  const page = pageNumber(data.page);
  if (typeof data.page_size !== "number" || !Number.isSafeInteger(data.page_size) || data.page_size < 1 || data.page_size > pageSize) throw new NoticeError("unavailable");
  return { page, page_size: data.page_size, has_more: boolean(data.has_more) };
}
export async function noticeRPC(client: NoticeClient, name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new NoticeError(error.code === "22023" || error.code === "22P02" ? "invalid_input" : error.code === "P0001" ? "rate_limited"
    : error.code === "40001" ? "stale_admin_form" : error.code === "P0002" ? "not_found" : error.code === "23505" ? "duplicate_request" : error.code === "42501" ? "forbidden" : "unavailable");
  return data as unknown;
}
export async function listSources(client: NoticeClient, input: { page?: unknown; activeOnly?: boolean } = {}): Promise<SourcePage> {
  const data = row(await noticeRPC(client, "list_notice_sources", { p_page: pageNumber(input.page), p_limit: pageSize, p_active_only: input.activeOnly ?? true }));
  if (!Array.isArray(data.sources) || data.sources.length > pageSize) throw new NoticeError("unavailable");
  return { sources: data.sources.map(sourceDTO), ...pagination(data) };
}
export async function sourceDetail(client: NoticeClient, id: unknown): Promise<NoticeSource> {
  const data = await noticeRPC(client, "get_notice_source", { p_source_id: opaqueId(id, 128) });
  if (data === null) throw new NoticeError("not_found");
  return sourceDTO(data);
}
export interface FeedInput { source?: unknown; category?: unknown; q?: unknown; page?: unknown; limit?: unknown; }
export function feedArgs(input: FeedInput) {
  return { p_source_id: input.source === undefined || input.source === "" ? null : opaqueId(input.source, 128),
    p_category: input.category === undefined || input.category === "" ? null : text(input.category, 80),
    p_query: text(input.q ?? "", 100, false), p_page: pageNumber(input.page),
    p_limit: input.limit === undefined ? pageSize : noticePageSize(input.limit) };
}
export function feedDTO(input: unknown): NoticePage {
  const data = row(input);
  if (!Array.isArray(data.notices) || data.notices.length > pageSize) throw new NoticeError("unavailable");
  return { notices: data.notices.map(noticeDTO), ...pagination(data) };
}
export async function publicFeed(client: NoticeClient, input: FeedInput = {}): Promise<NoticePage> {
  return feedDTO(await noticeRPC(client, "list_public_notice_feed", feedArgs(input)));
}
export async function noticeDetail(client: NoticeClient, id: unknown): Promise<Notice> {
  const data = await noticeRPC(client, "get_public_notice", { p_notice_id: opaqueId(id, 256) });
  if (data === null) throw new NoticeError("not_found");
  return noticeDTO(data);
}
