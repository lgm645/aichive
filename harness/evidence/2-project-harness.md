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
