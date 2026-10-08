# Evidence: Issue #11 Member Verification

## M0 baseline preflight

```yaml
recorded_at: 2026-10-08T10:56:11+09:00
subject_commit: afa896ad81ea1d5a2fe9af5e7e892a7f25618467
environment: Windows; Node 24.11.1; npm 11.6.2; no DB writes
check: merged-baseline preflight
command: git fetch origin --prune; status/branch/ls-remote; GitHub REST PR 10 / Issue 9 / commits main / Actions; git diff --stat main feat/9-auth-account-profile; git switch main; git pull --ff-only origin main
result: PASS
exit_code: 0
acceptance_criteria: [AC-7, AC-8]
observed: PR 10 merged 2026-10-08T01:37:39Z to subject SHA; Issue 9 closed completed; local main/origin/main/GitHub main equal; old local feature tree equal; old remote branch absent; clean worktree/index/untracked. Main Harness quality successful at exact SHA.
evidence: https://github.com/lgm645/aichive/actions/runs/37713870669
limitations: No verification workflow implemented by this baseline check. Historical scrape runs failed on earlier SHA; not invoked here.
```

Initial Docker Linux daemon probe failed (missing named pipe); `docker desktop start` subsequently returned successful startup request. Actual healthy daemon/Storage integration is not inferred. Shell sandbox failed before commands with ACL helper error; escalation permitted scoped execution. GitHub CLI absent/connected GitHub repository reads 404; existing Git credential-backed REST calls succeeded, credentials suppressed.

## Implementation decisions

- Human 2026-10-08: revoked members may not reapply in MVP. Record in Task, preserve SPEC and independent restriction/lifecycle axes.
- All implementation/live/full-check results after M0 are NOT_RUN until individually observed. Model tests are never counted as actual Supabase evidence.


## M1 model

```yaml
recorded_at: 2026-10-08T11:00:13.6604783+09:00
subject_commit: 7954908befdce8331548c8b45d6041ded06d1640 plus uncommitted 008/model-test/checksum diff
check: private model and migration recovery
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-model.test.ts tests/auth/migration.test.ts
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-3, AC-7]
observed: 5 tests passed; 0 failed/skipped. Private reads denied for anon/member/reviewer, admin capability insufficient, explicit reviewer accepted, duplicate pending and identity/reopening rejected; failed migration atomic and retryable; existing account/notice preservation/checksums verified.
limitations: Synthetic auth/PGlite model only; not live Supabase or implemented applicant/reviewer workflow.
```

M0 harness PASS: 6 contracts and 52 deterministic boundary fixtures. npm ci --no-audit --no-fund PASS (79 packages); Node/npm pins matched. Docker Linux 29.8.2 observed healthy after startup.

## M2 applications

```yaml
recorded_at: 2026-10-08T11:03:07.1309010+09:00
subject_commit: 182282662763fb764fccedd7311c3cddede4aedf plus uncommitted 009/service/lifecycle-test diff
check: applicant lifecycle, expiry, authorization and DTO
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-applications.test.ts tests/auth/verification-model.test.ts; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-4, AC-6]
observed: 4 focused tests passed, 0 failed/skipped; create/duplicate/cancel/new application, guest/unconfirmed/wrong/withdrawn/verified/revoked denial, minimal DTO and idempotent operator expiry. Typecheck passed.
limitations: Model only; upload/finalize/reviewer UI/live integration not yet verified.
```

Dedicated local Supabase start including Storage exit 0; generated values suppressed. Actual workflow integration remains NOT_RUN.
