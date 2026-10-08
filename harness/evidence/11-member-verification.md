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

