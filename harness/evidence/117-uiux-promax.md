# Evidence #117

## Preflight

- recorded_at: 2026-11-09T05:15:00+09:00
- subject_commit: 71594c9f559aed074af5fe94c40e0881073828ab
- environment: Windows; Node 24.11.1; npm 11.6.2; no application/database execution
- check: GitHub and checkout preflight
- command: GitHub branches/main GET; git fetch origin main; git status --short; git rev-parse HEAD
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-3]
- observed: Remote main and clean isolated worktree match the full base SHA. Original collector changes remain in the original checkout. Upstream clone pinned at 4f2dbb67e64969a9a30ab00742f2d55d66ddec2b.
- limitations: Implementation and rendering not yet verified. Initial sandbox git network attempt failed; approved read-only fetch/clone succeeded.

## First implementation checks

- recorded_at: 2026-11-09T05:27:00+09:00
- subject_commit: 71594c9f559aed074af5fe94c40e0881073828ab plus uncommitted #117 UI/auth/preview changes
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite PGLITE_DATA=memory://; DATABASE_URL absent; telemetry disabled
- check: Locked install, typecheck and focused UI/behavior regressions
- command: npm ci --no-audit --no-fund; npm run typecheck; node --import tsx --test tests/app/readable-ui.test.ts tests/app/work-preservation.test.ts tests/app/field-validation.test.ts; node --import tsx --test tests/app/navigation-visibility.test.ts tests/app/readable-ui.test.ts tests/app/resilient-form.test.ts; node --import tsx --test tests/app/auth-entry-ui.test.ts
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-3, AC-5]
- observed: npm ci installed 97 locked packages. Typecheck passed. Focused groups passed 20, 25 and 3 tests respectively (groups overlap; not a unique-test total). New auth checks cover native POST, safe next including hostile URL rejection, password-manager semantics, unrestricted email-domain input and privacy-preserving mail waiting.
- limitations: Full verify, final rendered matrix and final commit review remain. The static preview initially fell into its error UI because its VM omitted standard URL; the isolated fixture now includes URL. This was a preview defect, not an observed application failure.

## Automated verification and exact remote baseline

- recorded_at: 2026-11-09T05:37:51+09:00
- subject_commit: 134d00fe70754153c0f69bd6b846005446600034; local verify additionally had explicitly scoped DESIGN.md / synthetic course-response fixture / mobile Q&A CSS changes in the working tree
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite PGLITE_DATA=memory://; DATABASE_URL absent; NEXT_TELEMETRY_DISABLED=1; TEST_CONCURRENCY=2
- check: Safe full verification and final affected-code checks
- command: npm run verify; npm run typecheck; node --import tsx --test tests/app/auth-entry-ui.test.ts tests/app/readable-ui.test.ts tests/app/work-preservation.test.ts; npm run build
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-5]
- observed: Harness passed 53 contracts and 52 deterministic dependency fixtures; typecheck passed; all 405 tests in 98 files passed (0 failures/skips), followed by successful optimized build. After final review's small aria-controls/recovery-copy/mobile-menu refinements, affected typecheck and 21 tests passed and a fresh production build succeeded. No real collection was run.
- evidence: Exact 134d00f Linux [Harness/types/tests/build](https://github.com/lgm645/aichive/actions/runs/42520202394/job/128851826550) separately completed successfully; remote branch SHA had matched the full commit.
- limitations: Local full verification and Linux CI are separate receipts. Final follow-up head must receive its own required CI result; current PR head/checks are authoritative. A safe memory-DB build does not establish hosted service connectivity.

## Rendered screens and changed interactions

- recorded_at: 2026-11-09T05:37:51+09:00
- subject_commit: 134d00fe70754153c0f69bd6b846005446600034 plus final route-nav CSS, Q&A action placement, active-panel association and recovery-copy refinements
- environment: Isolated loopback servers 4177 (read-only source rendering) and 4178 (synthetic client responses), in-app Chromium browser; existing Whale session for hosted read-only observations
- check: Mobile/desktop, dark, enlarged text, keyboard and recovery behavior
- command: node scripts/ui-preview.cjs; node scripts/ui-journey-preview.cjs; connected browser UI and read-only DOM measurements
- result: PASS
- exit_code: null
- acceptance_criteria: [AC-2, AC-3, AC-4]
- observed: 320/390/1280px surfaces rendered with settled fonts. At 390, root/input text was 16px, five primary links shared one row and scrollWidth equaled clientWidth (375). At 320, document client/scroll width was 305. At 200% text, root was 32px and primary links reflowed into readable rows without horizontal overflow. Final review fixed the previously observed character-by-character menu wrapping and list CTA covering content. Dark login error, signup waiting, complete long titles and visible keyboard focus were inspected. Native notice GET search reached the empty state with a working reset destination. Filter Escape returned to its trigger; subsequent search Enter retained focus in the search input and returned two fixture sections. Adding a section displayed 1 course/3 credits, disabled its add button and marked the overlapping second section. Internal navigation showed the existing unsaved-work confirmation. Password display switched type/pressed state; synthetic submit failure focused the error while retaining body and password values and re-enabling submission. No error console entries were observed in the timetable interaction fixture.
- evidence: [Ten synthetic captures and scope notes](../../.impeccable/review/117/README.md)
- limitations: Emulated viewport and text-size checks are not physical-device/touch, full screen-reader or browser-zoom certification. Static preview buttons do not establish hydrated auth behavior; changed shared controls were exercised separately in the interactive fixture. The existing real Whale session confirmed profile, admin hub, verification queue, source management, moderation queue and sanctions queue readability/access; no hosted write, proof view or notification-opening POST was executed. Live output is the existing deployment, not proof of this branch's deployment. User tab returned to its initial URL and viewport overrides were reset.

## Mechanical and source review

- recorded_at: 2026-11-09T05:37:51+09:00
- subject_commit: 134d00fe70754153c0f69bd6b846005446600034 plus scoped final follow-up diff
- environment: Windows; incumbent PRODUCT.md / DESIGN.md; Impeccable and React best-practices checklists
- check: Once-per-session design detector, complete base-to-current diff and route/boundary review
- command: impeccable.cmd detect --json with changed app/auth/navigation/global/notices/Q&A/timetable/password targets; git diff origin/main -- scoped UI/fixture files; git diff --check
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-5]
- observed: Detector executed once and returned 16 advisory signals: 11 typography, 4 radius, 1 color. No non-advisory findings. Existing mobile 1.5rem headlines, logo sizes, inactive legacy CSS values, tiny existing new-post badge and the pre-existing modal scrim were checked in context and documented as bounded incumbent exceptions. Final review additionally corrected the active filter's controls association, recovery-specific footer wording, the mobile Q&A overlay and enlarged-menu wrapping. No new libraries, conditional hooks, provider calls, authorization changes, private DTOs or persistent credential storage were introduced.
- limitations: This is in-thread source review, not an independent human/agent approval or a complete WCAG certificate. Independent maintainer review and merge/release approval remain. The detector preceded the small final CSS/copy/association refinements, which received direct diff and rendered checks; it was not rerun contrary to the once-per-session instruction.
