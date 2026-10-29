# Evidence #81: Manual notice collection

## Preflight — 2026-10-29 KST

- subject_commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17
- result: PASS
- observed: Local and remote main matched; worktree clean before creating feat/81-manual-notice-refresh. Prior #78 records remain on its pushed branch/PR80. Existing source, DB, Auth and workflow boundaries inspected; no hosted state changed.
- observed: Official PostgreSQL locking and Supabase RLS/function grant documentation read. Supabase changelog.md fetch rejected by web tool due unsupported text/markdown; no breaking change inferred from that failed read.
- limitations: Implementation and new runtime behavior NOT_RUN.

## Foundation milestone — base plus scoped uncommitted diff

- subject_commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17 plus #81 source/host admission, scoped driver, bounded fetch, hourly lifecycle and focused tests.
- check: node --import tsx --test --test-concurrency=1 tests/notices/manual-collection.test.ts tests/notices/collection-health.test.ts
- environment: Windows Node24.11.1; explicit PGlite memory; no DATABASE_URL or live requests.
- result: PASS; exit_code:0; seven tests passed.
- observed: Shared in-flight/recent source denial, old-token write refusal, preserved prior success, inherited notice-only role denial of Auth reads, host10s reservation, role/config/input/URL/body/retry limits passed.
- limitations: Memory SQL model only; actual cross-process PostgreSQL contention, web route/UI and full regression checks remain NOT_RUN.

## Route/UI milestone — 2026-10-29 KST

- subject_commit: 044737dda01305c33cdfdca0cc9becb7d5f255f0 plus scoped route/UI, final forward migration/hash, updated integration assertions and test stubs.
- environment: Windows Node24.11.1/npm11.6.2; explicit memory DB; isolated PostgreSQL on loopback for dedicated checks; synthetic upstream only.
- check: npm run verify with safe environment from WORKFLOW.
- result: PASS; exit_code:0; harness, typecheck,299 tests and Next production build passed.
- observed: Initial full run failed two VM dependency-stub tests after adding the new component; adding the explicit dependencies repaired the harness. No live school requests or hosted changes occurred.
- check: Actual local tests/notices/integration/manual-refresh.ts.
- result: FAIL; fixture cleanup fault (infinite timestamp serialized as Date); connection was explicitly stopped and four owned synthetic accounts recovered. A second attempt observed eight-connection single admission, immediate skip/real fetch after5s, changed-title persistence with preserved first_seen and failure preserving last success, then cleanup failed at the same timestamp binding. Test repair uses text input for timestamp cast and guarantees nested fixture cleanup. Final rerun pending.
- limitations: Final changed-source verify, complete actual SQL/HTTP/browser acceptance and independent review NOT_RUN at this milestone.

## Actual database, HTTP and browser observations

- subject_commit: a1ccde90f3d3ddd7aa61faa81480b87e15049d75 plus corrected new RPC volatility/hash and scoped integration-test repairs.
- environment: Owned fresh issue28 local Supabase,50 forward migrations plus bootstrap; generated accounts only; localhost13100 production build; all external first-list responses replaced with synthetic fixtures.
- check: manual-refresh.ts, provider.ts, manual-refresh-http.ts and existing http.ts using guarded child environments.
- result: PASS; each exit_code:0. Manual SQL4 groups, provider10, manual HTTP6 and legacy HTTP7 groups passed; owned fixture cleanup completed.
- observed: Eight actual PostgreSQL connections admitted exactly one source attempt. Immediate second account skipped without network; after5s collection updated content while preserving first_seen. Auth/subscription reads denied to writer. Account-scoped source RPC worked through real PostgREST after removing STABLE: require_account intentionally performs idempotent account checks and PostgREST correctly rejected its earlier read-only transaction (25006). Memory checks had not exposed that issue.
- observed: HTTP guest/origin/forged URL-owner/malformed/oversize/MIME denials made zero source requests; GET and page reads did not collect; own subscriptions stayed isolated; all11 known URLs/adapters persisted; partial and total failures retained notices and last successful observation. Initial HTTP cleanup double-serialized JSON; forcing text-to-jsonb input repaired it, and rerun passed.
- check: Supported Computer Use on local synthetic account: explicit button, visible saved notice, selected source/search/page retained, failed response with saved row and disabled five-second countdown.
- result: PASS. Screenshots kept outside Git: AICHIVE_5초_공지수집_성공.jpg and AICHIVE_5초_실패시_기존공지유지.jpg.
- check: Pinned CLI db advisors --local --type security --level warn; result: PASS; exit_code:0; observed "No issues found". No hosted project selected.
- limitations: Final subsequent Retry-After recheck and portable-runner source need final-build verification. Independent reviewer and hosted rollout remain NOT_RUN.

## Final source checkpoint eedc849

- subject_commit: eedc849ba9bd9e013726d95cd0dfac2317721583
- check: Safe npm run verify; npm run test:notices:local -- manual-refresh; separate manual-serve then manual-refresh-http, with AUTH_TEST_STACK=issue28-bdedc1f38d30 and AUTH_TEST_APP_ORIGIN=http://localhost:13100.
- result: PASS; exit_code:0 for full verify and both test suites;300 tests/build passed. Tracked server started successfully with a bounded synthetic preload. Actual SQL admission4 groups and manual HTTP6 groups passed with cleanup.
- observed: Late shared Retry-After recheck covered in memory; server-scoped queries and approved routes retained actual persistence. No hosted mutations or live scraping.
- check: Final full-range self-review versus origin/main, acceptance and forbidden boundaries.
- result: PASS for inspected boundaries; found and repaired ambiguous UI when a skipped shared attempt failed or health was missing. Six new focused UI tests observed PASS; final changed-source verify/browser still pending. No independent review is claimed.
