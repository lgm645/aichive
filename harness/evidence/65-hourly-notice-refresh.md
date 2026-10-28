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

## Verification and review checkpoint — 2026-10-28 KST

- Subject: `33ed65959cb8dbb234f31e2207fe32bd443d57d4` plus the final source-ID validator repair and two regression tests (opaque Unicode IDs and actual FeedView rendering with missing health RPC). Documentation-only edits followed the run.
- PASS (exit 0): `npm run verify` in the same explicit memory environment above. Harness: 31 task contracts/52 boundary fixtures; typecheck passed; **279/279 tests passed**; optimized Next build compiled and generated 16/16 static pages. No real source fetches or hosted DB calls. AC-1–AC-4.
- FAIL / repaired environment limitation: preceding 277/277-test run reached build but Windows sandbox denied Turbopack's local `sharp` junction creation (OS error 5). The final safe-memory run was executed with approved local filesystem access and passed; no application change was made for that error.
- PASS (exit 0): isolated **PostgreSQL 17.11** container from cached `public.ecr.aws/supabase/postgres:17.11.0.004`, network `none`, no published ports, tmpfs data, synthetic Auth/Storage fixtures. Applied `db/schema.sql` and all **48** migrations, then SQL assertions for anon/authenticated metadata reads, denied raw reads/writes, collector success/failure/last-success preservation, stale-token rejection, paused-source denial, no DELETE or private Auth/subscription access. Result: `PG17_HEALTH_BOUNDARIES_PASS`. The temporary container was removed after checking its exact identity. This is real PostgreSQL, not hosted Supabase/PostgREST or pooler evidence. AC-2.
- PASS: actual React component SSR tests inspect stale/failure/unknown/unavailable/paused content, retained success time, visible problem counts, GET refresh/filter preservation, and continued feed rendering when the health RPC is missing. AC-3.
- BLOCKED: interactive browser/visual smoke. `cua.createBrowserTab` returned `Local browser use is disabled in Work settings`. No setting was changed. The synthetic local preview process was stopped; visual layout and hosted UI remain unverified.
- PASS: full-range self-review against remote main `bc7cf135390750203e45799cc420516dd1ee5e97`; allowed paths, runner/database/public-read boundaries, failure isolation, cleanup, activation defaults and prior migration hashes inspected. Found and repaired UTF-16-length validation drift by reusing the existing opaque ID validator; added preserved-ID and RPC-outage regressions. No remaining actionable code finding in this review. This is not an independent maintainer review.
- PASS: `git diff --check` and `npm run check:harness` after documentation updates. Only the new migration/hash is added; all 47 prior SQL files and hash entries, adapters/URLs, old workflows, notice_all and Auth/Q&A/admin implementation remain unchanged.
- PASS: first remote checkpoint confirmed at `33ed65959cb8dbb234f31e2207fe32bd443d57d4`; [Draft PR #66](https://github.com/lgm645/aichive/pull/66) attached. Its [Linux CI](https://github.com/lgm645/aichive/actions/runs/40642718045) and Vercel preview checks passed on that SHA. Final-head CI must be confirmed separately after the review repair checkpoint.
- NOT_RUN: production merge/release, hosted migration, collector LOGIN/password/Secret provisioning, ongoing source-permission attestation, enable flag, real collection or sustained hourly operation. The [activation runbook](../../docs/development/NOTICE_HOURLY.md) provides the concrete sequence and rollback; these are final operator/review steps, not implied by the tests. AC-5.

## Recovery checkpoint

- Confirmed remote implementation head: `2f2ca5b5f73e8e9a12393be67720d668c387d728`; its source/test files are the same files exercised by the final 279-test/typecheck/build run. The following checkpoint edits only these task/evidence records.
- PR #66's head and checks are authoritative for the final metadata snapshot. Await its exact-head quality result; do not treat the earlier 33ed659 run as evidence for a later SHA. No remaining source edits are planned before maintainer review.
- FAIL / repaired documentation: harness rejected the descriptive checkpoint State in 2f2ca5b/cdd40fb. Replaced it with the permitted `ready-for-review` value; no source/test change. This does not affect the observed 279-test/typecheck/build result, but those intermediate heads do not have a passing harness check.
