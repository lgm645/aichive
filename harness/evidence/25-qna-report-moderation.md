# Issue #25 observed evidence

[Task contract and policy gate](../tasks/25-qna-report-moderation.md) and [ExecPlan/access map](../../docs/exec-plans/25-qna-report-moderation.md) own scope and approach. This first milestone contains documentation only. It is blocked on explicit human policy decisions, not ready-for-review. No report/moderation behavior is implemented or verified.

```yaml
recorded_at: 2026-10-11T01:33:00+09:00
subject_commit: 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c
environment: Windows PowerShell; Node 24.11.1; npm 11.6.2; read-only Git/GitHub inspection
check: assigned-base and shared-state preflight
command: git status --porcelain=v2 --untracked-files=all; git diff --cached --name-only; git rev-parse main origin/main HEAD; git branch --list; git ls-remote origin refs/heads/main refs/heads/feat/25-qna-report-moderation; authenticated GitHub REST Issue/comments/main/pulls/actions reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Local main, origin/main, actual remote main and GitHub main all match the subject SHA. Initial working tree/index/untracked list is empty. Assigned feature branch was absent locally and remotely; no matching PR. Issue 25 is OPEN, with zero comments. Exact main push Harness quality run 38065458522 is completed/SUCCESS. Assigned branch was then created from this verified base.
evidence: https://github.com/lgm645/aichive/actions/runs/38065458522
limitations: Baseline CI is not Issue 25 implementation evidence. Initial sandbox Git network attempt failed and gh was unavailable; authenticated REST plus permitted git ls-remote supplied the actual observations. Credential values were suppressed and no credential file was written.
```

```yaml
recorded_at: 2026-10-11T01:33:00+09:00
subject_commit: 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c plus the three new policy/discovery records
environment: read-only source/SQL/canonical-document analysis; no DB connection
check: complete access-surface discovery and mandatory policy gate
command: inspect AGENTS, SPEC, WORKFLOW, database/security/architecture rules, Issue 25, existing task/evidence/decision records and Q&A/Auth SQL/services/routes/storage/fixture interfaces
result: PASS
exit_code: null
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: ExecPlan enumerates current/search/detail/direct RPC overloads, question/answer history, accepted revisions, current/historical evidence metadata and direct Storage policy, private state/helper grants and all affected writes. No preexisting visibility state exists; non-key hiding cannot serialize with existing parent KEY SHARE alone. Task distinguishes approved tombstone/restore/capability/privacy/audit/no-automatic-sanction constraints from unresolved PG-1–PG-6 and provides concrete choices.
limitations: Discovery is an inspection result, not runtime/SQL-security PASS. Policy proposals are not HUMAN_APPROVED and no ambiguous behavior, SQL, source, fixture or SPEC changes were made.
```

```yaml
recorded_at: 2026-10-11T01:33:00+09:00
subject_commit: 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c plus documentation-only proposal
environment: executor policy boundary
check: reporting/moderation implementation and acceptance behavior
command: none; Issue mandatory design/approval gate and user's PRODUCT POLICY GATE/STOP instructions
result: BLOCKED
exit_code: null
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10]
observed: PG-1–PG-6 need human approval before affected implementation. No report workflow, queue, moderation action, hidden/restore/history/media protection or migration has been implemented. User-facing usable reconsideration channel is unresolved; a placeholder contact is not a solution.
limitations: Implementation full npm ci/tests/typecheck/build/audits, actual Supabase/PostgreSQL/concurrency/HTTP/Edge/mobile/recovery/regression checks and exact final code CI are NOT_RUN. No independent review, PR, merge, Issue closure, branch deletion, production deployment/migration, DB reset or scraping was performed.
```

```yaml
recorded_at: 2026-10-11T01:37:15+09:00
subject_commit: 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c plus the three new policy/discovery records
environment: Windows; Node 24.11.1/npm 11.6.2; safe memory environment; existing installed dependencies
check: first documentation Harness validation
command: npm run check:harness -- --fixtures
result: FAIL
exit_code: 1
acceptance_criteria: [AC-10]
observed: All 52 deterministic dependency fixtures passed. New Task Evidence field used a Markdown link; the checker expects the raw matching relative evidence path. Corrected that field; a successful rerun is still required.
limitations: No implementation was executed. npm ci is deferred to the approved implementation phase; this documentation inspection uses the existing pinned local runtime/dependencies.
```

