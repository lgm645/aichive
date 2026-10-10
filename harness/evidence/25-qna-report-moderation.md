# Issue #25 observed evidence

[Task contract and policy gate](../tasks/25-qna-report-moderation.md) and [ExecPlan/access map](../../docs/exec-plans/25-qna-report-moderation.md) own scope and approach. The original first milestone below contains documentation only and was blocked on explicit human policy decisions. Those observations and original PASS/FAIL/BLOCKED/NOT_RUN meanings are preserved as historical evidence. On 2026-10-11 the final PG-1–PG-6 decision superseded policy-choice blockage; the current Task checkpoint owns the subsequently established mandatory Storage architecture gate. No report/moderation behavior is implemented or verified, and this is not ready-for-review.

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

## Approved resume observations — 2026-10-11

The following records add current observations without relabeling the original proposal or historical verification. Approval establishes authorized policy, not feature behavior. Detailed actual Storage characterization and the resulting unapproved solution proposal are recorded separately.

```yaml
recorded_at: 2026-10-11T03:53:02+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9
environment: resumed executor read-only Git/GitHub shared-state confirmation; existing safe Actions workflow
check: assigned feature checkpoint and exact prior final policy CI reconfirmation
command: confirm local branch/HEAD, actual remote/GitHub branch and unchanged main; inspect exact Actions run and initial worktree
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Existing feat/25-qna-report-moderation is retained at the full subject SHA; actual remote and GitHub branch match it. Main remains 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c and the initial resumed worktree was clean. Final policy-only checkpoint CI 38069047131 is completed/SUCCESS at exactly the subject SHA. Existing first checkpoint 837a8d6c2adabfacdc1eb1afd095fec537496591 and CI 38068666286 retain their original meaning.
evidence: https://github.com/lgm645/aichive/actions/runs/38069047131
limitations: Reconfirmed documentation/existing-regression CI is not final feature-code CI or moderation/security acceptance evidence. No independent review or PR is authorized.
```

```yaml
recorded_at: 2026-10-11T03:53:02+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus approved-policy records
environment: final human policy decision in the resumed implementation-executor session
check: exact PG-1–PG-6 authorization and preserved approval boundaries
command: compare final user instruction with canonical SPEC, Task, Evidence and ExecPlan; preserve historical proposals/checkpoints
result: PASS
exit_code: null
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10]
observed: PG-1 now requires only login, email ownership confirmation, active account and no operational restriction, without student/member verification or profile completion; qna_moderator remains explicit and existing general Q&A writing/evaluation permissions are unchanged. PG-2/PG-3/PG-5/PG-6 are approved with the Task's proposed supplements, rolling combined quotas, replay/no-op, states/lifecycle, distinct-action owner recourse and safe/private disclosure. PG-4 is conditionally approved for all current/historical/child/media/public surfaces, with mandatory actual Supabase Storage testing of pre-hide-issued Signed URLs and no AC-5 PASS while access survives. Additional architecture/permission/Storage changes require a concrete solution proposal and STOP. Original proposals and historical evidence remain preserved. The user authorizes the GitHub Issue policy record; publication must be observed separately.
limitations: PASS is receipt/recording of final authorization, not observed reporting/moderation behavior. No architecture/permission/Storage solution is approved; no feature source or moderation migration has been implemented. Independent review, PR creation, squash merge, Issue closure, branch deletion and production deployment remain unauthorized.
```

```yaml
recorded_at: 2026-10-11T03:53:02+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9
environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; NEXT_TELEMETRY_DISABLED=1
check: resumed pinned dependency installation
command: npm ci --no-audit --no-fund in the WORKFLOW safe environment
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: The resumed executor observed successful clean installation with the pinned runtime and safe in-memory environment. No dependency/lockfile/runtime/workflow change was made.
limitations: Installation does not verify moderation. Full/production audits and feature-specific full tests/typecheck/build/provider/HTTP/Edge/recovery/final code CI remain NOT_RUN until separately observed. No real scraping or production access occurred.
```

```yaml
recorded_at: 2026-10-11T03:55:30+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus approved policy records and tests/qna/integration/storage-visibility-probe.ts
environment: Windows pinned Node/npm; actual guarded loopback Supabase/PG/Storage; synthetic fixtures only; ledger 001–034
check: actual previously signed Storage bytes after visibility-predicate withdrawal
command: node --conditions=react-server --import tsx tests/qna/integration/storage-visibility-probe.ts
result: FAIL
exit_code: 1
acceptance_criteria: [AC-5, AC-9]
observed: Generated official Q&A PNG allows anon/authenticated/bulk signing and initially returns exact original bytes. With only the owned evidence row's attached predicate withdrawn, qna_evidence_is_public=false, anon SQL Storage SELECT returns zero, and new anon/authenticated download/sign attempts fail. All three pre-issued URLs still return HTTP 200 with original_bytes=true. The script reports BLOCKED AC-5; no Signed URL/token/key is logged. Owned state is restored in finally, helper becomes true, fixtures clean successfully, and generated account/Storage-object counts are zero. The separately started stack is then stopped with default backups preserved.
evidence: FAIL prior anon/authenticated/anon-bulk signed URL after read withdrawal: status=200, original_bytes=true; BLOCKED AC-5
limitations: This is existing Storage revocation characterization, not feature moderation hiding. The script requests failure status 2 for the blocker; the PowerShell command wrapper observed exit 1, recorded here rather than invented. No feature source, moderation migration or unapproved solution was implemented. Immediate legacy-token closure needs the separate vault/proxy/mapping/copy-and-retire architecture/permission proposal in ExecPlan; AC-5 cannot PASS.
```

