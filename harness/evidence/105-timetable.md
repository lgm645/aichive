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
