import { requireAccount, type AccountClient } from "../auth/account";
import { resourceAdminContext } from "../auth/admin-freshness";
import { NoticeError, pageSize, type SubscriptionPage, type SubscriptionSource } from "./public";
import { boolean, noticeRPC, pagination, row, sourceDTO } from "./read";
import { opaqueId, pageNumber, payload } from "./validation";

export function subscriptionDTO(input: unknown): SubscriptionSource {
  const r = row(input);
  return { ...sourceDTO(input), subscribed: boolean(r.subscribed),
    ...(r.management === undefined ? {} : { management: resourceAdminContext(r.management, () => new NoticeError("unavailable")) }) };
}
export async function setSubscription(client: AccountClient, input: unknown): Promise<boolean> {
  await requireAccount(client);
  const value = payload(input, ["source_id", "subscribed"]);
  if (typeof value.subscribed !== "boolean") throw new NoticeError("invalid_input");
  return boolean(await noticeRPC(client, "set_my_notice_subscription", { p_source_id: opaqueId(value.source_id, 128), p_subscribed: value.subscribed }));
}
export async function mySources(client: AccountClient, input: { page?: unknown; subscribedOnly?: boolean } = {}): Promise<SubscriptionPage> {
  await requireAccount(client);
  const data = row(await noticeRPC(client, "list_my_notice_sources", { p_page: pageNumber(input.page), p_limit: pageSize, p_subscribed_only: input.subscribedOnly ?? true }));
  if (!Array.isArray(data.sources) || data.sources.length > pageSize) throw new NoticeError("unavailable");
  return { sources: data.sources.map(subscriptionDTO), ...pagination(data) };
}
export async function mySource(client: AccountClient, id: unknown): Promise<SubscriptionSource> {
  await requireAccount(client);
  const data = await noticeRPC(client, "get_my_notice_source", { p_source_id: opaqueId(id, 128) });
  if (data === null) throw new NoticeError("not_found");
  return subscriptionDTO(data);
}
export async function myCatalog(client: AccountClient, input: { page?: unknown; view?: unknown } = {}): Promise<SubscriptionPage> {
  await requireAccount(client);
  const view = input.view ?? "active";
  if (!["active", "all", "subscribed"].includes(String(view))) throw new NoticeError("invalid_input");
  const data = row(await noticeRPC(client, "list_my_notice_source_catalog", { p_page: pageNumber(input.page), p_limit: pageSize, p_view: view }));
  if (!Array.isArray(data.sources) || data.sources.length > pageSize) throw new NoticeError("unavailable");
  return { sources: data.sources.map(subscriptionDTO), ...pagination(data) };
}
