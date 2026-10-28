# Task #65: Hourly notice collection and freshness

## Contract

- Issue: https://github.com/lgm645/aichive/issues/65
- Product requirement/decision: User approved hourly Actions collection, AICHIVE-only least-privilege storage, source success/failure visibility and a three-hour delay indication; SPEC D-12/D-13.
- Outcome: Reviewed hourly workflow reuses the bounded eleven-source collector; public feeds show honest source freshness without permitting web ingestion.
- Base commit: bc7cf135390750203e45799cc420516dd1ee5e97
- Dependencies: Existing collector role/migrations and source adapters; isolated memory/local PostgreSQL verification.
- Allowed modification areas: New forward collection-health migration and tests/auth/migration-hashes.json; scripts/collect-hourly.ts; .github/workflows/notice-hourly.yml; src/lib/db.ts and collection-errors.ts; src/sources/run.ts; src/notices/collection-health.ts; src/app/notices/collection-health.tsx, feed-view.tsx, sources/page.tsx, sources/[id]/page.tsx and notices.module.css; tests/scraper/**, tests/notices/** and tests/app/** scoped health tests; this task/evidence/ExecPlan and docs/development/NOTICE_HOURLY.md, MVP_RELEASE_CHECKS.md and docs/PROJECT_STATE.md capability snapshot.
- Forbidden modification areas: Existing migrations and hash entries; adapters/source URLs; Auth/Q&A/admin policy; notice_all; existing user/notice data; old one-shot workflows; legacy scrape.yml activation; #32/#35; dependency upgrades.
- Non-goals: Backfill, new notifications, arbitrary source requests, public write API, a new scheduler service.
- Acceptance criteria:
  - AC-1: Main-only :17 hourly and manual workflow, explicit enable/reviewed revision gate, no automatic failed-run retry, shared concurrency, bounded requests/pacing, DB readiness before any fetch; no db:init/web writer credential.
  - AC-2: Forward migration records source attempt and successful completion independently; failed/interrupted attempts retain last success; stale completions cannot overwrite a newer attempt. Collector-only bounded writes, anonymous/authenticated bounded public metadata reads, no private user data.
  - AC-3: Per-source success, failure, unknown and >=3-hour stale states render in feeds/source pages; missing health service never hides existing notices. User refresh only rereads saved data.
  - AC-4: Deterministic permissions, actual runner failures/partial success, schedule guards and UI boundary tests; pinned safe full verification and immutable prior SQL hashes.
  - AC-5: Reviewable provisioning/activation/shutdown/rollback instructions, pushed checkpoint and Draft PR with exact-head CI. Live activation is separately recorded, never inferred from code.
- Required verification: Node 24.11.1/npm 11.6.2; npm ci; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, telemetry off; focused tests then npm run verify. Synthetic local PostgreSQL when available; no live scraping in tests.
- Approval boundaries: User authorized implementation of the recommended operation. Final merge/deployment and live schema/credential/activation actions use a concrete reviewed release bundle; secret values stay in operator-controlled entry. No production tests or notice_all access.
- ExecPlan: ../../docs/exec-plans/65-hourly-notice-refresh.md
- Evidence: ../evidence/65-hourly-notice-refresh.md

## Checkpoint

- State: verified implementation; Draft PR review checkpoint
- Branch: feat/65-hourly-notice-refresh
- Last remote checkpoint SHA: 2f2ca5b5f73e8e9a12393be67720d668c387d728
- Last verified commit SHA: 2f2ca5b5f73e8e9a12393be67720d668c387d728 (source/test files match the final local verify; earlier 33ed659 Linux CI also passed)
- Last completed milestone: Final safe-memory verification passed 279/279 tests, typecheck, harness and build; PostgreSQL 17.11 health smoke passed; full-range self-review repair completed. Draft PR #66 and activation runbook are available.
- Next exact action: Confirm final metadata-head CI in PR #66, then obtain maintainer review and the concrete merge/deployment decision. Do not activate the schedule as part of CI verification.
- Blockers: none for implementation; collector credential is absent from the last operational record.
- Checks still required: Final-head CI, maintainer review and concrete activation checkpoint. Browser smoke is BLOCKED by the app's disabled local-browser setting; component SSR checks cover the health states and GET form. Update PROJECT_STATE at merge readiness to reflect merged code, without claiming activation.

## Implementation discoveries

- 2026-10-28: Existing role already scopes eleven sources and has connection limit one. Reuse its pool for health writes; do not open a second persistent connection.
- 2026-10-28: Existing one-shot runner is exact-main/attempt-one/diagnostic-default. Keep it unchanged and reuse its URL guard from a separate scheduled entry.
- 2026-10-28: Source IDs are opaque code-point-bounded identities. Health RPC calls now reuse the canonical validator, preserving astral Unicode, NFD, spaces, commas and percent characters exactly.
