# Task #78: Isolated final-submission QA and account handoff

## Contract

- Issue: https://github.com/lgm645/aichive/issues/78
- Product requirement/decision: User requested agent-run functional verification and only human-required account/setup instructions; SPEC first-MVP journeys.
- Outcome: Complete service checks against the 165-row final-submission checklist, reconcile observed evidence per row, and update N18 for the released request-driven refresh contract. Presentation/report preparation and actual submission are deferred by the user.
- Base commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17
- Dependencies: Pinned Node24.11.1/npm11.6.2/Supabase2.120.0; installed Docker; existing integration fixtures.
- Allowed modification areas: This Task, matching Evidence, docs/exec-plans/78-final-submission-qa.md, docs/development/QA_ACCOUNT_SETUP.md, docs/development/FINAL_SUBMISSION_QA.md and the user's original checklist artifact; ignored .recon/qa78, .recon/qa81 and owned .recon/issue28-* fixture/runtime files.
- Forbidden modification areas: Application/test sources, existing migrations, schema/policies, dependencies/lockfile, operational workflows, hosted data/accounts/credentials, notice_all, unrelated worktrees.
- Non-goals: Production test writes, real scraping, paid infrastructure, real proof decisions, SMTP changes, deployment/merge, weakening authorization.
- Acceptance criteria:
  - AC-1: Exact source, distinct worktree and fresh loopback-only stack identified; no hosted credentials or copied user data.
  - AC-2: Pinned safe quality checks and relevant existing local provider/HTTP checks are observed or explicitly blocked; no browser PASS inferred from HTTP.
  - AC-3: Human setup is limited to a fresh real recipient account when hosted signup/mail is checked and an existing administrator session for read-only navigation; synthetic local roles require no external accounts.
  - AC-4: Evidence and remaining checks are explicit; passwords/tokens/raw logs stay out of Git.
  - AC-5: All 165 original IDs have an explicit result and evidence or exact remaining step. Composite criteria are not passed by partial checks; physical-device and browser behavior are not inferred from HTTP or unit tests.
  - AC-6: N18 covers GET status without collection, authenticated same-origin POST with derived scope and shared five-second cooldown, unauthorized/foreign-origin denial and disabled configuration. Preserve separate saved-data GET refresh behavior.
- Required verification: DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL unset NEXT_TELEMETRY_DISABLED=1; npm ci; npm run verify; existing guarded local integration suites as applicable.
- Approval boundaries: The current user request authorizes local preparation and synthetic verification. Real hosted account creation/password entry is performed by the user. No hosted mutation or paid service is implied.
- ExecPlan: ../../docs/exec-plans/78-final-submission-qa.md
- Evidence: ../evidence/78-final-submission-qa.md

## Checkpoint

- State: implementing
- Branch: chore/78-final-submission-qa
- Last remote checkpoint SHA: fe9e7d5cb116d0b48bdb23fe426a770cf59d454e
- Last verified commit SHA: fe9e7d5cb116d0b48bdb23fe426a770cf59d454e for exact-head Linux CI, 26 loopback provider/HTTP/freshness/closure/race suites and the limited CUA journeys recorded in Evidence; no full165-row PASS.
- Last completed milestone: N18 updated and mirrored; current18 core plus8 added suites all pass. Current CUA covers additional question conflict/answer types/image/acceptance/evaluation/history/pagination/keyboard paths; first fixture cleanup verified0/0/0 and51 migrations. User reports actual mobile journey has no problem. Production RSS and two school originals checked. Controlled local mail-error and nickname/proof/health edge cases executed.
- Next exact action: Finish synthetic PDF reviewer and controlled health/recovery observations, clean both owned fixture/error listeners, then reconcile all165 IDs with exact methods/remaining steps and update Draft PR80. #81 repaired both #79 assertions; their current re-runs pass.
- Blockers: Physical-phone and unaided-human usability checks need human observations. PPT/report/form/video and actual submission are deferred by the user. New-pin scheduled-run evidence remains to be checked.
- Checks still required: Per-row reconciliation; uncovered browser/exception/admin checks; current-version scheduled runs; scoped final-head CI and review. Broader hosted mutations remain forbidden; the separately authorized #81 notice rollout is complete.

## Implementation discoveries

- 2026-10-29 continuation: User explicitly approved full checklist execution and N18 correction, then deferred PPT/report work. Merged current main 2287b404 into this existing Draft PR branch without rewriting history; merge commit 5dbab93a695f54e5dc548857d03abad368fe58fb changes no runtime relative to main. The previously owned, cleaned QA81 stack may be restarted after loopback/config/hash guards; no arbitrary volumes may be adopted. Browser access was disabled, then became available after the user re-enabled it.

- 2026-10-29: Primary checkout contains unrelated uncommitted collector changes and is behind current main. Preserve it; use the attached worktree.
- 2026-10-29: Connected cloud inventory contains only aichive-demo and notice_all. Neither is a disposable write-QA target.
- 2026-10-29: Docker was stopped; installed runtime launched. Sandbox cannot access its named pipe, so narrowly scoped Docker/local tests require approved host execution.
- 2026-10-29: Existing local helpers require generated issue28-<12 hex> stack tags. Reuse this validated shape with a newly generated identity; never adopt older volumes.
- 2026-10-29: Windows reserves 3100; generated local app/confirmation callback moved to 13100. Notice provider/HTTP expectations predate collection-health table and disabled refresh route; failures retained in Evidence and follow-up #79.
