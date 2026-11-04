import { requireAccount, type AccountClient } from "../auth/account";
import { resourceAdminContext } from "../auth/admin-freshness";
import { NoticeError, pageSize, requestStates, type NoticeAccess, type SourceRequest, type RequestPage } from "./public";
import { boolean, date, noticeRPC, pagination, row, string } from "./read";
import { multiline, pageNumber, payload, publicId, safeHttpUrl, text } from "./validation";

export async function noticeAccess(client: AccountClient): Promise<NoticeAccess> {
  await requireAccount(client);
  const r = row(await noticeRPC(client, "my_notice_access"));
  return { can_request: boolean(r.can_request), can_view_requests: boolean(r.can_view_requests), can_manage: boolean(r.can_manage),
    ...(r.management === undefined ? {} : { management: resourceAdminContext(r.management, () => new NoticeError("unavailable")) }) };
}
export function requestDTO(input: unknown): SourceRequest {
  const r = row(input), state = string(r.state);
  if (!Object.hasOwn(requestStates, state)) throw new NoticeError("unavailable");
  const result: SourceRequest = { request_id: publicId(r.request_id), name: string(r.name), state: state as SourceRequest["state"], created_at: date(r.created_at),
    public_reason: r.public_reason === null ? null : string(r.public_reason), source_id: r.source_id === null ? null : string(r.source_id), own: boolean(r.own), requester_cancelled: boolean(r.requester_cancelled) };
  if (Object.hasOwn(r, "url")) { result.url = safeHttpUrl(r.url); result.reason = string(r.reason); result.notes = string(r.notes); }
  if (r.management !== undefined) result.management = resourceAdminContext(r.management, () => new NoticeError("unavailable"));
  return result;
}
export async function sourceRequests(client: AccountClient, page?: unknown, manage = false): Promise<RequestPage> {
  await requireAccount(client);
  const data = row(await noticeRPC(client, "list_notice_source_requests", { p_page: pageNumber(page), p_limit: pageSize, p_manage: manage }));
  if (!Array.isArray(data.requests) || data.requests.length > pageSize) throw new NoticeError("unavailable");
  return { requests: data.requests.map(requestDTO), ...pagination(data) };
}
export async function createRequest(client: AccountClient, input: unknown): Promise<SourceRequest> {
  const access = await noticeAccess(client);
  if (!access.can_request) throw new NoticeError("verification_required");
  const r = payload(input, ["name", "url", "reason", "notes"]);
  const candidate = typeof r.url === "string" ? r.url.trim() : "";
  const bareDomain = /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*(?::[0-9]{1,5})?(?:[/?#]|$)/i;
  const url = safeHttpUrl(bareDomain.test(candidate) ? "https://" + candidate : candidate);
  if (!url) throw new NoticeError("invalid_input");
  return requestDTO(await noticeRPC(client, "create_notice_source_request", { p_name: text(r.name, 120), p_url: url,
    p_reason: multiline(r.reason, 1000), p_notes: multiline(r.notes ?? "", 1000, false) }));
}
export async function cancelRequest(client: AccountClient, input: unknown): Promise<SourceRequest> {
  await requireAccount(client);
  const r = payload(input, ["request_id"]);
  return requestDTO(await noticeRPC(client, "cancel_my_notice_source_request", { p_request_id: publicId(r.request_id) }));
}
