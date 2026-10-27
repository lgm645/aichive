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

## First CI and preview findings — 2026-10-27 KST
- Exact head 546263af440ab32c58c69ffd90be23addf41fd9b, run https://github.com/lgm645/aichive/actions/runs/40442284190.
- Harness: PASS. Typecheck: PASS. Unit tests: FAIL (251 PASS, 1 FAIL). The unchanged VM loader in tests/app/entry-flow.test.ts did not recognize the new ./terminal-feed import. Build was skipped because tests failed.
- Remediation: extended only the existing error-path test's isolated dependency stub (it continues to assert no internal error leaks), and corrected notice-wide metadata from misleading personal-only title.
- Vercel automatically created separate preview https://aichive-git-fix-60-terminal-notice-ui-aaa124.vercel.app/notices/all. Browser inspection reached a Vercel login protection screen; visual rendering remains NOT_VERIFIED. No change to production domain.
- Revised-head CI: PENDING. Independent review: NOT_RUN. No collector, DB, login or user data mutations.
