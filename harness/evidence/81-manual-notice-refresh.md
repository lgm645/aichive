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
