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
- Approval boundaries: User authorized implementation, then explicitly approved PR merge, AICHIVE deployment/DB application and hourly activation on 2026-10-28. User completed the hidden password/Actions Secret entry. Routine authorized release reads are separate from tests; no notice_all access or real user-data test writes. New-source expansion was clarified but no new source was requested or added.
- ExecPlan: ../../docs/exec-plans/65-hourly-notice-refresh.md
- Evidence: ../evidence/65-hourly-notice-refresh.md

## Checkpoint

- State: complete
- Branch: feat/65-hourly-notice-refresh
- Last remote checkpoint SHA: 98cc7f0b290742de33e537b729ac5fee79b32f62 (release receipt); collector pin 73cd9361da69c1f1c707b6d5053952279734967c
- Last verified commit SHA: 73cd9361da69c1f1c707b6d5053952279734967c (main CI and Vercel passed; PR 296ab01 CI also passed)
- Last completed milestone: PR #66 merged/deployed; hosted migration and diagnostic passed. Hourly collection enabled at the reviewed pin; first live run succeeded on 11/11 sources, added 16 notices (190 total), and public HTTP freshness checks passed.
- Next exact action: Confirm the release-record follow-up's final-head CI/merge; keep the working collector pin unchanged. Subsequent operations may observe normal cron runs without dispatching duplicate live batches.
- Blockers: none for initial operation.
- Checks still required: Final metadata-head CI/merge is tracked by the follow-up PR. Initial deployment/collection acceptance is complete. Browser visual smoke remains unavailable under the app's local-browser setting. Two later cron-triggered executions are needed before claiming sustained schedule observation; no such reliability claim is made by initial acceptance.

## Implementation discoveries

- 2026-10-28: Existing role already scopes eleven sources and has connection limit one. Reuse its pool for health writes; do not open a second persistent connection.
- 2026-10-28: Existing one-shot runner is exact-main/attempt-one/diagnostic-default. Keep it unchanged and reuse its URL guard from a separate scheduled entry.
- 2026-10-28: Source IDs are opaque code-point-bounded identities. Health RPC calls now reuse the canonical validator, preserving astral Unicode, NFD, spaces, commas and percent characters exactly.
- 2026-10-28: Supabase apply_migration assigned hosted version 20261028064035. Align only this task's new health SQL filename/hash key to that observed version, following the prior Task #55 deployment precedent. Its SQL bytes/hash and all 47 pre-task migrations/hash entries remain unchanged; do not rerun the migration.
