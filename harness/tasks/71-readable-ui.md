# Task #71: Readable, consistent AICHIVE UI

## Contract

- Issue: https://github.com/lgm645/aichive/issues/71
- Product requirement/decision: User approved beginning the previously recommended readability-first B direction on 2026-10-28 KST, including author/admin UI. Preserve proposal A independently. Product policies remain in docs/product/SPEC.md and accepted ADRs.
- Outcome: A consistent Korean interface with readable mobile notice titles, search-first composition and clear role-specific actions, delivered for review.
- Base commit: 4075f13403cd3ad979a1f67571f8b9e7e93475da
- Dependencies: Existing React/Next.js, CSS Modules, public DTOs and server-provided authorization state. User separately approved bounded security updates on2026-10-29: Next16.4.3 and transitive undici7.30.1, regression verification and deployment together with the UI.
- Allowed modification areas: Presentation TSX/CSS and font assets/license/provenance under src/app excluding mutation/evidence/proof handlers; tests/app; scripts/ui-preview.cjs and synthetic presentation fixtures; PRODUCT.md, DESIGN.md and .impeccable design/surface metadata; docs/design/71-ui-engineering.md; this task, evidence and ExecPlan. The approved release extension adds package.json/package-lock.json for only Next/undici and required transitives, isolated runtime lifecycle regression fixtures under tests/runtime, docs/PROJECT_STATE.md for merged behavior and docs/development/QNA_EVIDENCE_VAULT.md for version-specific verification evidence.
- Forbidden modification areas: src/auth, src/qna, src/notices, src/platform and data/permission internals; supabase/migrations; mutation/ingestion handlers; workflows/collectors; credentials; live accounts/databases; notice_all; deferred admin-security work.
- Non-goals: Broad dependency/framework migration, new notification or notice-body capabilities, new authority and live POST QA. The user's service request authorizes merging the reviewed UI/security patch and deploying to the existing AICHIVE demo alias; it does not authorize database/credential/permission changes or launching previously gated evidence workflows.
- Acceptance criteria:
  - AC-1: Shared typography, controls, navigation and feedback are consistent across notice, Q&A, account and existing management examples.
  - AC-2: At 320/390px notice search follows the page heading and titles wrap without independent horizontal scrolling; desktop remains scannable.
  - AC-3: Existing GET filters/paging, dates, original links, source IDs and role gates are preserved; unavailable global totals and metrics are not invented.
  - AC-4: Author/admin actions remain conditional on existing server state; locking, revision consequences, public/internal reasons and pending moderation are explicit.
  - AC-5: Safe harness/typecheck/test/build and isolated synthetic visual/interaction checks are observed and recorded. Live authenticated journeys remain explicitly unverified.
  - AC-6: Apply the 2026-10-29 approved simplification: neutral charcoal actions, fewer decorative cards/tints, small control corners, explicit semantic status/error colors and consistent hierarchy. Preserve readable search, touch targets and role truth.
  - AC-7: Evaluate SUIT/Pretendard/S-Core Dream/Noto Sans KR/Spoqa Han Sans/Apple SD Gothic Neo; select a locally served licensed Korean face. Word-based wrapping preserves normal Korean phrases while long URLs/identifiers, user line breaks, 320px, 200% text and font fallback remain usable.
  - AC-8: Approved Next/undici patches eliminate observed dependency audit findings without unrelated upgrades; safe full quality and actual Next after-response lifecycle verification pass. Deploy the reviewed UI/security patch to the existing alias and verify public rendered search/navigation/font behavior without live private writes.
- Required verification: npm ci; npm run check:harness; npm run typecheck; npm test; npm run build in workflow's pglite memory environment. Impeccable detector once after implementation; 320/390/desktop read-only synthetic browser checks and finish review.
- Approval boundaries: User explicitly approved security patches, revalidation and deployment together with the UI on2026-10-29. No further merge/deploy approval is outstanding for this scope. Real account/data writes, policy/architecture changes or materially broader security changes require their own decision.
- ExecPlan: ../../docs/exec-plans/71-readable-ui.md
- Evidence: ../evidence/71-readable-ui.md

## Checkpoint

- State: complete
- Branch: feat/71-readable-ui
- Last remote checkpoint SHA: 354a1077dc38db227511405e28e9d88c741890ef (feature checkpoint); deployed main b925578656d8de0590399c766e0ea0f636074394 independently confirmed
- Last verified commit SHA: b925578656d8de0590399c766e0ea0f636074394 (final deployed file tree identical to tested354a107; main CI40798857534 PASS; public reset/history/rendered verification PASS)
- Last completed milestone: PR72 UI/security release and PR73 one-line hydrated reset repair merged/deployed. Full local291tests/typecheck/build, exact PR/main CI, full/production audit0 and four actual Next lifecycle cases passed. Final public alias320/390/1440/SUIT/search/reset/back-forward/detail/Q&A observations recorded.
- Next exact action: None required for this approved scope. Collect ordinary design feedback separately; private write/provider-CDN and full Production-launch work retain their own task boundaries.
- Blockers: none; explicit remediation/deployment approval received, no security exception accepted.
- Checks still required: none for the approved UI/security release. Live authenticated writes/provider-CDN concurrency recertification and full Production launch remain explicitly outside this completion claim.

## Implementation discoveries

- 2026-10-29 post-release: PR72 merged at79f840c50bc39953983ef07dc5215cf5dec9cccc and Vercel deployment succeeded. Public search/50-row reset/updated header/SUIT observed. A real hydrated reset exposed stale uncontrolled select state: URL /notices/all and50rows but select[name=source] still knu-haksa. Static/synthetic initial-state checks did not establish this behavior. Remount only the native search form when committed URL filter values change; preserve other feed interaction/GET/permissions. The existing task branch incorporated origin/main to base a focused follow-up PR on the deployed tree.

- 2026-10-29 service preflight: main remains4075f134; de361f3 final CI passed and PR72 is clean/mergeable. npm audit --omit=dev still reports next16.3.8 critical and cheerio1.2.0→undici7.29.1 high. No use-cache/Server Action/next-image entry point was found in the sampled application, but this does not establish a production exception. Next's after(callback) evidence boundary is version-pinned, so the proposed patch also needs focused response-lifecycle regression evidence. The user is being asked only for this new dependency scope, not to reauthorize the UI deployment.

- 2026-10-29: User explicitly requested less generic AI-looking UI and implementation of engineering-based recommendations; font shortlist and word-wrapping tip are inputs for evaluation, not mandatory CSS prescriptions. This authorizes updating the provisional visual system while retaining services and permission rules.

- 2026-10-28: Primary checkout contains unrelated collector edits and is behind origin/main. Work is isolated without changing that checkout.
- 2026-10-28: Existing feed DTO has no notice body, global result total or view count. Presentation must use existing metadata and original links.
- 2026-10-28: Existing administrator and author UI already consumes feature-scoped authorization. Shared navigation must not create new permissions or move private data into client components.
