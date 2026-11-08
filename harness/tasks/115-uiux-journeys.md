# Task #115: Preserve work and improve existing UI journeys

## Contract

- Issue: https://github.com/lgm645/aichive/issues/115
- Product requirement/decision: User's 2026-11-08 approval to implement the seven priority findings and screen-family improvements; preserve PRODUCT.md, DESIGN.md and docs/product/SPEC.md.
- Outcome: Existing flows retain user work, return to the intended task, expose usable mobile course search, and use consistent feedback and important-action confirmation.
- Base commit: 0a4b056317ce20d1c45619352779f2081dfd2fa8
- Dependencies: Pinned Node 24.11.1 / npm ci; existing React/Next/CSS only.
- Allowed modification areas: src/app UI and scoped action response/return-path composition; src/timetable/ui, src/timetable/contracts.ts UI-only draft scope, src/ui shared presentation helpers and pure client draft/search helpers; tests/app and related focused regressions; scripts/ui-preview.cjs and isolated synthetic browser fixtures; this task/evidence, docs/exec-plans/115-uiux-journeys.md and 115-uiux-findings.md, relevant design documentation. No provider authorization change.
- Forbidden modification areas: SQL/schema/migrations/RLS; credentials/configured hosted resources; production/notice_all data; real account/content/proof/collection operations; source collectors/schedules; dependency upgrades; new notification DTO exposure; advanced admin-security #32/#35.
- Non-goals: New notification data fields, inferred deadlines, notice identity/dedup changes, main merge or deployment.
- Acceptance criteria:
  - AC-1: Failure preserves form values; question/timetable drafts survive intended recovery and internal navigation with explicit restoration. Session-only draft lifetime is one hour; scope by account or guest. Never persist passwords, proof/evidence files, hidden admin fields or credentials. Clear drafts on logout/withdrawal; never auto-import a guest draft into an account.
  - AC-2: Valid local next survives failed login/auth transitions; existing external redirect rejection and Auth gates remain.
  - AC-3: At 320/390px, course search starts near the top and core name/instructor/time/credits/add are comparable without traversing the desktop 14-column table.
  - AC-4: Pending/error/retry/focus/important-action confirmation preserve server authority and version/freshness checks.
  - AC-5: All 48 findings have an explicit disposition and all 41 page routes remain accounted for; presentation improvements preserve the selected design and behavior contracts.
  - AC-6: Safe automated verification and meaningful isolated browser observations are recorded per commit, with untested authenticated/live paths stated.
  - AC-7: Field errors that can be determined from native/local constraints or explicit safe server codes identify their control in text, aria-invalid and aria-describedby, with a focusable linked summary. Do not invent field blame for authority/conflict/unavailable failures. Existing help associations and values survive retries.
  - AC-8: Moderator, verification, sanction and notice-management queues offer keyword/status filtering over only the currently loaded authorized records; scope/counts/empty reset are explicit. Filtering never discards unsent form contents or broadens server DTOs.
  - AC-9: Validated local returnTo context carries list filters/page through primary Q&A, notice-source and operator list/detail/nested/form-success journeys. External, ambiguous and oversized destinations fall back safely; authentication next rules remain unchanged.
  - AC-10: Operator detail/list read failures distinguish login, withdrawn/forbidden, missing/changed state and temporary unavailability, with usable safe recovery links and no raw diagnostics.
- Required verification: npm ci; DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL absent NEXT_TELEMETRY_DISABLED=1 npm run verify; focused behavior regressions; synthetic 320/390/1280px browser checks and detector. No real scraping.
- Approval boundaries: User authorized this scoped implementation. New architecture/security/product-data exposure, real hosted changes, merge and deployment require separate approval.
- ExecPlan: ../../docs/exec-plans/115-uiux-journeys.md
- Evidence: ../evidence/115-uiux-journeys.md

## Checkpoint

- State: ready-for-review
- Branch: fix/115-uiux-journeys
- Last remote checkpoint SHA: 8c822827bb0353195b7a605ac24ab4a9a06be6b9
- Last verified commit SHA: 8c822827bb0353195b7a605ac24ab4a9a06be6b9 (safe full verify: Harness, types, 402 tests and production build; scoped real-component browser checks)
- Last completed milestone: Repaired stale answer-type errors and the empty client-validation banner. Pinned npm ci, 11 focused tests, full 402-test verify/build, 320/390px browser checks and the touched-file detector passed. Body errors/help, server guidance, values and single-submit behavior remained intact.
- Next exact action: Confirm GitHub Harness quality and Preview SHA for the evidence-update head, then return the corrected answer-type case for independent re-review. Obtain physical-device evidence before release.
- Blockers: The activity and push migration was rejected by automatic approval and is outside the verified operator Preview.
- Checks still required: Final-head GitHub Harness quality, independent re-review, and physical-device verification. Hosted second-page traversal and real moderation, proof, sanction, and collection writes remain NOT_RUN.

## Implementation discoveries

- 2026-11-08: This task reuses the clean audit checkout; the original fix/48-collector-preflight changes remain untouched.
- 2026-11-08: Existing handlers return 303 and safe message codes. Progressive form enhancement can retain input on failure without changing service authorization or putting form contents in URLs.


- 2026-11-08: Enhanced action transport returns only the already-validated native destination, preserving page/fragment and response cookies. Native requests retain their 303 behavior. No authority or form whitelist changed.

- 2026-11-08 continuation: User authorized proceeding with remaining follow-ups; PR #116 is still open/draft and its578f18b CI passed. Same clean checkout/branch is reused. R01 notification DTO exposure remains excluded.