```yaml
recorded_at: 2026-10-11T03:55:30+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus approved-policy/probe diff
environment: GitHub authenticated Issue update; credentials suppressed; no PR
check: final human approval and mandatory Storage blocker recorded in Issue 25
command: authenticated read current OPEN Issue; PATCH body preserving historical gate/ACs and appending final PG-1–PG-6 and observed Storage security gate; compare returned body exactly
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Issue objective now permits eligible email-confirmed active unrestricted members regardless of student/member verification. Historical proposal gate is explicitly historical; final human approval and actual old-URL byte access/STOP are appended. Exact response matches submitted body; Issue remains OPEN. SPEC/Task/Evidence/ExecPlan reflect the same final policy and preserved history.
evidence: https://github.com/lgm645/aichive/issues/25
limitations: Record publication is not implementation/security acceptance. No review/PR/merge/Issue closure/branch deletion/production action was authorized or executed.
```

```yaml
recorded_at: 2026-10-11T03:55:30+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus approved-policy/probe diff
environment: Windows; pinned runtime; safe memory target for tests/types; registry audit only
check: scoped checkpoint regression/type/audit checks
command: npm run typecheck; npm test; npm audit --json; npm audit --omit=dev --json
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Typecheck passed; all 147 tests in 40 discovered existing test files passed with no skips/failures. Full and production audit metadata both report info/low/moderate/high/critical/total=0. Dependencies and lockfile are unchanged. Actual probe is deliberately outside automatic *.test.ts discovery and reports the security blocker separately.
limitations: These are current checkpoint/unchanged-feature regressions, not unimplemented reporting/moderation acceptance. Build/final scoped validation and exact checkpoint CI are still pending at this record time; all feature AC gates remain outstanding.
```

```yaml
recorded_at: 2026-10-11T03:56:53+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus approved-policy/probe diff
environment: Windows restricted filesystem; pinned runtime; safe memory environment
check: first current checkpoint production build
command: npm run build
result: FAIL
exit_code: 1
acceptance_criteria: [AC-10]
observed: Turbopack failed creating the postgres package junction under .next with OS access-denied error 5. A read-only host process check confirmed zero Next start/dev processes. The same unmodified safe build is retried through the normal permission mechanism; no dependency/runtime/code workaround is introduced.
limitations: Raw panic logs are not committed. A successful rerun is required before build PASS; this does not alter the independently established Signed URL security blocker.
```

```yaml
recorded_at: 2026-10-11T03:57:51+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus approved-policy/probe/proposal diff
environment: Windows; pinned runtime; WORKFLOW safe memory target; authorized host build; no Next start/dev processes
check: production build retry and owned local-stack shutdown
command: npm run build through the normal permission mechanism; node --import tsx with pinnedCli(["stop"]) and CLI diagnostics suppressed
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: Unmodified production build compiled, completed TypeScript/static generation and finalized successfully. Only the sandbox junction failure was repaired by ordinary host permission. The verification-owned loopback Supabase was stopped using the default backup-preserving command; fixture state/content was already restored/cleaned. No new feature/route/migration/storage solution was implemented.
limitations: Build/stack shutdown do not resolve the actual pre-issued URL bypass. AC-5 remains blocked, implementation/SQL/security/HTTP/Edge/mobile/recovery acceptance remains NOT_RUN, and independent review readiness is unestablished.
```

```yaml
recorded_at: 2026-10-11T03:58:29+09:00
subject_commit: f0a429830ba3ae199277816b939f0f05cf496ca9 plus final approved-policy/probe/proposal checkpoint
environment: Windows; pinned runtime; safe memory environment; stopped verification-owned stack
check: final checkpoint Harness/scope/secret/protected migration integrity
command: npm run check:harness -- --fixtures; git diff --check; exact five-path scope comparison; git diff --exit-code against base for migrations/hash inventory/src/dependencies/workflows; scoped secret-pattern scan
result: PASS
exit_code: 0
acceptance_criteria: [AC-10]
observed: All 13 contracts/local links and 52 fixtures pass. Exactly SPEC/Task/Evidence/ExecPlan and the isolated Storage characterization script are changed. Protected 001–034 bytes and existing hash entries, feature src, dependencies/lockfile and workflows are unchanged. No scoped secret/whitespace finding. Original proposal/checkpoint/evidence records remain historical and preserved; current Task is blocked on the additional signed-URL closure approval.
limitations: This record precedes its own resulting checkpoint SHA/CI. Scoped commit/push/actual remote/exact CI and final clean OPEN/no-PR state must be confirmed after publication. No implementation/AC-5/review readiness PASS is claimed.
```
