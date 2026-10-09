import type { AccountClient } from "../auth/account";
import { NoticeError } from "./public";
import { listSources } from "./read";
import { noticeAccess } from "./requests";
import { pageNumber } from "./validation";

export async function defaultSourceCatalog(client: AccountClient, query: URLSearchParams) {
  if (!(await noticeAccess(client)).can_manage) throw new NoticeError("forbidden");
  if ([...query.keys()].some(key => key !== "page") || query.getAll("page").length > 1) throw new NoticeError("invalid_input");
  return listSources(client, { page: pageNumber(query.get("page") ?? undefined), activeOnly: true });
}