The policy checkpoint's own full SHA, remote confirmation and exact CI must be observed after commit. A record cannot truthfully include its own future commit SHA. Future evidence updates will carry previously confirmed SHAs; GitHub branch HEAD and its exact Actions run identify the latest published record snapshot.

```yaml
recorded_at: 2026-10-11T01:39:08+09:00
subject_commit: 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c plus the three new policy/discovery records
environment: Windows; pinned Node/npm; safe memory environment; read-only documentation consistency inspection
check: policy proposal and access-map corrections
command: compare proposals with SPEC/Issue and actual SQL/Storage SDK source; npm run check:harness -- --fixtures; git diff --check; scoped protected-path and secret-pattern inspection
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Harness rerun passed 13 task contracts/local links and all 52 fixtures after correcting the raw Evidence field. Scope is exactly three new documentation files; protected SQL/hash inventory, src, SPEC, dependencies and workflows are unchanged. No scoped secret-pattern finding. Documentation QA corrected currentness RPC to uuid[], removed nonexistent answer-search wording, specified private owner-route discoverability, preserved recourse for each distinct action and allowed bounded unresolved-case supplements. Signing visible evidence and accessing a pre-hide-issued signed URL remain explicitly unverified risks.
limitations: Final adjusted records need a final Harness/diff rerun before commit. This is documentation QA, not independent feature review or implementation/runtime verification. Exact checkpoint remote SHA/CI follows commit.
```

```yaml
recorded_at: 2026-10-11T01:39:52+09:00
subject_commit: 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c plus final policy/discovery records only
environment: Windows; Node 24.11.1/npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; telemetry disabled
check: final policy checkpoint local validation
command: npm run check:harness -- --fixtures; git diff --check; compare tracked base diff and exact untracked paths; scoped secret-pattern scan
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Adjusted documents pass Harness, all 13 task contracts/local links and 52 fixtures. Exactly the three requested record paths are new; the protected tracked tree is byte-for-byte unchanged. No scoped secret-pattern or whitespace finding. No feature/migration/test/fixture/dependency/workflow/SPEC change exists.
limitations: Documentation-only local verification does not fulfill implementation acceptance criteria. Publish and observe the exact remote checkpoint/CI before stopping for policy approval.
```

```yaml
recorded_at: 2026-10-11T01:44:10+09:00
subject_commit: 837a8d6c2adabfacdc1eb1afd095fec537496591
environment: scoped Git push/remote/GitHub metadata; Linux Actions safe memory workflow
check: first policy checkpoint publication and CI dispatch
command: git add -- the three explicit record paths; git diff --cached --check; git commit; git push -u origin feat/25-qna-report-moderation; git ls-remote origin refs/heads/feat/25-qna-report-moderation; authenticated GitHub branch/workflow-dispatch/run reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Three documentation-only files were committed/pushed; local, actual remote and GitHub feature branch match the subject SHA, and the worktree was clean. Existing CI triggers only main push/PR plus workflow_dispatch, so the unchanged safe Harness workflow was manually dispatched with HTTP 204; run 38068666286 matches this full SHA. Observed CI install/Harness/typecheck steps passed; the overall run is still in progress at this record time.
evidence: https://github.com/lgm645/aichive/actions/runs/38068666286
limitations: This PASS is publication/dispatch, not final CI SUCCESS. CI runs existing regression checks, not new moderation behavior; actual feature/security/HTTP/Edge/migration tests remain unimplemented and NOT_RUN. No PR was created.
```

```yaml
recorded_at: 2026-10-11T01:45:33+09:00
subject_commit: 837a8d6c2adabfacdc1eb1afd095fec537496591
environment: Linux GitHub Actions; pinned Node/npm; safe in-memory database; no production secrets or scraping
check: exact first policy checkpoint CI
command: authenticated GET actions/runs filtered by branch and full subject SHA; earlier job-step reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Run 38068666286 completed/SUCCESS at exactly the subject SHA. Existing Harness quality job executes npm ci --no-audit --no-fund, Harness, typecheck, full existing tests and production build. No implementation or protected-area change was introduced; only the three policy/discovery documents are in the base diff.
evidence: https://github.com/lgm645/aichive/actions/runs/38068666286
limitations: This is exact documentation-checkpoint CI, not a final feature-code CI or moderation acceptance/security proof. Full/production npm audit and isolated feature provider/concurrency/HTTP/Edge/recovery remain NOT_RUN. Final metadata-only commit/push/remote/CI and clean OPEN/no-PR snapshot must be observed separately after this record is written. Policy approval and independent implementation review remain unestablished.
```
