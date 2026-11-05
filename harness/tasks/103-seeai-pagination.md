# Task #103: AI major notice pagination token

## Contract

- Issue: https://github.com/lgm645/aichive/issues/103
- Product requirement/decision: Include the AI major and KOSAF notice lists in scheduled pagination under the source permission represented by the operator for the hackathon.
- Outcome: The AI major collector follows the source's encoded page link and retains the existing ten-page limit.
- Base commit: 92faeb1a23e98ab90cf17e3667d8c0a6520d8d1c
- Dependencies: The existing hourly collector, page scope fence and the deployed pagination option.
- Allowed modification areas: Registered AI major list identity, CMS pagination validation, focused tests and release records.
- Forbidden modification areas: Schema, access roles, manual collection behavior, arbitrary CMS tables, and unapproved source requests.
- Non-goals: Deep backfill or changes to KOSAF parser behavior.
- Acceptance criteria:
  - AC-1: A real-shaped page-2 token for the registered AI major board can be followed and yields unique rows in the offline fixture.
  - AC-2: The validator rejects another board code, table, menu, site-code shape, detail links and cross-origin links. Other CMS sources retain the existing fence.
  - AC-3: The existing KOSAF adapter and the compatible AI major revision can be selected for scheduled pagination without a new database migration.
- Required verification: Focused offline tests, exact-head harness/type/test/build CI, and read-only operational readiness before scheduled activation.
- Approval boundaries: User requested including the two sources and represented prior permission for the hackathon. No additional source or access scope is included.
- ExecPlan: none
- Evidence: ../evidence/103-seeai-pagination.md

## Checkpoint

- State: implementing
- Branch: fix/103-seeai-pagination
- Last remote checkpoint SHA: none
- Last verified commit SHA: none
- Last completed milestone: Enabled KOSAF, verified the compatible AI major token and passed focused offline checks.
- Next exact action: Push the reviewed change, open its PR and verify exact-head CI before deploying the AI major collector.
- Blockers: none
- Checks still required: Full CI and operational readiness.

## Implementation discoveries

- KOSAF returned ten new external IDs on page 2. The AI major page 1 exposed a same-path page-2 link with a source-specific table and code and without a site_code parameter.
