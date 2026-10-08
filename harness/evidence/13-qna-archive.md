# Evidence #13: Q&A Knowledge Archive

Authority: [Task](../tasks/13-qna-archive.md). Approach: [ExecPlan](../../docs/exec-plans/13-qna-archive.md). Evidence is observed against a commit or explicitly identified pending diff; no production or real scraping.

## M0 merged baseline

```yaml
recorded_at: 2026-10-08T20:39:50+09:00
subject_commit: 60e5dfbf5143f7485a9e694db704214319904f94
environment: Windows PowerShell; Node 24.11.1; npm 11.6.2; read-only Git/GitHub inspection
check: merged baseline and Issue/branch preflight
command: git fetch origin --prune; git switch main; git pull --ff-only origin main; rev-parse/status/diff --cached/ls-remote; GitHub PR/Issue/ref/actions/open-issues REST
result: PASS
exit_code: 0
acceptance_criteria: [AC-8]
observed: local main/origin main/actual GitHub main all equal subject. Worktree/index/untracked empty before changes. PR 12 merged at subject; Issue 11 closed completed; old remote verification branch absent. Main Harness quality run 37769316866 success with exact subject. No open Issue existed; created Issue 13 then pushed feat/13-qna-archive from subject. Runtime matches pins.
evidence: https://github.com/lgm645/aichive/actions/runs/37769316866
limitations: Connector access returned 404/422; existing Git credential accessed REST without printing credentials. Initial sandbox fetch denied Git metadata; approved escalation succeeded. Main scraper schedule failures predate this task; scraping not run. Implementation/local/provider/browser checks still NOT_RUN.
```

M1-M8 checks remain NOT_RUN until recorded below. Independent review and production deployment are outside this executor's authorized stopping point.
