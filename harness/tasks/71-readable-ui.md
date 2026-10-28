# Task #71: Readable, consistent AICHIVE UI

## Contract

- Issue: https://github.com/lgm645/aichive/issues/71
- Product requirement/decision: User approved beginning the previously recommended readability-first B direction on 2026-10-28 KST, including author/admin UI. Preserve proposal A independently. Product policies remain in docs/product/SPEC.md and accepted ADRs.
- Outcome: A consistent Korean interface with readable mobile notice titles, search-first composition and clear role-specific actions, delivered for review.
- Base commit: 4075f13403cd3ad979a1f67571f8b9e7e93475da
- Dependencies: Existing React/Next.js, CSS Modules, public DTOs and server-provided authorization state. The 2026-10-29 refinement may replace the Korean face with a reviewed, locally served OFL font without a dependency/framework migration.
- Allowed modification areas: Presentation TSX/CSS and font assets/license/provenance under src/app excluding mutation/evidence/proof handlers; tests/app; scripts/ui-preview.cjs and synthetic presentation fixtures; PRODUCT.md, DESIGN.md and .impeccable design/surface metadata; docs/design/71-ui-engineering.md; this task, evidence and ExecPlan.
- Forbidden modification areas: src/auth, src/qna, src/notices, src/platform and data/permission internals; supabase/migrations; mutation/ingestion handlers; workflows/collectors; credentials; live accounts/databases; notice_all; deferred admin-security work.
- Non-goals: Dependency/framework migration, new notification or notice-body capabilities, new authority and live POST QA. The user's 2026-10-29 service-application request separately authorizes merging the reviewed UI and deploying to the existing AICHIVE demo alias; it does not authorize database/credential/permission changes or launching previously gated evidence workflows.
- Acceptance criteria:
  - AC-1: Shared typography, controls, navigation and feedback are consistent across notice, Q&A, account and existing management examples.
  - AC-2: At 320/390px notice search follows the page heading and titles wrap without independent horizontal scrolling; desktop remains scannable.
  - AC-3: Existing GET filters/paging, dates, original links, source IDs and role gates are preserved; unavailable global totals and metrics are not invented.
  - AC-4: Author/admin actions remain conditional on existing server state; locking, revision consequences, public/internal reasons and pending moderation are explicit.
  - AC-5: Safe harness/typecheck/test/build and isolated synthetic visual/interaction checks are observed and recorded. Live authenticated journeys remain explicitly unverified.
  - AC-6: Apply the 2026-10-29 approved simplification: neutral charcoal actions, fewer decorative cards/tints, small control corners, explicit semantic status/error colors and consistent hierarchy. Preserve readable search, touch targets and role truth.
  - AC-7: Evaluate SUIT/Pretendard/S-Core Dream/Noto Sans KR/Spoqa Han Sans/Apple SD Gothic Neo; select a locally served licensed Korean face. Word-based wrapping preserves normal Korean phrases while long URLs/identifiers, user line breaks, 320px, 200% text and font fallback remain usable.
- Required verification: npm ci; npm run check:harness; npm run typecheck; npm test; npm run build in workflow's pglite memory environment. Impeccable detector once after implementation; 320/390/desktop read-only synthetic browser checks and finish review.
- Approval boundaries: User approved local implementation and then service application on2026-10-29, covering the reviewed UI merge and existing-demo deployment. Real account/data writes, policy/architecture changes and the newly proposed dependency/security remediation remain separate scope. Do not merge while the recorded release prerequisite is unresolved.
- ExecPlan: ../../docs/exec-plans/71-readable-ui.md
- Evidence: ../evidence/71-readable-ui.md

## Checkpoint

- State: blocked
- Branch: feat/71-readable-ui
- Last remote checkpoint SHA: de361f3620035d9f5e06541cdb903813b897ce4e
- Last verified commit SHA: cd49a1b808f11a3108ffb90867aa4505a1f54828 (exact app/test tree of passing safe harness/typecheck/291tests/build and reviewed recaptures; subsequent changes are documentation only)
- Last completed milestone: Current UI/full local verification and final-head CI passed; exact reviewed head is clean and mergeable against unchanged main4075f134. User authorized service application. Fresh production-dependency audit still reports Next critical and undici high, matching the recorded pre-release prerequisite.
- Next exact action: Resolve the user's pending scope question for bounded security updates, then perform the approved remediation and exact-code verification before UI merge/deployment. Concrete proposal: docs/design/71-ui-engineering.md release preflight section.
- Blockers: Dependency update is explicitly outside the UI contract; approval requested for Next16.4.3/undici7.30.1 plus regression verification. No exception accepted and no merge/deployment performed.
- Checks still required: security-remediation exact-code audit/quality/Next response-lifecycle checks, subsequent final-head CI, approved merge/deployment and public alias rendered verification. Live authenticated writes remain outside scope.

## Implementation discoveries

- 2026-10-29 service preflight: main remains4075f134; de361f3 final CI passed and PR72 is clean/mergeable. npm audit --omit=dev still reports next16.3.8 critical and cheerio1.2.0→undici7.29.1 high. No use-cache/Server Action/next-image entry point was found in the sampled application, but this does not establish a production exception. Next's after(callback) evidence boundary is version-pinned, so the proposed patch also needs focused response-lifecycle regression evidence. The user is being asked only for this new dependency scope, not to reauthorize the UI deployment.

- 2026-10-29: User explicitly requested less generic AI-looking UI and implementation of engineering-based recommendations; font shortlist and word-wrapping tip are inputs for evaluation, not mandatory CSS prescriptions. This authorizes updating the provisional visual system while retaining services and permission rules.

- 2026-10-28: Primary checkout contains unrelated collector edits and is behind origin/main. Work is isolated without changing that checkout.
- 2026-10-28: Existing feed DTO has no notice body, global result total or view count. Presentation must use existing metadata and original links.
- 2026-10-28: Existing administrator and author UI already consumes feature-scoped authorization. Shared navigation must not create new permissions or move private data into client components.
