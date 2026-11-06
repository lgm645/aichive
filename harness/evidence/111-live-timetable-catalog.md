# Live timetable catalog evidence

- subject_commit: 490b9b335860ecc141413a66c3cf24ba29b73787
- check: Clean branch/remote and feature boundary preflight
- result: PASS
- observed: Local worktree was clean and remote main matched the released documentation head. Runtime catalog imports committed JSON; search has no upstream refresh. WeeklyGrid chooses all seven days for any weekend meeting. Existing importer, exact classification collector, owner persistence and snapshot fingerprint boundaries were inspected.
- limitations: New implementation and refresh behavior are NOT_RUN.

## Source contract and day/query milestone

- subject_commit: 490b9b335860ecc141413a66c3cf24ba29b73787 plus visible-days/school-query working diff
- result: PASS
- observed: The official linked bootloader → runtime → config → global i18n function led to the public screen XML. Its searchParamInput confirms college/department and area/special parameters. One correctly coded global query returned5,588 rows. Earlier direct XML path returned404; an exploratory query used an incorrect semester code and returned empty, then the verified importer code produced the valid result. No empty/failed exploration was published.
- command: node --import tsx --test tests/timetable/visible-days.test.ts
- observed_tests: 2/2 pass: default/Sunday-only/Saturday day columns with unchanged source meetings, and bounded valid school recipes across every configured classification node.
- limitations: Shared storage, publisher authorization, freshness/failure concurrency and browser integration remain NOT_RUN. No production changes occurred.

## Implementation checkpoint

- subject_commit: 49521658ca1f9a0a2f2549cef353eb145d3651d1
- result: PASS
- command: `npm run verify` with Node 24.11.1, npm 11.6.2, `DB_DRIVER=pglite`, `PGLITE_DATA=memory://` and no database URL
- observed: Harness, typecheck, 359/359 tests and production build passed locally. GitHub's Harness, types, tests, build check and Vercel preview succeeded at this head.
- command: Local production build plus isolated memory Postgres and deterministic school adapter over loopback
- observed: HTTP/SSR integration covered default weekday and selected Saturday layouts, no Sunday column, one-minute reuse, a changed school room in search, selected courses and saved reopening, two differently dated Q&A copies, and previous data with unchanged success timestamp after a failed refresh. A separate memory publish accepted all 5,588 previously captured public sections in a 2.93 MB normalized payload. No school requests or hosted databases were used for these runs.
- limitations: Local browser automation was blocked by Work settings. Source review found search resynchronization, paging return, long peer status, incomplete full response handling and Sunday attachment details to fix. The documenter reviewed this as an ordinary extension with no required design-system edits.

## First review corrections

- subject_commit: 9b6d2a41a1803ed847cfaaddf4f9f46198be018d
- result: PASS
- observed: Six focused tests, typecheck, harness and build passed. Local HTTP/SSR covered the same integration flow and verified that a frozen Sunday meeting appears in the details without adding a Sunday grid column. The source reviewer resolved pagination, saved selection refresh, peer wait status and Sunday details.
- limitations: The review retained a finding on identical partial responses. The next code revision confirms removals with separate department queries. Live browser interaction remains unobserved.

## Department confirmation review

- subject_commit: 77d422596a34fd42e249d980ac78d3d672575f2d
- result: PASS
- command: `node --import tsx --test tests/timetable/live-refresh.test.ts tests/timetable/visible-days.test.ts`
- observed: Five focused tests passed. Two identical incomplete full lists could not remove a section still listed by the official department query. The source reviewer confirmed closure of the remaining finding. Earlier HTTP/SSR verification covers the unchanged successful and failed lookup flows.
- limitations: No independent total is available from the school. An omission common to the full lists and the relevant department result remains undetectable. Live client interaction was BLOCKED by Work settings and production rollout has not occurred.
