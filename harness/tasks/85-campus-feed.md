# Task #85: Apply campus feed to notices and Q&A

## Contract

- Issue: https://github.com/lgm645/aichive/issues/85
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-07–D-12; user selected proposal 2 캠퍼스 피드 on 2026-10-31, preserving PC/mobile balance and three colors.
- Outcome: readable centered single-column notice and Q&A feeds with visible mobile navigation, Korean title/excerpt hierarchy, compact categories and clear answer counts.
- Base commit: 2287b4041e081f43a61a8467d4075642580509bd
- Dependencies: existing presentation, self-hosted SUIT and unchanged service contracts.
- Allowed modification areas: src/app presentation components/styles (no mutation/provider handlers), scripts/ui-preview.cjs, tests/app, PRODUCT.md, DESIGN.md, .impeccable design/surface records, this task/evidence and scoped design documentation.
- Forbidden modification areas: feature services, DB/schema/migrations, credentials, collector/refresh logic and schedules, permission checks, dependencies, notice_all and unrelated checkout changes.
- Non-goals: production deployment/merge, timetable/notifications/bookmarks, new data or API features, synthetic content in production UI.
- Acceptance criteria:
  - AC-1: Notice/Q&A feeds adopt the selected campus layout, shared top navigation and only #ffffff/#202124/#c8102e UI colors.
  - AC-2: At 320/390px, Korean titles wrap, search/category/source controls remain accessible, and content has no horizontal overflow; desktop is scannable.
  - AC-3: GET search/filter/page values, safe direct original links, KST date provenance and existing author/evaluation/permission contracts remain unchanged.
  - AC-4: Pinned safe npm ci, harness/typecheck/test/build and synthetic browser checks are observed with scoped independent review.
  - AC-5: Commit/push/remote confirmation and reviewable PR are recorded; merge/release are separate.
- Required verification: npm ci, npm run check:harness, npm run typecheck, npm test, npm run build with DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL absent and NEXT_TELEMETRY_DISABLED=1; synthetic UI preview and relevant GET/presentation regressions.
- Approval boundaries: no merge, deployment, DB/production access or behavior-policy expansion.
- ExecPlan: none; contained presentation work with unchanged feature services.
- Evidence: ../evidence/85-campus-feed.md

## Checkpoint

- State: implementing
- Branch: feat/85-campus-feed
- Last remote checkpoint SHA: none
- Last verified commit SHA: none
- Last completed milestone: campus feed, three-color tokens and native GET category navigation implemented; targeted28 tests and build pass.
- Next exact action: push implementation checkpoint, rerun full tests, review code and update design records.
- Blockers: browser/Node REPL kernel asset initialization fails with missing-path OS error3; current-source visual checks pending.
- Checks still required: full suite after two repaired assertions; AC-2 browser visual checks; independent review; final CI and remote checkpoint.

## Implementation discoveries

- 2026-10-31: Current main already uses self-hosted SUIT, static shared navigation and readable original-title links. Preserve these; the selected proposal changes composition and palette, not contracts.
