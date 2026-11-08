# Task #119: Impeccable across existing journeys

## Contract

- Issue: https://github.com/lgm645/aichive/issues/119
- Product requirement/decision: User requested upstream Impeccable analysis and improvements across existing screens, explicitly login/signup. Preserve PRODUCT.md and DESIGN.md.
- Outcome: Existing journeys use clear action/state language, preserve entry context, and provide accessible confirmation and recovery.
- Base commit: f0a7c171f72da1201be63847d3adf219c27b3591
- Dependencies: PR #118; existing Node 24.11.1/npm 11.6.2/React/Next/CSS. Upstream analysis pinned to 924bbd194d02e5e15a227e75b5901fb0d7a4ecad.
- Allowed modification areas: src/app presentation; src/ui presentation helpers; src/timetable/ui presentation; focused tests/fixtures/preview tooling; design/research documentation; task/evidence/ExecPlan.
- Forbidden modification areas: DB/schema/RLS; authorization/provider/service policies; credentials; collectors; dependencies; real accounts/content/proofs; production/notice_all.
- Non-goals: New features, visual rebrand, merge or deployment.
- Acceptance criteria:
  - AC-1: Pin and document upstream capabilities, relevant commands, limits and excluded recommendations.
  - AC-2: Map every existing page route to applied shared/specific improvements or reasoned preservation.
  - AC-3: Improve login/signup and concrete cross-screen usability issues without changing native form, drafts, return paths, IDs/dates/links/cooldown or permission contracts.
  - AC-4: Observe 320/390/1280 layouts, light/dark, enlarged text and keyboard feedback in synthetic fixtures; test changed interactions.
  - AC-5: Pinned npm ci and safe verify, focused checks, one detector pass, independent fresh-context review and confirmed remote checkpoint.
- Required verification: DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL absent NEXT_TELEMETRY_DISABLED=1 npm run verify; isolated synthetic browser checks.
- Approval boundaries: Implementation authorized; merge/deployment remain final human decisions. No real operator writes or evidence reads.
- ExecPlan: ../../docs/exec-plans/119-impeccable-journeys.md
- Evidence: ../evidence/119-impeccable-journeys.md

## Checkpoint

- State: ready-for-review
- Branch: fix/119-impeccable-journeys
- Last remote checkpoint SHA: d19437a6ac871936da10bd521dd8b2ca331e0109
- Last verified commit SHA: d19437a6ac871936da10bd521dd8b2ca331e0109 (Linux install/harness/types/tests/build PASS, synthetic browser and independent review complete)
- Last completed milestone: Pinned capability analysis and all 41 route dispositions, shared/auth/source fixes, 407 tests, source detector, eight captures, and independent review disposition `ship`.
- Next exact action: Review stacked [Draft PR #120](https://github.com/lgm645/aichive/pull/120) and its dependency [Draft PR #118](https://github.com/lgm645/aichive/pull/118). After human merge approval, land the dependency first, retarget #120 to main, confirm the main-target checks, then land #120. Follow the separate release authorization step.
- Blockers: User approval for merge and production release.
- Checks still required: CI on the retargeted PR before merge. Real provider/mail/proof/operator writes, physical touch and full screen-reader validation remain NOT_RUN limitations.

## Implementation discoveries

- Remote main remains 71594c9f559aed074af5fe94c40e0881073828ab; PR #118 is open Draft at the base SHA. This branch intentionally stacks on its improvements.
- Supplied Whale session is deployed AICHIVE; inspection is read-only. No session credentials are copied to fixtures.
- 2026-11-09: User confirmed the existing white/SUIT/red visual style and asked to prioritize usability and readability.
