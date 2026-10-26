# Task #50: Disable unauthenticated web-triggered collection

## Contract

- Issue: https://github.com/lgm645/aichive/issues/50
- Product requirement/decision: Keep the original 11-source integration target; collection belongs to the dedicated bounded GitHub Actions path, not a visitor-triggered web request.
- Outcome: /api/refresh is inert to web visitors before public deployment. Public and personal notice feeds remain accessible.
- Base commit: 0a0f91df275645064ffc65ba3ea0b93911064c11
- Dependencies: Existing Next.js route; no new packages.
- Allowed modification areas: src/app/api/refresh/route.ts, tests/app/refresh-api-disabled.test.ts, tests/scraper/refresh.test.ts, this task, harness/evidence/50-disable-public-refresh.md.
- Forbidden modification areas: Supabase/Auth/session/RLS/migrations, source adapters, notice collectors/workflows, environment variables or Secrets, production DB, notice_all, Issue #32 and PR #35, unrelated UI.
- Non-goals: Implement admin authorization or a new manual collector, start or retry live collection, change autoscrape schedule, deploy, or merge.
- Acceptance criteria:
  - AC-1: GET and POST return a fixed non-2xx response identifying the disabled manual route, with no-store cache policy and no internal error details.
  - AC-2: Route does not import DB, runScrape, revalidateTag, or other side-effecting modules; repeated and arbitrary requests do not read/write live state.
  - AC-3: Legacy RefreshButton observes GET failure and does not submit a POST automatically; notice feeds remain unchanged.
  - AC-4: The dedicated bounded GitHub Actions collector and 11-source target remain unmodified.
  - AC-5: Focused offline and updated legacy route tests, plus final-head CI pass; changes only in five allowed files; Draft PR remains unmerged.
- Required verification: npm run check:harness; node --import tsx --test tests/app/refresh-api-disabled.test.ts tests/scraper/refresh.test.ts; npm run typecheck; npm test; npm run build, with PGlite memory and telemetry disabled for CI.
- Approval boundaries: Issue, branch, minimal code/test, Draft PR and CI are approved as requested; no merge, deployment, Supabase changes or real collection.
- ExecPlan: none
- Evidence: ../evidence/50-disable-public-refresh.md

## Checkpoint

- State: implementing
- Branch: fix/50-disable-public-refresh
- Last remote checkpoint SHA: 278a1d59c033b74a95e31b554a5f1996cb62a0e4
- Last verified commit SHA: none
- Last completed milestone: Draft PR #51 now passes Harness and TypeScript. CI exposed five pre-existing tests in tests/scraper/refresh.test.ts that assume public collection remains enabled.
- Next exact action: Replace only retired public API expectations in the legacy scraper refresh test with denial and lower-level claim/data preservation assertions; re-run CI and review all five files.
- Blockers: none
- Checks still required: final-head Harness, typecheck, full tests and build; independent or human code review; merge approval.

## Implementation discoveries

- The old unauthenticated POST invoked cooldown claim and all-source scraping, but the dedicated GitHub Actions collector does not call the web API.
- The preserved legacy RefreshButton sets availability from GET response.ok; a 403 leaves its submit button disabled.
- The initial CI failed on task metadata (fixed). The following CI passed harness/typecheck but failed five tests in tests/scraper/refresh.test.ts because they still expected 200/207/429/503 from a deliberately disabled public route. Refactor only those obsolete expectations; preserve low-level DB concurrency and no-write checks.
