# Final campus-feed browser round

- Recorded: 2026-10-31 KST. Subject: `514acbbc072a878369b81e4b63ff3b3a6c2e7811`; application/preview/test source still identical to implementation `79e0d40a66134c4d524902aaf4a6f58091096683`.
- CUA in-app browser, loopback-only synthetic preview. No production provider/DB, real scraping or data mutation. The user's earlier local-browser setting denial no longer reproduced in this round; no agent settings/cache change was made. Restarting the terminated preview in the permitted host execution environment resolved the subsequent local connection failure.
- Acceptance images are the 23 JPEGs directly in this directory. Each `*-top.jpg` shows the document top; `*-lower`, filters, detail-body/controls/form and focus are deliberately scrolled viewport frames. No image editing/resizing/re-encoding was performed after capture.

## Capture geometry

| Requested viewport | Document client width | JPEG viewport frame |
| --- | --- | --- |
| 1024 × 844 | 1009 | 1009 × 832 |
| 390 × 844 | 375 | 375 × 811 |
| 341 × 844 | 326 | 326 × 808 |
| 320 × 844 | 305 | 305 × 805 |

The viewport API's `fullPage:false` frames include the scrollbar and both content insets. Their width and height are consistent with proportional scaling of the entire viewport (e.g. 390 × 844 → 375 × 811). `layout.json` records before/after DOM bounds for all eight top list captures: stable client/body widths, main padding 24px on PC and 16px on mobile, search/count bounds inside the content, SUIT loaded and `fontStatus=loaded`. No measured main descendant protrudes past the document right boundary. The 341px Q&A is now a settled-font capture.

`diagnostic/` is **not acceptance evidence**. It retains the reproduced full-page capture discrepancy for comparison: at requested390, a full-page call was followed by document clientWidth390 and search-button right≈374 while the returned JPEG was only375px wide. Its right inset is visibly absent. The normal viewport frame retains the scrollbar and inset. This is why earlier full-page captures remain provisional and no source padding patch was made. The exact backend cause is not established.

## Observed interactions

- Notice native disclosure, source select, category field and GET submit at320: starting with `q=장학&page=2`, selecting the campus source and 장학 yields `q=장학&source=demo-campus&category=장학`; page is removed, selected values remain visible and one matching synthetic result is rendered. Expanded fields and submitted state both fit.
- Q&A category → search → detail: selecting 수업·수강, searching 파이썬 retains `category=courses`, shows the matching question and opens `/qna/demo-course`. The preview intentionally resolves every detail ID to its single scholarship fixture; this navigation is not evidence of real per-ID data retrieval or live session persistence.
- Long detail at320: complete heading, unspaced URL, preserved line breaks, post-answer editing lock, answer sorting, separate helpfulness/currentness controls, expanded currentness choices and answer form fit. No evaluation, acceptance or answer POST was submitted. The form capture shows the existing form only; authenticated behavior remains covered separately by source/SSR tests.
- Actual missing-query search shows `조건에 맞는 질문이 없습니다.`; Tab from search focuses the BUTTON with a visible solid outline and its right edge inside the content boundary.
- Notice/Q&A dark frames use the existing preview's theme override, not OS setting changes. Browser error/warning log at the final query was empty; this is a bounded sample, not all-route console coverage.
- Temporary viewport override was reset after checks.

Machine-readable observations: [layout.json](layout.json), [interactions.json](interactions.json). Independent final disposition: [review report](../../../../harness/evidence/85-campus-feed-review.md). Prior failures/partial rounds are preserved in [the parent manifest](../README.md) and [task evidence](../../../../harness/evidence/85-campus-feed.md).
