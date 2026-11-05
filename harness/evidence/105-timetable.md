# Timetable evidence

- recorded_at: 2026-11-05T15:15:00+09:00
- subject_commit: ca0360f4dffbc04c8843b0e382da0b47f2ab6610 plus the scoped uncommitted Issue 105 changes
- environment: Windows, Node 24.11.1, npm 11.6.2, no production database
- check: Source and supplied-input preflight
- result: PASS
- observed: Source robots disallows automated fetching. The user-supplied HTML contains 19 course rows for 2026 second semester. No real course batch was run.
- limitations: Coverage is partial. Runtime, persistence and UI checks are NOT_RUN until implementation.

## Initial private timetable checkpoint

- recorded_at: 2026-11-05T16:34:57+09:00
- subject_commit: f132b297bfcf84b2ac4e06161571648198ae40a4
- environment: Windows, Node 24.11.1, npm 11.6.2, PGlite memory and loopback synthetic provider
- check: npm run verify, explicit DB_DRIVER=pglite/PGLITE_DATA=memory://, DATABASE_URL unset, TEST_CONCURRENCY=2
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1 through AC-6
- observed: Harness 47 task contracts/52 fixtures, typecheck, 338 automated tests and production build passed. The original navigation expectation failed before its scoped update and passed on rerun.
- browser_observed: Actual Next production UI searched 자료구조 (10 sections), added a section's Monday/Wednesday meetings, saved and reopened after reload, warned on overlap, retained edits after injected 503 and successfully retried. A stale second tab received 409. A deliberately delayed reload disabled semester/save/add/remove and restored the latest saved courses after release. 1280/390/320px pages contained weekly scrolling without whole-page horizontal overflow. Exact /timetable login return was verified after its repair.
- http_observed: Expired synthetic sessions on /timetable and its API rotated Set-Cookie and returned private/no-store. Guest private GET returned 401 and cross-origin POST returned 403.
- review: Independent code review's four findings (proxy, reload race, malformed input, unknown-key status) were scored resolved. Documenter verified action-hover token and focus ring repairs and found no new design-system change.
- limitations: Browser provider was synthetic and SQL was PGlite, not hosted Supabase. Independent screenshot-file visual review and production provisioning are NOT_RUN. Root inspected inline browser screenshots. This receipt predates AC-7 expansion.

## School and Everytime filter expansion preflight

- recorded_at: 2026-11-05T16:34:57+09:00
- subject_commit: f132b297bfcf84b2ac4e06161571648198ae40a4 plus the scoped AC-7 uncommitted filter/catalog changes
- check: Explicit school-authorized operator collection, UI branch inspection, focused search/import/database checks and typecheck
- result: PASS
- observed: Everytime's 45 remaining expandable groups were opened, leaving zero folded groups and 532 visible nodes. All seven filter types and finite options were read. KNU's 20 top-level and six detailed-search branches were inspected. The operator collected 552 official hierarchy nodes and 502 membership query results with two-request maximum concurrency and 500ms start pacing. All 5,588 full section codes retain membership. Focused tests passed 14/14 and typecheck exited 0.
- limitations: Expanded UI/browser/full regression checks remain NOT_RUN at this receipt. Ratings and Everytime saved-count data are unavailable and their four sort choices are disabled. Competition uses explicitly labeled school enrollment/capacity.

## Final catalog and filter implementation

- recorded_at: 2026-11-06T02:10:00+09:00
- subject_commit: 89482989d18ad9c23b6e0eaf2db34d5eebd02474
- environment: Windows, Node 24.11.1, npm 11.6.2; explicit PGlite memory and loopback synthetic provider; no hosted/production credentials or database
- acceptance_criteria: AC-1 through AC-7
- check: Required local harness, typecheck, automated tests and production build
- command: DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL unset NEXT_TELEMETRY_DISABLED=1 TEST_CONCURRENCY=2 npm run verify; then identical-code npm run build outside the filesystem sandbox
- result: PASS for each required check after the environment-only build retry
- observed: Harness passed 47 contracts/52 dependency fixtures, typecheck passed, and all 347 tests passed with zero failures. The combined command exited 1 only at Turbopack junction creation (Windows access denied). The subsequent safe-environment elevated production build exited 0 without a code change. No scraper or production service ran.
- ci: PASS — [Harness quality run 42070076341](https://github.com/lgm645/aichive/actions/runs/42070076341) on this code SHA; install, harness, types, tests and build completed successfully on Linux.
- focused: PASS — 9 importer/search checks and typecheck after the final notes change. Independent review passed 8 focused filter tests and 1,244 memory-only finite-option assertions, covering 5 grades, 9 credits, 14 categories, 112 weekday/hour slots and all 552 hierarchy nodes. Stored snapshot has 20 roots and 5,588 unique full section codes, all with memberships. A replay of all 502 cached public membership queries published a valid temporary catalog.
- review: PASS — original four source findings resolved; expanded collector rejects successful-but-empty roots/malformed cache and incomplete publication. Independent memory-only reproduction now reports published=false/exitCode=1. Captured pointermove hit-testing and cancellation cleanup replace pointerenter-only painting. Search errors hide old rows and lock paging. Source detector returned [] and the documenter found no new design-system rule to record. Final receipt resolves the documenter's remaining evidence gap.
- browser_observed: PASS — actual Next production UI exposed seven filter panels. Four keyword modes, five active sorts and four explicitly unavailable sorts were inspected. The school path 대학/IT대학/컴퓨터학부 returns 39 sections including cross-listed membership. COME0331 returns seven distinct sections; COME0331-003 returns one. Multi-select cancel preserves page 2; apply and per-filter/all reset return to page 1. OR within multi-select and AND across dimensions were exercised. The time panel renders 112 cells; click and Space selection, Escape close and time reset worked, including a four-slot window returning 222 sections. No-match search displayed its recovery message.
- final_build_browser: PASS — school remarks display readable line breaks with white-space:pre-line and no visible source tags. A deliberate local server interruption shows the search error, hides previous rows and disables both page buttons; after restart, retry restores the seven matching sections. Synthetic login returns exactly to /timetable. Three courses/nine credits save and reappear after reload, including all Monday/Wednesday meetings. Inline screenshots and DOM measurements at 1280/390/320px show contained weekly/time/table scrolling without whole-page horizontal overflow. Temporary viewport overrides were reset.
- http_observed: PASS — expired synthetic sessions on /timetable and /timetable/api rotate Set-Cookie and return private/no-store; guest private read is 401 and cross-origin write is 403.
- scope_review: PASS — full origin/main...89482989 range stays within the contract; only one additive migration/hash entry, no existing migration edits, notice/feed changes, Q&A attachment changes, production access or raw response/log/secret commits.
- limitations: NOT_RUN — hosted Supabase, production migration/deployment and physical/synthesized touch drag (not supported by the available browser-control API). Independent screenshot-file visual review is NOT_RUN; root inspected inline captures, so no screenshot artifact is claimed. Snapshot enrollment/capacity is dated data, not a live registration feed. Q&A attachment/public sharing remain outside this slice. The following documentation-only commit is not this tested code SHA; final PR-head CI is checked separately.
