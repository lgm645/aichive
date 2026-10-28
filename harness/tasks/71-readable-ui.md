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

- State: ready-for-review
- Branch: feat/71-readable-ui
- Last remote checkpoint SHA: cd49a1b808f11a3108ffb90867aa4505a1f54828
- Last verified commit SHA: cd49a1b808f11a3108ffb90867aa4505a1f54828 (exact app/test tree of passing safe harness/typecheck/291tests/build and reviewed recaptures; subsequent changes are documentation only)
- Last completed milestone: Current rendered matrix and actual Next font delivery verified; two parent-found reflow defects and three independent-review findings resolved. Independent scoring ship covers named fixes. Actual visible528px captured; fresh documenter synchronized DESIGN/JSON with current evidence. Full local verification passed.
- Next exact action: Review the current captures and collect user design feedback. Check final PR head CI before marking the draft ready;944ddf3 had a native V8/Wasm crash, preserved in evidence. Merge and release require their separate authorization.
- Blockers: none for presentation verification; authenticated writes and release remain outside scope.
- Checks still required: final-head CI is authoritative on PR72 and remains independent of local PASS. Live authenticated QA and production release remain separate, explicitly unexecuted work.

## Implementation discoveries

- 2026-10-29: User explicitly requested less generic AI-looking UI and implementation of engineering-based recommendations; font shortlist and word-wrapping tip are inputs for evaluation, not mandatory CSS prescriptions. This authorizes updating the provisional visual system while retaining services and permission rules.

- 2026-10-28: Primary checkout contains unrelated collector edits and is behind origin/main. Work is isolated without changing that checkout.
- 2026-10-28: Existing feed DTO has no notice body, global result total or view count. Presentation must use existing metadata and original links.
- 2026-10-28: Existing administrator and author UI already consumes feature-scoped authorization. Shared navigation must not create new permissions or move private data into client components.
