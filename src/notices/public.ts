import type { ResourceAdminContext } from '../auth/admin-freshness';
export const pageSize = 50;
export const noticePageSizes = [10, 20, 30, pageSize] as const;
export const defaultNoticePageSize = 20;
export function noticePageSize(value: unknown): number {
  return noticePageSizes.find(size => value === size || value === String(size)) ?? defaultNoticePageSize;
}
export const sourceStates = { active: "활성", paused: "일시 중단", retired: "지원 종료" } as const;
export type SourceState = keyof typeof sourceStates;
export interface NoticeSource { source_id: string; display_name: string; public_url: string | null; description: string; category: string; state: SourceState; }
export interface Notice { notice_id: string; source: NoticeSource; title: string; category: string; url: string | null; published_at: string | null; first_seen_at: string; display_at: string; has_attachment: boolean; is_fixed: boolean; }
export interface Pagination { page: number; page_size: number; has_more: boolean; }
export interface SourcePage extends Pagination { sources: NoticeSource[]; }
export interface NoticePage extends Pagination { notices: Notice[]; }
export interface PersonalNoticePage extends NoticePage { has_subscriptions: boolean; }
export interface SubscriptionSource extends NoticeSource { subscribed: boolean; management?: ResourceAdminContext; }
export interface SubscriptionPage extends Pagination { sources: SubscriptionSource[]; }
export const requestStates = { reviewing: "검토 중", planned: "지원 예정", supported: "지원됨", rejected: "반려됨", cancelled: "취소됨" } as const;
export interface NoticeAccess { can_request: boolean; can_view_requests: boolean; can_manage: boolean; management?: ResourceAdminContext; }
export interface SourceRequest { request_id: string; name: string; state: keyof typeof requestStates; created_at: string; public_reason: string | null; source_id: string | null; own: boolean; requester_cancelled: boolean; url?: string | null; reason?: string; notes?: string; management?: ResourceAdminContext; }
export interface RequestPage extends Pagination { requests: SourceRequest[]; }
export type NoticeErrorCode = "invalid_input" | "not_found" | "unauthenticated" | "withdrawn" | "verification_required" | "restricted" | "forbidden" | "rate_limited" | "unavailable" | "duplicate_request" | "stale_admin_form";
export class NoticeError extends Error { constructor(public readonly code: NoticeErrorCode) { super(code); } }
