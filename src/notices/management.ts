import type { AccountClient } from "../auth/account";
import { resourceAdminFields, resourceAdminMutationArgs } from "../auth/admin-freshness";
import { NoticeError, sourceStates, type NoticeSource, type SourceRequest } from "./public";
import { noticeRPC, sourceDTO } from "./read";
import { noticeAccess, requestDTO } from "./requests";
import { multiline, opaqueId, payload, publicId, safeHttpUrl, text } from "./validation";

async function requireManager(client: AccountClient) {
  if (!(await noticeAccess(client)).can_manage) throw new NoticeError("forbidden");
}
export async function reviewRequest(client: AccountClient, input: unknown): Promise<SourceRequest> {
  await requireManager(client);
  const r = payload(input, ["request_id", "state", "public_reason", "source_id", ...resourceAdminFields]);
  if (!["planned", "supported", "rejected"].includes(String(r.state))) throw new NoticeError("invalid_input");
  return requestDTO(await noticeRPC(client, "review_notice_source_request", { ...resourceAdminMutationArgs(r, () => new NoticeError("stale_admin_form")), p_request_id: publicId(r.request_id), p_state: r.state,
    p_public_reason: multiline(r.public_reason, 500), p_source_id: r.source_id === undefined || r.source_id === "" ? null : opaqueId(r.source_id, 128) }));
}
export async function manageSource(client: AccountClient, input: unknown): Promise<NoticeSource> {
  await requireManager(client);
  const r = payload(input, ["source_id", "display_name", "public_url", "description", "category", "state", "reason", ...resourceAdminFields]);
  if (typeof r.state !== "string" || !Object.hasOwn(sourceStates, r.state)) throw new NoticeError("invalid_input");
  const url = r.public_url === "" || r.public_url === null ? null : safeHttpUrl(r.public_url);
  if (r.public_url !== "" && r.public_url !== null && url === null) throw new NoticeError("invalid_input");
  return sourceDTO(await noticeRPC(client, "manage_notice_source", { ...resourceAdminMutationArgs(r, () => new NoticeError("stale_admin_form")), p_source_id: opaqueId(r.source_id, 128), p_display_name: text(r.display_name, 120), p_public_url: url,
    p_description: multiline(r.description ?? "", 300, false), p_category: text(r.category, 80), p_state: r.state, p_reason: multiline(r.reason, 500) }));
}
function defaultsDTO(data: unknown): string[] {
  if (!Array.isArray(data) || data.length > 50) throw new NoticeError("unavailable");
  try { return data.map(id => opaqueId(id, 128)); }
  catch { throw new NoticeError("unavailable"); }
}
export async function getDefaults(client: AccountClient): Promise<string[]> {
  await requireManager(client);
  return defaultsDTO(await noticeRPC(client, "get_notice_default_sources"));
}
export async function setDefaults(client: AccountClient, input: unknown): Promise<string[]> {
  await requireManager(client);
  const r = payload(input, ["source_ids", "reason", ...resourceAdminFields]);
  if (!Array.isArray(r.source_ids) || r.source_ids.length > 50) throw new NoticeError("invalid_input");
  const ids = r.source_ids.map(id => opaqueId(id, 128));
  if (new Set(ids).size !== ids.length) throw new NoticeError("invalid_input");
  return defaultsDTO(await noticeRPC(client, "set_notice_default_sources", { ...resourceAdminMutationArgs(r, () => new NoticeError("stale_admin_form")), p_source_ids: ids, p_reason: multiline(r.reason, 500) }));
}
