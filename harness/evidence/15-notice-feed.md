# Evidence #15: Personalized Notice Subscriptions + Unified Notice Feed MVP

Contract: [Task #15](../tasks/15-notice-feed.md). Plan: [ExecPlan](../../docs/exec-plans/15-notice-feed.md). Records describe observations, not intended results.

## M0 preflight

```yaml
recorded_at: 2026-10-09T02:58:41+09:00
subject_commit: d065f7a83572e24ea024159d10ab7da2e972d7cd
environment: Windows; Node 24.11.1; npm 11.6.2; no database writes
check: merged-baseline and actual Issue/branch discovery
command: git fetch origin --prune; git status --porcelain=v1 --branch; git rev-parse HEAD main origin/main; git ls-remote origin refs/heads/main refs/heads/feat/13-qna-archive; git switch main; git pull --ff-only origin main; GitHub browser PR/Issue/main/Actions/open-Issue inspection; git switch -c feat/15-notice-feed; git push -u origin feat/15-notice-feed; git ls-remote origin refs/heads/feat/15-notice-feed
result: PASS
exit_code: 0
acceptance_criteria: [AC-1]
observed: Local main, origin/main, actual Git remote main and GitHub main/PR merge link match the full subject SHA. Main worktree/index/untracked clean; one worktree. PR #14 MERGED; Issue #13 CLOSED(completed); feat/13-qna-archive deleted remotely and no local matching branch. Actual main includes Auth/verification/Q&A source/migrations. No open Issues; created actual Issue #15 and new unstacked feat/15-notice-feed, pushed/tracking and remote-confirmed at base SHA.
evidence: https://github.com/lgm645/aichive/actions/runs/37819318540 — actual main Harness quality completed successfully at d065f7a; https://github.com/lgm645/aichive/issues/15
limitations: Main quality CI is not new feature verification; no production operations or scraper workflow execution.
```

Initial sandbox Git FETCH_HEAD write and Docker named-pipe read were denied; authorized scoped escalated Git fetch/pull/push and Docker version subsequently PASS. Docker reports healthy Linux server; runtime pin matches. Connected GitHub app returns repository 404/issue-search 422; GitHub CLI absent. Automatic approval review rejected extracting Git credentials for REST as credential probing/unauthorized reuse; that command did not run and no credentials were read/output/stored. Existing authenticated GitHub browser safely supplies actual status and Issue creation; no outstanding environment blocker.

## Outstanding feature verification

M0 contract/plan/evidence diff: `npm run check:harness` PASS, eight contracts and 52 deterministic boundary fixtures. Initial Markdown Evidence field failed the checker; corrected to its required relative-path format and recheck PASS. `npm ci --no-audit --no-fund` PASS, 80 locked packages installed under Node 24.11.1/npm 11.6.2. No dependency/lockfile change.

M1-M8 unit/model, actual isolated provider/ingestion/browser/migration recovery, security/regressions, full verification and exact candidate/final CI: NOT_RUN at this preflight checkpoint. No feature completion claim.
