# Evidence #60 — AICHIVE terminal notice UI

## Baseline and scope
- Date: 2026-10-27 KST.
- Main base: 799c2d385cab57317c62e6e17ad1bd1164f4b859.
- Issue: https://github.com/lgm645/aichive/issues/60.
- Reference: https://notice-all-h7ls.vercel.app/ (legacy KNU terminal); AICHIVE public UI: https://aichive-eight.vercel.app/notices/all.
- Visual comparison observed: black KNU·TERM masthead, teal counters, command-line search, compact source/category/date/title table, mobile responsive layout in reference; AICHIVE used large stacked cards.
- Local notice design stylesheet already present in src/app/designs.css and scoped to data-design=datatable. The older notice_all repository is neither modified nor needed as a writable dependency.

## Implementation checkpoint
- Branch: fix/60-terminal-notice-ui.
- Imported existing terminal CSS only under src/app/notices/layout.tsx and scoped AICHIVE overrides.
- New terminal feed presentational components for headings, paginated stats, accessible five-column table, and previous/next controls.
- Search remains a GET form, using existing source/category/q fields and read RPCs. Detail, source, original link, filters, subscription and authentication logic remain unchanged.
- Page-scoped row/category counts are honest. The public notice DTO has no total-results count or views count, so neither metric is fabricated; data is still server-rendered from the existing Supabase client.
- Added tests/app/notice-terminal.test.ts for rendered links, KST dates, accessible headings/columns, safe external links, pagination filter preservation, and terminal style integration.
- Current deployed website: UNCHANGED. No live database fetch or write is required by this UI branch.

## Verification and boundaries
- At this checkpoint: source changes committed; npm run check:harness, npm run typecheck, npm test, npm run build, PR checks, and fresh code review are NOT_RUN.
- GitHub issue #32 and PR #35 deferred; prior draft PR #59 remains separate.
- Existing repository notice_all, database schema, RLS, stored notices, user accounts, collection jobs, and production deployment remain unchanged.
- Before ready/merge: verify exact-head CI, no hydration or CSS regression, keyboard focus/responsive table and navigation against a preview if one is independently available; preserve the user's deploy approval boundary.
