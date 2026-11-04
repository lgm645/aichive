---
version: 1
slug: "src-app-notices"
primary_target: "src/app/notices"
related_targets: ["src/app/qna","src/app/account","src/app/auth"]
---

# Campus feed for notices and Q&A

Mode: Operate for notice/Q&A search and author controls; Read for Q&A prose. Current scope is [Task #85](../../harness/tasks/85-campus-feed.md). Existing services, DTOs and policies remain authoritative. On 2026-10-31 the user explicitly selected proposal 2, 캠퍼스 피드, from the five interactive proposals. This replaces the earlier Task #71 presentation direction for these surfaces.

## Direction contract

THESIS: Make school updates and community questions comfortable to read in one centered stream, with visible navigation and search on both phone and desktop.

OWN-WORLD: A familiar campus community feed: a 760px reading column, self-hosted SUIT, complete Korean titles, two-line question excerpts and a distinct answer-count column. White #ffffff, ink #202124 and KNU red #c8102e are the only three base colors. Light/dark swap paper/ink roles; small text never places red on ink. Use plain reading surfaces, horizontal rules, a rounded joined search field and compact category pills. No decorative cards, invented social counters, images, notification features or rankings.

STORY: Identify the current area, search or filter, scan full titles, open detail/original. Authors find their own controls beside their content; operators see current state before a consequential action.

FIRST VIEWPORT: Shared brand and visible top navigation, section destinations, current heading and search. Eligible Q&A members see the existing question-writing entry near the heading; other access states retain their existing guidance. Category links preserve the query and reset page; a submitted search preserves its category. Question title/excerpt and answer count share a row. Notice source/category filters, manual refresh and collection health remain the existing controls, using compact type and disclosure rather than a new service. Signature interaction: pick a question category, search within it, then open the complete question and unchanged answer controls. Notices keep direct original-title links.

FORM: User-selected proposal 2, campus feed. The approved interactive proposal and its desktop/mobile captures are the comparison reference; no image comp is required for these task-oriented screens. Preserve product truth and current service gates, adapt the chosen composition directly, and do not reopen concept selection. Existing SUIT is retained for complete Korean coverage.

Routing provenance: `reference/new-work.md` exempts a local extension or precisely specified request from a new concept tournament. The user explicitly selected the existing proposal 2 after reviewing five alternatives. Apply that direction to the current application and preserve existing service/native-form contracts; do not reopen the choice or substitute the old charcoal-only direction. No random seed, new QUALITY BAR tournament or raster comp was generated. Current source and this selected-direction contract are implementation authority; previous proposal captures are comparison references only.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Proof uses existing metadata or clearly labeled synthetic development fixtures. No new totals, credentials, live writes, API permissions or raster assets are introduced.

## Phone-first refinement

[Task #97](../../harness/tasks/97-mobile-board-layout.md) adapts the supplied mobile Everytime and Knowledge iN screens. Use compact notice rows and keep the collection status and refresh tools together in a disclosure. On Q&A, show the six fields together, place the answer count below each question's excerpt and put the composer above the answer list. On phones, float eligible writing actions within the safe area. On my page, follow the identity row with three icon shortcuts, then group community destinations and account settings in plain lists. Retain the existing AICHIVE palette, type, data and permissions.

[Task #99](../../harness/tasks/99-review-cohort-select.md) applies the reviewed accent and account mockups. Active notice tabs use an accent underline, and applied notice filters stay visible on the collapsed disclosure. Active question fields use the accent outline and underline. The profile card brings forward the applicable verification action. Device push uses a switch and the two notification types use independent checkboxes. The verification review uses breadcrumbs, a required cohort select and a confirmation before revocation.
