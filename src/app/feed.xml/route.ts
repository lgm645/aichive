import "server-only";
import { authConfig } from "../../platform/auth/config";
import { serverAuthClient } from "../../platform/auth/server";
import { NoticeError, type Notice } from "../../notices/public";
import { publicFeed } from "../../notices/read";
import { safeNoticeUrl } from "../../notices/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// The public RSS feed uses the same public notice RPC as /notices/all.
// It must never need the collection/database-writer credentials.
function xmlEscape(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function denied(code: string, status: number): Response {
  return Response.json({ code }, { status, headers: { "Cache-Control": "no-store" } });
}

function rss(origin: string, query: string, notices: Notice[], suffix: string): Response {
  const self = `${origin}/feed.xml${query}`;
  const lastBuild = new Date(notices.length
    ? Math.max(...notices.map(n => Date.parse(n.display_at)))
    : Date.now()).toUTCString();
  const items = notices.map(n => {
    const safe = safeNoticeUrl(n.url, n.source.source_id);
    const link = safe ? new URL(safe, origin).href : `${origin}/notices/detail/${encodeURIComponent(n.notice_id)}`;
    const pub = new Date(n.published_at ?? n.first_seen_at).toUTCString();
    return `<item>
<title>${xmlEscape(n.title)}</title>
<link>${xmlEscape(link)}</link>
<guid isPermaLink="false">${xmlEscape(n.notice_id)}</guid>
<category>${xmlEscape(n.category)}</category>
<source url="${xmlEscape(origin)}">${xmlEscape(n.source.display_name)}</source>
<description>${xmlEscape(n.source.display_name)} · ${xmlEscape(n.category)}</description>
<pubDate>${pub}</pubDate>
</item>`;
  }).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>AICHIVE · 경북대학교 공지${xmlEscape(suffix)}</title>
<link>${xmlEscape(origin)}</link>
<description>경북대학교와 관련 기관의 공개 공지를 한 곳에서 모아봅니다.</description>
<language>ko</language>
<lastBuildDate>${lastBuild}</lastBuildDate>
<atom:link href="${xmlEscape(self)}" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>
`;
  return new Response(body, { headers: {
    "Content-Type": "application/rss+xml; charset=utf-8",
    "Cache-Control": "public, max-age=300, s-maxage=300",
  } });
}

export async function GET(request: Request): Promise<Response> {
  try {
    const config = authConfig(process.env);
    // Fresh, unauthenticated client: RSS must not inherit user cookies or sessions.
    const client = serverAuthClient(config, { getAll: () => [], setAll: () => undefined });
    const url = new URL(request.url);
    const source = url.searchParams.get("source") ?? undefined;
    const category = url.searchParams.get("category") ?? undefined;
    const q = url.searchParams.get("q") ?? undefined;
    const filters = { source, category, q };
    const first = await publicFeed(client, { ...filters, page: 1 });
    const notices = [...first.notices];
    if (first.has_more) {
      const second = await publicFeed(client, { ...filters, page: 2 });
      notices.push(...second.notices);
    }
    const suffix = source ? ` · ${source}` : category ? ` · ${category}` : "";
    return rss(config.origin, url.search, notices.slice(0, 100), suffix);
  } catch (error) {
    if (error instanceof NoticeError && error.code === "invalid_input") return denied("RSS_INVALID_FILTER", 400);
    return denied("RSS_UNAVAILABLE", 503);
  }
}
