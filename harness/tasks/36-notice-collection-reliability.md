# Task #36: Notice collection reliability P0/P1

## Contract

- Issue: https://github.com/lgm645/aichive/issues/36
- Product requirement/decision: User-approved limited maintenance; preserve [SPEC D-12/D-13](../../docs/product/SPEC.md) and [notice operations](../../docs/development/NOTICE_FEED.md).
- Outcome: Configuration fails safely before connecting; scheduled collection checks readiness without DDL; source/run failures are observable without changing production configuration.
- Base commit: f77815f1777e5afad14dd121a6a9eb075dc366cb
- Dependencies: Existing 11 sources/5 adapters and schema/registrations; no dependency version changes.
- Allowed modification areas: Exactly the files listed below (no directory-wide allowance).
- Forbidden modification areas: Everything outside the allowlist; especially all supabase/migrations/001–044 equivalents and tests/auth/migration-hashes.json, db/schema.sql, source config/registry/adapters, Auth/RLS/capability/Stage A, Issue32 records, package-lock.json and dependency versions.
- Non-goals: Secret diagnosis/change, actual PostgreSQL/production/notice_all/Storage access, live scraping or --dry network verification, robots bypass, new targets/forced activation, backfill, new migration, admin security, deployment or merge.
- Acceptance criteria:
  - AC-1: T1 — Empty explicit PostgreSQL URL, malformed URL and unsupported protocol reject before driver/socket creation; explicit PGlite memory and legacy local defaults work.
  - AC-2: T2 — Raw exceptions containing synthetic credentials/URLs/tokens never reach CLI output, Actions summaries/annotations, HTTP retry logs or refresh responses. Failures use fixed safe codes.
  - AC-3: T3 — Malformed source arguments, unknown IDs, disabled/unregistered/paused/retired sources cannot fetch; zero eligible targets returns no_targets without metadata writes.
  - AC-4: T4 — Explicit source statuses count empty-message errors; all-success, partial, total/single failure and zero targets have accurate nonzero/zero exits and per-source Actions summaries. Auxiliary failures remain visible.
  - AC-5: T5 — Read-only readiness distinguishes ready/missing/incomplete notice schema, metadata and registration. PostgreSQL never falls back to an unregistered legacy deployment; scheduled collection never calls DDL, including ensureMeta. No auto-initialization/migration hides failure.
  - AC-6: T6 — Stable IDs, dedup/upsert, first_seen_at, KST publication dates, links/RSS, lifecycle/registration, subscriptions/history and authorization boundaries remain intact.
  - AC-7: T7 — Manual claim contention and failure cooldown remain effective; last_refresh is an attempt/cooldown marker, never proof of successful collection. Manual API and scheduled CLI expose explicit outcome; no new success timestamp overwrites that meaning.
  - AC-8: T8 — All 11 existing sources and 5 adapters parse existing or synthetic HTML offline; no real upstream requests.
  - AC-9: Harness/typecheck/full tests/build, Notice regression, exact file scope and 44 migration byte/hash preservation PASS; final Draft PR head CI observed. Real environment checks and independent re-review remain separate gates.
