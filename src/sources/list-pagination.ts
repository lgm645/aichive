import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import type { FetchContext, NoticeItem, SourceConfig } from "../lib/types";

export const maxListPages = 10;

export function numberedListUrl(source: SourceConfig, page: number): string {
  const url = new URL(source.listUrl);
  if (source.platform === "home-knu-cms") return url.href;
  const key = source.platform !== "knu-wbbs" ? "page"
    : source.id === "knu-haksa" && page > 1 ? "btin.page" : "pageIndex";
  url.searchParams.set(key, String(page));
  if (source.platform === "see" && page > 1) url.searchParams.set("gtid", "notice");
  return url.href;
}

const cmsEmptyFields = new Set([
  "search_item", "search_order", "order_list", "list_scale", "view_level",
  "view_cate", "view_cate2", "view_cate3", "view_cate4", "view_cate5", "view_cate6",
]);

// The KNU CMS publishes list offsets in base64. Validate the decoded routing
// fields as well as the outer URL so a detail link cannot become a list request.
export function cmsListPage(source: SourceConfig, href: string) {
  if (source.platform !== "home-knu-cms" || href.length > 4096) return null;
  const base = new URL(source.listUrl);
  let url: URL;
  try { url = new URL(href, base); } catch { return null; }
  if (url.origin !== base.origin || url.pathname !== base.pathname || url.username || url.password || url.hash) return null;
  const nav = base.searchParams.get("nav_code");
  if (!nav || url.searchParams.size > 2 || [...url.searchParams.keys()].some(key => key !== "mv_data" && key !== "nav_code")) return null;
  if (url.searchParams.has("nav_code") && (url.searchParams.get("nav_code") !== nav || url.searchParams.getAll("nav_code").length !== 1)) return null;
  if (url.searchParams.getAll("mv_data").length !== 1) return null;
  const token = (url.searchParams.get("mv_data") ?? "").replace(/\|\|$/, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(token)) return null;
  const bytes = Buffer.from(token, "base64");
  if (bytes.toString("base64").replace(/=+$/, "") !== token.replace(/=+$/, "")) return null;
  const params = new URLSearchParams(bytes.toString("utf8"));
  if (params.size !== new Set(params.keys()).size) return null;
  const board = source.options?.cmsListBoard;
  const code = params.get("code");
  if (params.get("nav_code") !== nav || params.get("table") !== (board?.table ?? "cs_bbs_data")) return null;
  if (board) {
    if (code !== board.code || params.get("site_code") !== board.siteCode) return null;
  } else {
    const site = /^\/HOME\/([a-z0-9]+)\/sub\.htm$/.exec(base.pathname)?.[1] ?? (source.id === "library" ? "kudos" : null);
    if (!site || params.get("site_code") !== site || !/^[a-zA-Z0-9_-]{1,48}$/.test(code ?? "")) return null;
  }
  for (const [key, value] of params) {
    if (["startPage", "nav_code", "site_code", "table", "code"].includes(key)) continue;
    if (!cmsEmptyFields.has(key) || value !== "") return null;
  }
  const rawOffset = params.get("startPage") ?? "";
  if (!/^[1-9]\d{0,2}$/.test(rawOffset) || Number(rawOffset) > (maxListPages - 1) * 50) return null;
  return { url: url.href, offset: Number(rawOffset), board: code };
}

function nextCmsPage($: CheerioAPI, source: SourceConfig, page: number) {
  for (const link of $("a[href*='mv_data=']").toArray()) {
    if ($(link).text().trim() !== String(page)) continue;
    const candidate = cmsListPage(source, $(link).attr("href") ?? "");
    if (candidate) return candidate;
  }
  return null;
}

export class IncompleteListError extends Error {
  constructor(readonly items: NoticeItem[], cause: unknown) {
    super("A later notice list page failed", { cause });
  }
}

export async function fetchNoticePages(
  source: SourceConfig, ctx: FetchContext, rows: string,
  parse: ($: CheerioAPI, row: AnyNode, source: SourceConfig) => NoticeItem | null,
): Promise<NoticeItem[]> {
  const configured = source.options?.pages ?? 1;
  const pages = Number.isSafeInteger(configured) ? Math.min(maxListPages, Math.max(1, configured)) : 1;
  const items = new Map<string, NoticeItem>();
  let url = numberedListUrl(source, 1);
  let cmsPage: ReturnType<typeof cmsListPage> = null;
  let cmsStride = 0;
  for (let page = 1; page <= pages; page++) {
    let html: string;
    try { html = await ctx.fetchHtml(url); }
    catch (error) {
      if (items.size) throw new IncompleteListError([...items.values()], error);
      throw error;
    }
    const $ = cheerio.load(html);
    const before = items.size;
    $(rows).each((_, row) => {
      const item = parse($, row, source);
      if (item && !items.has(item.externalId)) items.set(item.externalId, item);
    });
    if (items.size === before || page === pages) break;
    if (source.platform === "home-knu-cms") {
      const next = nextCmsPage($, source, page + 1);
      if (!next || (cmsPage && (next.board !== cmsPage.board || next.offset !== cmsPage.offset + cmsStride))) break;
      if (!cmsPage) cmsStride = next.offset;
      cmsPage = next;
      url = next.url;
    } else {
      url = numberedListUrl(source, page + 1);
    }
  }
  return [...items.values()];
}
