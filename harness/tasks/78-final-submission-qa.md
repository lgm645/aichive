# Task #78: Isolated final-submission QA and account handoff

## Contract

- Issue: https://github.com/lgm645/aichive/issues/78
- Product requirement/decision: User requested agent-run functional verification and only human-required account/setup instructions; SPEC first-MVP journeys.
- Outcome: Dedicated local verification environment and concise account handoff, with observed current-code checks.
- Base commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17
- Dependencies: Pinned Node24.11.1/npm11.6.2/Supabase2.120.0; installed Docker; existing integration fixtures.
- Allowed modification areas: This Task, matching Evidence, docs/exec-plans/78-final-submission-qa.md, docs/development/QA_ACCOUNT_SETUP.md; ignored .recon/qa78 and newly generated .recon/issue28-* fixture/runtime files.
- Forbidden modification areas: Application/test sources, existing migrations, schema/policies, dependencies/lockfile, operational workflows, hosted data/accounts/credentials, notice_all, unrelated worktrees.
- Non-goals: Production test writes, real scraping, paid infrastructure, real proof decisions, SMTP changes, deployment/merge, weakening authorization.
- Acceptance criteria:
  - AC-1: Exact source, distinct worktree and fresh loopback-only stack identified; no hosted credentials or copied user data.
  - AC-2: Pinned safe quality checks and relevant existing local provider/HTTP checks are observed or explicitly blocked; no browser PASS inferred from HTTP.
  - AC-3: Human setup is limited to a fresh real recipient account when hosted signup/mail is checked and an existing administrator session for read-only navigation; synthetic local roles require no external accounts.
  - AC-4: Evidence and remaining checks are explicit; passwords/tokens/raw logs stay out of Git.
- Required verification: DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL unset NEXT_TELEMETRY_DISABLED=1; npm ci; npm run verify; existing guarded local integration suites as applicable.
- Approval boundaries: The current user request authorizes local preparation and synthetic verification. Real hosted account creation/password entry is performed by the user. No hosted mutation or paid service is implied.
- ExecPlan: ../../docs/exec-plans/78-final-submission-qa.md
- Evidence: ../evidence/78-final-submission-qa.md

## Checkpoint

- State: implementing
- Branch: chore/78-final-submission-qa
- Last remote checkpoint SHA: none
- Last verified commit SHA: 9b334c897ca1a22151c3c14489d8b26f41a64c17 for safe quality gate; no complete functional PASS.
- Last completed milestone: Locked install, 295 tests/typecheck/build passed; fresh local stack and built app running; minimum human account handoff written.
- Next exact action: Finish existing local integration suites, record failures and browser limits, then final evidence checkpoint.
- Blockers: none for independent setup; human real-email/password actions remain a later handoff.
- Checks still required: Remaining local integrations, authenticated browser journeys, human real-mail handoff, remote checkpoint.

## Implementation discoveries

- 2026-10-29: Primary checkout contains unrelated uncommitted collector changes and is behind current main. Preserve it; use the attached worktree.
- 2026-10-29: Connected cloud inventory contains only aichive-demo and notice_all. Neither is a disposable write-QA target.
- 2026-10-29: Docker was stopped; installed runtime launched. Sandbox cannot access its named pipe, so narrowly scoped Docker/local tests require approved host execution.
- 2026-10-29: Existing local helpers require generated issue28-<12 hex> stack tags. Reuse this validated shape with a newly generated identity; never adopt older volumes.
- 2026-10-29: Windows reserves 3100; generated local app/confirmation callback moved to 13100. Notice provider/HTTP expectations predate collection-health table and disabled refresh route; failures retained in Evidence and follow-up #79.
