# Evidence — Notice collection P0/P1

[Task](../tasks/36-notice-collection-reliability.md) · [Plan](../../docs/exec-plans/36-notice-collection-reliability.md) · [Issue36](https://github.com/lgm645/aichive/issues/36)

## Preflight

```yaml
recorded_at: 2026-10-19T23:52:00+09:00
subject_commit: f77815f1777e5afad14dd121a6a9eb075dc366cb
environment: Windows; Node 24.11.1; npm 11.6.2; no DB commands
check: remote main, working tree, existing work and incident steps
command: git status --short; git branch --show-current; git ls-remote origin refs/heads/main; GitHub open Issue/PR and run-job reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: clean worktree; main equals expected; prior branch and PR35 head 1a1ecd727cf1ce689ab735313fcb252008544af6 preserved; open Issues27/29/32 and PR35; new Issue36/branch created
evidence: https://github.com/lgm645/aichive/actions/runs/39249266124
limitations: run shows install success, db:init failure and skipped scrape; empty URL is supplied independent diagnosis, not a fresh secret read
```

The initial sandbox git remote read failed; an approved network-enabled git read/fetch succeeded. GitHub CLI is absent; connected GitHub tools perform issue/PR operations. No raw incident logs or secret values were retrieved.

## Implementation milestone checks

```yaml
recorded_at: 2026-10-20T00:07:00+09:00
subject_commit: b4a812636b8725cd67b27e98afc3ddb88cb9ce16 plus scoped uncommitted P0/P1 code/tests/docs
environment: Windows; Node 24.11.1; npm 11.6.2; explicit PGlite memory; DATABASE_URL empty; telemetry disabled
check: dependency installation and initial T1–T8 suite
command: npm ci --no-audit --no-fund; node --import tsx --test --test-concurrency=1 tests/scraper/configuration.test.ts tests/scraper/reliability.test.ts tests/scraper/refresh.test.ts
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: 80 packages installed; focused suite 9 tests, 9 pass, 0 fail/skip; 13 guarded CLI scenarios; all 11 source fixtures; DDL tripwire/read-only readiness; actual Route Handler cooldown contention/partial/failure
evidence: concise local test-run observation
limitations: npm ci first failed with sandbox EPERM and succeeded with approved escalation; no actual external connection; later metadata-type/repair-only assertions still require rerun
```

```yaml
recorded_at: 2026-10-20T00:07:00+09:00
subject_commit: b4a812636b8725cd67b27e98afc3ddb88cb9ce16 plus scoped uncommitted diff
environment: same safe memory environment
check: Harness and Typecheck
command: npm run check:harness; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: Harness 17 contracts and 52 fixtures PASS; Typecheck PASS after correcting test socket this annotation and the configuration helper environment input type
evidence: local commands
limitations: earlier Typecheck FAIL was test typing (implicit this and Next ProcessEnv.NODE_ENV augmentation), not a runtime result; corrected run passed; full tests/build still pending
```

## Unexecuted operational gates

```yaml
recorded_at: 2026-10-19T23:52:00+09:00
subject_commit: f77815f1777e5afad14dd121a6a9eb075dc366cb
environment: none
check: real PostgreSQL, Secret scope, live source/robots validation, operations recovery and independent review
command: none
result: NOT_RUN
exit_code: null
acceptance_criteria: [AC-1, AC-5, AC-8, AC-9]
observed: operations access and real collection are outside authorization; independent Reviewer receives the completed diff later
evidence: task approval boundaries
limitations: memory tests cannot establish actual DB connectivity/privileges/schema, deployment configuration or successful live collection
```
