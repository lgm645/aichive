# Task #117: Apply UI UX Pro Max to existing AICHIVE screens

## Contract

- Issue: https://github.com/lgm645/aichive/issues/117
- Product requirement/decision: User requested upstream analysis and application across existing screens, then confirmed clear typography, lists and journeys with real usability fixes. Preserve PRODUCT.md and DESIGN.md.
- Outcome: Existing screens become easier to scan and operate with clear controls, accessible feedback and recovery; reusable upstream guidance is documented with its actual limits.
- Base commit: 71594c9f559aed074af5fe94c40e0881073828ab
- Dependencies: Node 24.11.1, npm 11.6.2, existing React/Next/CSS. Upstream research pinned to 4f2dbb67e64969a9a30ab00742f2d55d66ddec2b.
- Allowed modification areas: src/app presentation/components/styles; src/timetable/ui presentation; src/ui presentation helpers; tests/app and relevant UI fixtures/preview tools; design/research documentation; this task/evidence/ExecPlan.
- Forbidden modification areas: Database/schema/migrations/RLS; authorization/service logic; credentials/provider/hosted configuration; real content/account/proof writes; collectors/schedules; dependency changes; notice_all; advanced admin security.
- Non-goals: New product features, notification DTO expansion, automatic deadline inference, framework migration, merge or deployment.
- Acceptance criteria:
  - AC-1: Explain upstream architecture, searchable domains, bundled skills and reusable commands at the pinned revision; distinguish relevant results from fallback or incompatible suggestions.
  - AC-2: Inventory every existing page route, mapping shared and specific improvements or a concrete no-change reason.
  - AC-3: Improve observed reading/control/navigation problems while preserving form drafts, native GET/POST contracts, return paths, authorization and existing notice/date/link/cooldown behavior.
  - AC-4: Inspect representative synthetic screens at 320/390/1280px, light/dark, enlarged text and keyboard focus; test changed interactions and state explicit limits.
  - AC-5: npm ci and safe npm run verify pass; run focused behavior checks, the once-per-session design detector and fresh-context diff review; retain exact-commit evidence.
- Required verification: DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL absent NEXT_TELEMETRY_DISABLED=1 npm run verify. Isolated loopback synthetic previews only; no real scraping.
- Approval boundaries: The user authorized implementation. Preserve existing design and service boundaries. Merge, deployment, new architecture/data exposure or production actions need separate authorization.
- ExecPlan: ../../docs/exec-plans/117-uiux-promax.md
- Evidence: ../evidence/117-uiux-promax.md

## Checkpoint

- State: ready-for-review
- Branch: fix/117-uiux-promax
- Last remote checkpoint SHA: f0a7c171f72da1201be63847d3adf219c27b3591
- Last verified commit SHA: 134d00fe70754153c0f69bd6b846005446600034 (exact Linux Harness/types/tests/build PASS); final scoped follow-up has local type/affected-test/build and browser evidence and needs final-head CI confirmation.
- Last completed milestone: Pinned upstream analysis, all 41 route dispositions, common/auth improvements, mobile Q&A and enlarged-menu corrections, full 405-test verify, changed-interaction checks, ten synthetic captures and complete in-thread diff review.
- Next exact action: Review the complete main-based changes in [Draft PR #120](https://github.com/lgm645/aichive/pull/120). It contains the exact #118 tip, and [task #119](119-impeccable-journeys.md) tracks combined verification and the merge decision.
- Blockers: none
- Checks still required: Final-head CI and maintainer review on the combined PR. Physical device/touch, full screen reader, hosted mail/auth cycles and real operator writes remain NOT_RUN release checks.

## Implementation discoveries

- 2026-11-09: #115/#116 is already merged. Preserve its work-preservation, list context, operator queue and mobile timetable improvements.
- 2026-11-09: Upstream design-system query returned category General with no product/reasoning identity and unrelated civic blue/green plus Latin font suggestions. Do not adopt or persist that recommendation; existing campus feed design is authoritative.
- 2026-11-09: User additionally requested login/signup improvements and supplied the existing Whale administrator session for read-only screen inspection. These fit the presentation scope. The current product permits non-school email signup; do not add a school-domain restriction.
