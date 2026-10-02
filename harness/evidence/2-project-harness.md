# Verification evidence: Issue #2

Concise observed results only. Task: [2-project-harness](../tasks/2-project-harness.md). Evidence records identify the tested snapshot; later metadata commits do not silently become tested commits.

## Read-only preflight

- recorded_at: 2026-10-02T14:51:50+09:00
- subject_commit: 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef (pre-edit checkout)
- environment: Windows; Node 24.11.1; npm 11.6.2; no DB commands
- check: branch, clean status, runtime, remote refs, Issue identity
- command: git status --short; git branch --show-current; git rev-parse HEAD; git ls-remote origin refs/heads/main refs/heads/chore/project-harness; node --version; npm --version; authenticated read-only GET of Issues 1 and 2
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-5
- observed: Clean chore/project-harness; local/remote HEAD both 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef. Main is 932828fdc44bd4e07e557c70433adb308004496c. Issue #2 owns the harness; #1 is an existing PR. Runtime matches the approved pin.
- evidence: https://github.com/lgm645/aichive/issues/2
- limitations: Application checks were not run in preflight. No production, deployment, or security audit result is asserted. Credentials used for metadata access were not displayed or persisted.

## Documentation remote checkpoint

- recorded_at: 2026-10-02T15:10:39+09:00
- subject_commit: da167960bfc6f4deb2a6d525b3b0a078d34e432b
- environment: Windows; Git; no database commands
- check: scoped documentation checkpoint
- command: git diff --cached --check; git commit; git push origin chore/project-harness; git rev-parse HEAD; git ls-remote origin refs/heads/chore/project-harness
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-5, AC-6
- observed: Thirteen new guidance/task/evidence files committed; local and remote SHAs both da167960bfc6f4deb2a6d525b3b0a078d34e432b. Forbidden-area diff was empty.
- evidence: https://github.com/lgm645/aichive/commit/da167960bfc6f4deb2a6d525b3b0a078d34e432b
- limitations: This milestone did not yet contain the checker/CI or application-check evidence.

## Implementation pre-checks

- recorded_at: 2026-10-02T15:10:39+09:00
- subject_commit: da167960bfc6f4deb2a6d525b3b0a078d34e432b plus the scoped, uncommitted checker/templates/bootstrap changes
- environment: Windows; Node 24.11.1; npm 11.6.2; explicit pglite/memory configuration and no DATABASE_URL
- check: locked installation, checker behavior, scope, and metadata
- command: npm ci --no-audit --no-fund; npm run check:harness; disposable PowerShell fixture checks; non-root lockfile-entry comparison; forbidden-path git diff; git diff --check; git check-ignore --no-index --verbose -- .env.production .env.staging .env.test
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-5
- observed: Existing locked installation succeeded. Harness passes on the repository and valid fixture; missing Outcome, broken local link, tracked environment file, adapter DB import and client DB import are rejected. All non-root locked package entries and forbidden tracked files are unchanged. Environment filename variants are ignored.
- evidence: Focused checks executed locally; fixtures were outside the repository and removed after use.
- limitations: A first Node-based fixture-copy attempt crashed before check results; native PowerShell fixture operations completed all six checks. No fixture helper/raw logs are committed. Typecheck/tests/build and Linux CI are still outstanding at this checkpoint. Existing action v7 tags were verified through authenticated read-only GitHub metadata.
