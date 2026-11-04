import { fetchNoticePages } from "../list-pagination";
import type { CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import type { NoticeItem, SourceAdapter, SourceConfig } from "../../lib/types";
import { cleanText, isStandaloneDate, normDate, parseIntSafe, resolveUrl, toKstIso } from "../../lib/normalize";

// ── KOSAF 어댑터 ──────────────────────────────────────────────────
// 대상: 한국장학재단(kosaf). www.kosaf.go.kr/ko/notice.do
// 제목 a 의 href 안 seqNo 가 글 ID. 날짜 td.day(YYYY.MM.DD), 조회 td.search.

function parseRow($: CheerioAPI, tr: AnyNode, source: SourceConfig): NoticeItem | null {
  const $tr = $(tr);
  const $a = $tr.find('a[href*="seqNo="]').first();
  if ($a.length === 0) return null;
  const href = $a.attr("href") ?? "";
  const seqNo = /seqNo=(\d+)/.exec(href)?.[1];
  if (!seqNo) return null;
  const title = cleanText($a.text());
  if (!title) return null;

  let dateText = cleanText($tr.find("td.day").first().text());
  if (!isStandaloneDate(dateText)) {
    dateText = "";
    const titleCell = $a.closest("td").get(0);
    $tr.find("td").each((_, td) => {
      const t = cleanText($(td).text());
      if (!dateText && td !== titleCell && isStandaloneDate(t)) dateText = t;
    });
  }
  const views = parseIntSafe($tr.find("td.search").first().text());

  return {
    sourceId: source.id,
    sourceName: source.name,
    category: source.category,
    title,
    url: resolveUrl(href, source.listUrl),
    author: null,
    publishedAt: toKstIso(dateText),
    publishedDate: normDate(dateText),
    hasAttachment: false,
    isFixed: false,
    views,
    externalId: seqNo,
  };
}

export const kosafAdapter: SourceAdapter = {
  platform: "kosaf",
  fetchList: (source, ctx) => fetchNoticePages(source, ctx, "table tbody tr", parseRow),
};
