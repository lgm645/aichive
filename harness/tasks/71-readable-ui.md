# Task #71: Readable, consistent AICHIVE UI

## Contract

- Issue: https://github.com/lgm645/aichive/issues/71
- Product requirement/decision: User approved beginning the previously recommended readability-first B direction on 2026-10-28 KST, including author/admin UI. Preserve proposal A independently. Product policies remain in docs/product/SPEC.md and accepted ADRs.
- Outcome: A consistent Korean interface with readable mobile notice titles, search-first composition and clear role-specific actions, delivered for review.
- Base commit: 4075f13403cd3ad979a1f67571f8b9e7e93475da
- Dependencies: Existing React/Next.js, CSS Modules, public DTOs and server-provided authorization state. The 2026-10-29 refinement may replace the Korean face with a reviewed, locally served OFL font without a dependency/framework migration.
- Allowed modification areas: Presentation TSX/CSS and font assets/license/provenance under src/app excluding mutation/evidence/proof handlers; tests/app; scripts/ui-preview.cjs and synthetic presentation fixtures; PRODUCT.md, DESIGN.md and .impeccable design/surface metadata; docs/design/71-ui-engineering.md; this task, evidence and ExecPlan.
- Forbidden modification areas: src/auth, src/qna, src/notices, src/platform and data/permission internals; supabase/migrations; mutation/ingestion handlers; workflows/collectors; credentials; live accounts/databases; notice_all; deferred admin-security work.
- Non-goals: Dependency/framework migration, new notification or notice-body capabilities, new authority, live POST QA, production deployment or main merge.
- Acceptance criteria:
  - AC-1: Shared typography, controls, navigation and feedback are consistent across notice, Q&A, account and existing management examples.
  - AC-2: At 320/390px notice search follows the page heading and titles wrap without independent horizontal scrolling; desktop remains scannable.
  - AC-3: Existing GET filters/paging, dates, original links, source IDs and role gates are preserved; unavailable global totals and metrics are not invented.
  - AC-4: Author/admin actions remain conditional on existing server state; locking, revision consequences, public/internal reasons and pending moderation are explicit.
  - AC-5: Safe harness/typecheck/test/build and isolated synthetic visual/interaction checks are observed and recorded. Live authenticated journeys remain explicitly unverified.
  - AC-6: Apply the 2026-10-29 approved simplification: neutral charcoal actions, fewer decorative cards/tints, small control corners, explicit semantic status/error colors and consistent hierarchy. Preserve readable search, touch targets and role truth.
  - AC-7: Evaluate SUIT/Pretendard/S-Core Dream/Noto Sans KR/Spoqa Han Sans/Apple SD Gothic Neo; select a locally served licensed Korean face. Word-based wrapping preserves normal Korean phrases while long URLs/identifiers, user line breaks, 320px, 200% text and font fallback remain usable.
- Required verification: npm ci; npm run check:harness; npm run typecheck; npm test; npm run build in workflow's pglite memory environment. Impeccable detector once after implementation; 320/390/desktop read-only synthetic browser checks and finish review.
- Approval boundaries: User approved local implementation; merge, deployment, real account/data writes, policy or architecture changes require separate approval.
- ExecPlan: ../../docs/exec-plans/71-readable-ui.md
- Evidence: ../evidence/71-readable-ui.md

## Checkpoint

- State: blocked
- Branch: feat/71-readable-ui
- Last remote checkpoint SHA: 35ba42892d0686bbd223c28c14ea4c0bfa5622f9
- Last verified commit SHA: 35ba42892d0686bbd223c28c14ea4c0bfa5622f9 (safe harness/typecheck/291 tests/build; later skip-link source correction has its own successful build/typecheck)
- Last completed milestone: Charcoal/flat-section/Korean SUIT implementation, detailed capability/font engineering report, safe checks, source review correction and source-based DESIGN.md/sidecar sync completed.
- Next exact action: Reconnect browser control after its local-use setting is reflected, capture the current matrix in refinement-review.md, and obtain a full fresh visual finish verdict. Do not reuse historical screenshots or merge this draft meanwhile.
- Blockers: Browser API continues to return local use disabled after user reported enabling it and a fresh connection was attempted. Current rendered evidence cannot be obtained; prior JPGs are historical only.
- Checks still required: current Korean reflow/font/role visual matrix, full visual finish verdict and final-head CI. Live authenticated QA and production release remain separate, explicitly unexecuted work.

## Implementation discoveries

- 2026-10-29: User explicitly requested less generic AI-looking UI and implementation of engineering-based recommendations; font shortlist and word-wrapping tip are inputs for evaluation, not mandatory CSS prescriptions. This authorizes updating the provisional visual system while retaining services and permission rules.

- 2026-10-28: Primary checkout contains unrelated collector edits and is behind origin/main. Work is isolated without changing that checkout.
- 2026-10-28: Existing feed DTO has no notice body, global result total or view count. Presentation must use existing metadata and original links.
- 2026-10-28: Existing administrator and author UI already consumes feature-scoped authorization. Shared navigation must not create new permissions or move private data into client components.
