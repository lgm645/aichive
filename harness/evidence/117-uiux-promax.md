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
