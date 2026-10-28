# Evidence #65: Hourly notice collection and freshness

## Preflight — 2026-10-28 KST

- Subject: bc7cf135390750203e45799cc420516dd1ee5e97.
- PASS: Remote main confirmed through GitHub; new isolated worktree/branch preserves the five pre-existing local modifications.
- PASS: Node 24.11.1 / npm 11.6.2 observed; code-only read of current collector, database boundaries and prior operation records.
- NOT_RUN: Live collection, hosted mutation, credential setup, release activation.

## First implementation checks — 2026-10-28 KST

- Subject: base bc7cf135390750203e45799cc420516dd1ee5e97 plus the uncommitted Issue #65 implementation (new hourly runner/workflow, health migration/RPC, lifecycle hooks, UI and tests).
- Environment: Windows, Node 24.11.1, npm 11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL removed, NEXT_TELEMETRY_DISABLED=1, TEST_CONCURRENCY=2.
- PASS: `npm ci --ignore-scripts --no-audit --no-fund`; no dependency changes.
- PASS: focused health SQL/DTO, collector lifecycle/guards and UI checks, 9/9 after replacing a PGlite-only session-authorization reset with `set role` / `reset role` in the test. Typecheck passed.
- FAIL: first `npm run verify` passed harness/typecheck and 276/277 tests, but the existing feed-failure VM test rejected its new health module import. Added the missing dependency stubs; the failure occurred before any page execution. Build did not run because tests failed.
- NOT_RUN: hosted schema/credentials, real scraping, activation. All collection tests use synthetic fixtures.
- Pending: full verification after the VM fixture repair, isolated PostgreSQL/browser checks and reviewed remote checkpoint.
