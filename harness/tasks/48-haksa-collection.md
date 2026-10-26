# Task #48: First live academic notice collection preparation

## Contract

- Issue: https://github.com/lgm645/aichive/issues/48
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md); approved one-page knu-haksa operation, with a separate live execution approval.
- Outcome: existing scraper can run once with a dedicated source-scoped role; prepare the path to Hosted storage, public notices and an existing subscribed feed.
- Base commit: ee6dc31b2979c45aad0064c74aa938f91cfd4b22
- Dependencies: existing 45 migrations and source collector; Probe remains NOLOGIN.
- Allowed modification areas: `supabase/migrations/20261026114145_notice_collect_haksa.sql`, `tests/auth/migration-hashes.json`, `.github/workflows/notice-haksa-once.yml`, `scripts/collect-haksa.ts`, `tests/scraper/notice-collector.test.ts`, the historical migration selection in `tests/scraper/notice-probe.test.ts`, `docs/development/FIRST_LIVE_NOTICE.md`, this task and matching evidence.
- Forbidden modification areas: existing migrations, scraper/adapters/source configuration, web/Auth/session logic, Hosted state, credentials, automatic collection workflow, #32/#35, notice_all, unrelated features.
- Non-goals: re-running 67 previous journeys; live operation during preparation; a new scraper or general orchestration/test framework; deployment or automatic collection.
- Acceptance criteria:
  - AC-1: disabled dedicated role, no elevated flags/memberships; exact column grants and seven RLS policies permit knu-haksa only, no DELETE/private data/identity changes; Probe unchanged.
  - AC-2: actual existing readiness/upsert/date repair work under the role in memory; duplicates, first_seen_at and other-source data preserved.
  - AC-3: manual main/exact-SHA workflow uses only a dedicated Secret after dependency installation; role identity and db:check precede collection; fixed one-page URL, GET-only, no redirects, maximum three HTTP attempts. No schedule or automatic job retry.
  - AC-4: atomic migration, old hashes intact, no network in focused tests; required CI and fresh-context review recorded.
  - AC-5: one concrete operations approval bundle covers policy inspection, Hosted apply/provisioning, Secret, bounded collection, DB/feed verification and shutdown. Live success remains NOT_RUN until observed.
- Required verification: safe PGlite memory / empty DATABASE_URL / telemetry off; focused collector and Probe tests, harness, typecheck, normal unit suite/build on CI; no live scraping/Auth or old 67-journey rerun.
- Approval boundaries: PR merge, Hosted migration/LOGIN/password, Secret registration, school-site requests and Hosted writes require the user's next operations approval. No credential in chat/Git/logs or web environment.
- ExecPlan: none; reuse existing collector and fixture helpers.
- Evidence: ../evidence/48-haksa-collection.md

## Checkpoint

- State: implementing
- Branch: chore/48-haksa-collection
- Last remote checkpoint SHA: 3987677c48ef6bab9708c0617695c595db926437
- Last verified commit SHA: 3987677c48ef6bab9708c0617695c595db926437
- Last completed milestone: Draft PR #49; 10 focused tests, harness/types PASS; fresh-context review has no blocking findings; live state unchanged.
- Next exact action: confirm final documentation checkpoint CI and request the unified operations approval in FIRST_LIVE_NOTICE.md; do not merge/apply/provision/fetch/collect yet.
- Blockers: live operation awaits explicit approval.
- Checks still required: final PR-head CI; live verification only after approval.

## Implementation discoveries

- Existing repairFuturePublishedDates updates without a source predicate; source RLS must constrain it. Existing npm scrape implies --all, so the bounded entry invokes executeScrape with the fixed source directly.
- `/api/refresh` has no authentication and can run all sources. It remains a mandatory deployment blocker; writer credentials must never reach the web application.