- Required verification: Node 24.11.1/npm 11.6.2; npm ci; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL empty, NEXT_TELEMETRY_DISABLED=1; npm run check:harness, npm run typecheck, npm test, npm run build; focused tests/scraper/*.test.ts; whole origin/main...HEAD scope/hash inspection and final-head GitHub CI. No collection workflow dispatch.
- Approval boundaries: User approved code/docs/tests/new Issue/Draft PR. Stop before any forbidden operation or scope/architecture expansion; independent Reviewer and separate merge authorization are still required. Do not change #32/#35 deferral state.
- ExecPlan: [execution plan](../../docs/exec-plans/36-notice-collection-reliability.md)
- Evidence: ../evidence/36-notice-collection-reliability.md

### Exact file allowlist

1. `.github/workflows/scrape.yml`
2. `package.json` (scripts only)
3. `src/lib/collection-errors.ts`
4. `src/lib/db-config.ts`
5. `src/lib/db.ts`
6. `src/lib/http.ts` (safe retry logging only)
7. `src/sources/run.ts`
8. `src/scraper/cli.ts`
9. `src/scraper/scrape.ts`
10. `src/scraper/db-check.ts`
11. `src/scraper/db-init.ts`
12. `src/app/api/refresh/route.ts`
13. `src/app/components/RefreshButton.tsx`
14. `tests/scraper/configuration.test.ts`
15. `tests/scraper/reliability.test.ts`
16. `tests/scraper/fixtures.ts`
17. `tests/scraper/cli-fixture.ts`
18. `tests/scraper/refresh.test.ts`
19. `docs/development/NOTICE_COLLECTION.md`
20. `docs/development/NOTICE_FEED.md` (collector readiness/operations cross-reference)
21. `harness/tasks/36-notice-collection-reliability.md`
22. `harness/evidence/36-notice-collection-reliability.md`
23. `docs/exec-plans/36-notice-collection-reliability.md`

### F-01 follow-up contract (2026-10-20)

The user supplied independent review result `INDEPENDENT_REVIEW_NEEDS_FIX`: Medium, merge-blocking F-01 at f324989597fa57f2ec0752b0eddc89d62c5be223. All sources can fail while date repair changes existing notices; API cache invalidation and the button's screen refresh currently omit that path. Prior CI success does not resolve this finding. This is a supplied read-only review, not a GitHub APPROVED review.

Only these existing paths may change in this follow-up: `src/app/api/refresh/route.ts`, `src/app/components/RefreshButton.tsx`, `tests/scraper/refresh.test.ts`, this Task, the linked Evidence, the linked ExecPlan, and `docs/development/NOTICE_COLLECTION.md`. The original 23-file PR allowance is not expanded. No new files, dependencies, source/adapters, migrations or operations are authorized.

- F01-T1: All sources fail with positive repairedDates: invalidate notices, retain failed/503/ok:false, exact counts/results and cooldown.
- F01-T2: All sources fail with zero repairs: no unnecessary invalidation, failed/503 and cooldown unchanged.
- F01-T3: Repairs plus invalidation exception: record CACHE_REFRESH_FAILED, preserve failed/503, source results, repair counts and cooldown. A successful source plus cache failure still yields partial_failure/207.
- F01-T4: Exercise the actual button handler with 503/positive repairs: request screen refresh, retain collection-failure wording and show repairs. Cache failure must not promise screen freshness. Disclose any UI test limits.
- F01-T5: Retain 200/207/503/429 semantics, concurrent single claim, cooldown and safe input/error presentation. Re-run T1–T8, full safe verification, scope/hash checks and final-head CI.

Final finding disposition belongs to independent re-review. Keep PR37 Draft and Issue36 OPEN; no ready/merge, actual DB/Secret access, live collection or #32/#35 changes.

## Checkpoint

- State: ready-for-review
- Branch: fix/36-notice-collection-reliability
- Last remote checkpoint SHA: 652502ff8081cc48befc8cb46dbfa936768e48d3 (F-01 correction; confirmed remote; Draft PR37)
- Last verified commit SHA: 652502ff8081cc48befc8cb46dbfa936768e48d3 (F01-T1–T5/T1–T8, full 207 tests, Build and CI111 PASS; Harness/Typecheck PASS)
- Last completed milestone: F-01 reproduced before correction and the minimal API/button change verified; exactly 7 follow-up/23 total PR files and 44 migration hashes preserved. Actual component handler/render assertions pass with doubles; browser DOM/lifecycle and live cache propagation remain NOT_RUN.
- Next exact action: Confirm this Task/Evidence-only commit's final-head CI and publish its exact SHA/receipt on PR37 and Issue36, then STOP. Independent Reviewer rechecks F-01 against the final head, supplied finding and linked evidence; keep Draft and Issue OPEN.
- Blockers: No implementation blocker. Actual Secret/config scope and live DB/parser health remain unknown and unauthorized to inspect.
- Checks still required: Final evidence-head CI receipt in PR37/Issue36 (the commit cannot contain its own SHA); independent re-review and separate merge approval. Real PostgreSQL/Secret scope/live collection remain NOT_RUN.

## Implementation discoveries

- 2026-10-19: Remote main matches expected f77815f; clean starting branch #32 at 1a1ecd727cf1ce689ab735313fcb252008544af6 is preserved. Open Issues27/29/32 and PR35 inspected; no overlapping collection task. PR35 remains open/unmerged with its existing deferred record.
- 2026-10-19: Run39249266124 shows npm ci success, db:init failure and skipped scrape. Empty DATABASE_URL is a user-supplied independent diagnostic fact; actual value/Secrets were not retrieved. Source parsers and actual PostgreSQL remain unverified.
- 2026-10-19: run.ts treats error truthiness as failure, explicit source selection bypasses enabled, and catches auxiliary writes silently. ensureMeta executes runtime DDL; activeCollectorIds allows a legacy fallback when the normalized registry is absent.
- 2026-10-19: No separate historical T1–T8 definition exists in tracked notice records. AC-1–AC-8 explicitly bind those labels to the concrete checks requested in this task; they do not claim historical execution.
- 2026-10-19: scripts/test.mjs already recursively discovers tests; no test-discovery or dependency change is needed. The local pinned Node/npm are available.
- 2026-10-20: Full Windows suite at TEST_CONCURRENCY=1 passed all 202 tests, including the previously interrupted Notice request tests and T1–T8. No runtime/dependency change was made. Build succeeded with normal workspace permissions after sandbox junction denial. CI109 passed install/Harness/types/tests/build at the exact code SHA.
- 2026-10-20 F-01: Prior CI110 success did not cover the repaired-dates/all-source-failure gap. New tests failed before the runtime correction (missing invalidation, missing safe cache error and missing button refresh), then passed after it. Full Windows suite now passes 207/207 and CI111 passes at the correction SHA. A cache exception retains failed/503 when no source succeeded; repair counts and cooldown remain separate from collection success. Final disposition is pending independent re-review, not an official APPROVED review.
