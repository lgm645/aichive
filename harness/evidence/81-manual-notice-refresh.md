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
