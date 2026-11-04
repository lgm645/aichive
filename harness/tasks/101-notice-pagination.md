# Task #101: Notice collection and feed pagination

## Contract

- Issue: https://github.com/lgm645/aichive/issues/101
- Product requirement/decision: Improve notice coverage and keep the notice list compact and easy to navigate.
- Outcome: Retrieve up to ten list pages for approved sources and make the notice feed easier to refresh and browse.
- Base commit: fc2b09eb37ccfb343dc46643db308aec6dd72aa5
- Dependencies: Existing notice feed RPCs, list adapters and fenced hourly collection.
- Allowed modification areas: Notice feed UI and read inputs, collector list adapters, scheduled collector scope, related docs and tests.
- Forbidden modification areas: Live scraping or production writes during verification, schema or permission changes, changing the operational pin or enabling new source access.
- Non-goals: Deep history backfill, changing interactive collection limits, or changing notice IDs.
- Acceptance criteria:
  - AC-1: Expanded scheduled collection stays on registered list endpoints, stops within ten pages, deduplicates stable source IDs and retains first-page mode by default.
  - AC-2: One refresh control appears above search, refreshing the stored feed and using existing live refresh eligibility.
  - AC-3: Public, personal and source feeds offer 10, 20, 30 and 50 items per page, default to 20, and keep search, filters and size during pagination.
- Required verification: Safe in-memory `npm run verify` and focused offline collector/feed fixtures.
- Approval boundaries: Main merge, deployment and expanded production collection are separately authorized.
- ExecPlan: [Notice pagination plan](../../docs/exec-plans/101-notice-pagination.md)
- Evidence: ../evidence/101-notice-pagination.md

## Checkpoint

- State: implementing
- Branch: feat/101-notice-pagination
- Last remote checkpoint SHA: none
- Last verified commit SHA: none
- Last completed milestone: Implemented bounded collection, unified refresh and feed paging. Focused offline tests passed.
- Next exact action: Run safe full verification and review the complete PR range.
- Blockers: none
- Checks still required: Safe harness, typecheck, tests and build.

## Implementation discoveries

- Feed reads already accept a limit of up to 50. The web uses that existing contract and keeps the older default for non-UI callers.
- Registered boards use numbered queries or encoded KNU CMS links. The scheduled-only source allowlist preserves the reviewed first-page scope for other entry points.
