# Issue #19 verification evidence

Contract: [Task](../tasks/19-qna-acceptance.md). Approach: [ExecPlan](../../docs/exec-plans/19-qna-acceptance.md).

## Verified baseline

```yaml
recorded_at: 2026-10-10T02:41:19+09:00
subject_commit: 5df7a3f0ed05688608af07b9244c3fc18a203e82
environment: Windows; Node 24.11.1; npm 11.6.2; Docker Linux 29.8.2; no running local containers at preflight
check: remote baseline and merged main quality gate
command: git status --porcelain; git fetch origin main; git rev-parse main origin/main; git ls-remote origin refs/heads/main; GitHub Issue/PR/Actions reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-7]
observed: clean main, local/fetched/remote exact SHA match; PR 18 MERGED with that merge SHA; Issue 17 CLOSED completed; Issue 19 OPEN; exact main push CI completed success
evidence: https://github.com/lgm645/aichive/actions/runs/37967109934
limitations: baseline CI is not feature verification or release evidence; feature checks pending
```

GitHub CLI is unavailable on PATH; connector reads verified Issues/PR/CI and authenticated Git verified/fetched remote. No production endpoint or credential was read.

## Acceptance implementation milestone

```yaml
recorded_at: 2026-10-10T02:55:00+09:00
subject_commit: 580bfe024a29ba9d97d585fcc2ae29b61965b9de plus uncommitted acceptance schema/services/UI/tests diff
environment: Windows; Node 24.11.1; npm 11.6.2; memory PGlite and dedicated loopback Supabase/Docker
check: locked install; full tests; types/harness; current audits; actual provider and migration safety
command: npm ci --no-audit --no-fund; TEST_CONCURRENCY=1 npm test; npm run typecheck; npm run check:harness -- --fixtures; npm audit; npm audit --omit=dev; npm run test:qna:acceptance; npm run test:qna:acceptance:migrations
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
observed: locked install 80 packages; 133 tests/38 files PASS, zero failures/skips; typecheck PASS; harness/52 fixtures PASS; both audits zero vulnerabilities. Real local provider 8 groups PASS (direct RPC matrix, all transitions/replay/ABA, private history, independent accept/change/cancel/edit/restriction/withdrawal races, evidence/type edits, all paging boundaries). Forward CLI apply/repeat exit 0. Populated 027 scratch baseline preserved 22 prior table snapshots, 028/029 injected failure rolled back schema/RPC/ledger, retry/repeat succeeded; pre-feature and post-feature dump/restore-forward retained history/state/revisions/evidence. Scratch DBs and synthetic fixtures cleaned.
evidence: concise PASS output observed locally; no raw logs/keys retained in repository
limitations: production build/HTTP/Edge and regressions still required; this diff is not a committed CI result or independent review
```

Initial development checks found one test-stub Auth dispatch omission and TypeScript fixture row typing; corrected before full 133-test/type PASS. Harness initially rejected markdown-decorated machine fields; Task was restored to exact template field format and all fixtures/checks then passed.

## Recovery and repeated local verification

```yaml
recorded_at: 2026-10-10T03:51:00+09:00
subject_commit: 56a6a4b50d315fca03e55541aeb4bf91cdd9994d
environment: Windows; Node 24.11.1; npm 11.6.2; safe memory PGlite; dedicated loopback Supabase restored from existing backups
check: read-only continuation preflight and local quality gates
command: git status --porcelain; git diff; git diff --cached; git ls-files --others --exclude-standard; git rev-parse HEAD main origin/main; git ls-remote origin; GitHub Issue/Actions reads; npm ci --no-audit --no-fund; TEST_CONCURRENCY=1 npm test; npm run typecheck; npm run build; npm run check:harness -- --fixtures; npm audit; npm audit --omit=dev
result: PASS
exit_code: 0
acceptance_criteria: [AC-6, AC-7]
observed: initial HEAD and actual feature remote both 56a6a4b50d315fca03e55541aeb4bf91cdd9994d; no staged, unstaged or untracked work at recovery. Local/fetched/actual main remained 5df7a3f0ed05688608af07b9244c3fc18a203e82, its CI SUCCESS and Issue 19 OPEN. Locked install 80 packages; 133 tests/38 files PASS with zero failures/skips; types and production build PASS; harness 10 task contracts/52 fixtures PASS; current full and production audits zero vulnerabilities. Existing application/schema source was not changed during resume; subsequent diff adds two integration runners/scripts and operations documentation.
evidence: https://github.com/lgm645/aichive/actions/runs/37967109934
limitations: local application verification is distinct from exact feature commit CI; no production target or real scraping was used
```

The previous account's usage limit blocked starting Docker/integration checks. Continuation used the installed Docker Desktop and project-pinned CLI, restoring the existing dedicated stack without reset. Generated local keys remained in memory. `db push --local` was not used; pinned `migration up --local` apply/repeat both exited 0.

The resumed metadata initially used unsupported checkpoint state `verifying`; the harness rejected it. The task now uses the template's `implementing` state until it is ready for separate review, and the checker is rerun before checkpoint.

```yaml
recorded_at: 2026-10-10T03:51:00+09:00
subject_commit: 56a6a4b50d315fca03e55541aeb4bf91cdd9994d plus uncommitted acceptance HTTP/Edge runners and npm scripts
environment: dedicated localhost Supabase/PostgreSQL; Next production server localhost:3100; installed Edg/154.0.4258.62 with disposable synthetic contexts
check: actual acceptance DB, production HTTP and browser behavior
command: npm run test:qna:acceptance; npm run test:qna:acceptance:http; npm run test:qna:acceptance:browser
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
observed: provider 8 groups PASS including direct RPC eligibility/bypass, self selection/change/cancel/replay/ABA, immutable private events, accept/change/cancel/edit/restriction/withdrawal races, exact historical PNG/JPEG bytes and 0/1/20/21/41 paging. HTTP 4 groups PASS with real login cookies, same-origin/strict input denial, selected edits and snapshots, 41-answer navigation and withdrawn attribution. Edge 6 groups PASS with keyboard Enter selection, native self/change/cancel/stale feedback, exact snapshot image decode(), inert stored text, 41-answer pinned-plus-20/20/0 regular composition, 390px/320px no-overflow controls and withdrawal/eligibility. Synthetic fixtures and generated browser profiles cleaned.
evidence: concise observed PASS output; ignored synthetic .recon/issue19-edge-390.png and issue19-edge-320.png visually inspected
limitations: offset pages are deterministic for unchanged content, not a frozen view across intervening new answers or acceptance changes; acceptance is the author's choice and does not certify correctness
```

```yaml
recorded_at: 2026-10-10T03:51:00+09:00
subject_commit: 56a6a4b50d315fca03e55541aeb4bf91cdd9994d plus the developing acceptance Edge runner
environment: disposable headless Edge and local production HTTP
check: initial browser runner attempts before final passing run
command: npm run test:qna:acceptance:browser
result: FAIL
exit_code: 1
acceptance_criteria: [AC-4, AC-7]
observed: keyboard simulation initially targeted a background context and omitted standard Enter text; then the test tried to reselect an old answer on page 1 after cancellation had restored it to page 2. The runner now activates its target, sends native Enter text and follows ordinary pagination before reselection. Application and migrations were unchanged; the final complete 6-group run above PASS.
evidence: sanitized stage/source diagnostics only; synthetic fixtures cleaned on each attempt
limitations: repaired test-harness failures; no unresolved feature failure observed
```

```yaml
recorded_at: 2026-10-10T03:51:00+09:00
subject_commit: 56a6a4b50d315fca03e55541aeb4bf91cdd9994d plus uncommitted integration/documentation additions
environment: local Supabase; production HTTP; disposable Edge
check: immutable revision regressions and historical migration preservation
command: npm run test:qna:revisions; npm run test:qna:revisions:http; npm run test:qna:revisions:browser; compare migrations 001–027 with git show 5df7a3f0ed05688608af07b9244c3fc18a203e82; git diff --check
result: PASS
exit_code: 0
acceptance_criteria: [AC-3, AC-5, AC-6, AC-7]
observed: revision provider 8, production HTTP 4 and Edge 6 groups PASS; historical evidence, authorization/concurrency, 390px history and inert text retained. All 27 original migration texts equal verified main after line-ending normalization. Full branch diff leaves dependencies/lockfile, CI/security rules, Auth/Verification implementation, Notice and scraper/feed code unchanged. Synthetic fixtures/profiles cleaned.
evidence: observed concise PASS output and exact normalized source comparisons
limitations: remaining sequential existing archive/Auth/Verification/Notice and scratch recovery checks still pending at this record
```

## Final code, regressions and recovery

```yaml
recorded_at: 2026-10-10T04:00:00+09:00
subject_commit: a74b5f3b39125ed130b7a1867a1cf399f887a00a
environment: Windows Node 24.11.1/npm 11.6.2; dedicated loopback Supabase; Next 16.3.8 production localhost:3100; Edg/154.0.4258.62 disposable profiles
check: sequential affected existing features and repeated populated recovery
command: npm run test:qna:provider; npm run test:qna:http; npm run test:qna:browser; npm run test:auth:local -- provider; npm run test:auth:local -- http; npm run test:auth:local -- browser; npm run test:verification:local; npm run test:auth:local -- proof-browser; npm run test:notices:local -- provider; npm run test:notices:local -- http; npm run test:notices:local -- browser; npm run test:qna:acceptance:migrations
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-3, AC-4, AC-5, AC-6, AC-7]
observed: existing Q&A provider 7/HTTP 5/Edge 7 groups; Auth provider 7/HTTP 4 groups and browser signup-confirmation/recovery/actual expired OTP/verification/revoke/withdrawal; Member Verification 13 checks and proof Edge 8 checks; Notice provider 10/HTTP 7/Edge 11 groups all PASS. Real proof expiry, storage denial/cleanup, Notice IDs/first-seen/subscriptions/RSS/Unicode/catalog/mobile flows retained; Notice ingestion used synthetic stubs with zero upstream scraping. Repeated 028/029 scratch recovery PASS: 22 prior table snapshots unchanged after deliberate rollback, canonical retry/repeat and pre-feature dump/restore-forward; post-feature dump/restore retained acceptance chain/state and exact prior revision/evidence references. Generated scratch databases/files and all own synthetic fixtures/profiles cleaned.
evidence: concise observed PASS group output; recovery runner uses only three generated databases inside the guarded local PostgreSQL project
limitations: these are isolated synthetic local checks, not a production migration/restore/deployment; regression execution began before the code checkpoint with identical committed source and no intervening code changes
```

```yaml
recorded_at: 2026-10-10T04:00:00+09:00
subject_commit: a74b5f3b39125ed130b7a1867a1cf399f887a00a
environment: GitHub Actions Ubuntu/pinned Node/memory DB; no production secrets or services
check: exact final code CI and confirmed remote checkpoint
command: scoped commit/push; git rev-parse HEAD; git ls-remote origin refs/heads/main refs/heads/feat/19-qna-acceptance; existing ci.yml workflow_dispatch; Actions run and job/step reads for 37976429550
result: PASS
exit_code: 0
acceptance_criteria: [AC-7]
observed: exact code head run completed SUCCESS; checkout/setup/locked install/harness/typecheck/full tests/production build/post/complete steps all SUCCESS. Local and actual feature remote equal a74b5f3b39125ed130b7a1867a1cf399f887a00a; worktree/index clean at checkpoint. Actual main still 5df7a3f0ed05688608af07b9244c3fc18a203e82; PR 18 MERGED with that SHA; Issue 17 CLOSED; Issue 19 OPEN.
evidence: https://github.com/lgm645/aichive/actions/runs/37976429550
limitations: following metadata-only commit requires its own exact HEAD CI and remote/clean confirmation; reported externally because a Git record cannot contain its resulting SHA
```

```yaml
recorded_at: 2026-10-10T04:00:00+09:00
subject_commit: a74b5f3b39125ed130b7a1867a1cf399f887a00a
environment: local Windows; guarded loopback PostgreSQL; Git complete base-to-code range
check: full scope/security inspection, canonical ledger and owned resource cleanup
command: git diff --check 5df7a3f0ed05688608af07b9244c3fc18a203e82...HEAD; protected-area diff; normalized git-show comparison of migrations 001–027; seven-pattern added-content scan; guarded read-only ledger/fixture query; owned Next session interrupt and listener check; pinnedCli stop
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
observed: complete 25-file range stays in approved areas; protected implementation/spec/security/workflow/lockfile unchanged; all 27 frozen migration texts identical; seven credential/private-key/personal-path patterns zero matches. Actual local ledger exactly equals 29 canonical versions; immutable acceptance guard enabled. Own synthetic question/answer/revision/Auth fixtures and Issue 19 scratch DB counts zero. Owned localhost:3100 listener stopped; dedicated Supabase stop exit 0 with default backups preserved, no reset.
evidence: concise observed PASS checks; keys, DB dumps and raw logs never committed
limitations: changed-content scan is not a universal secret detector; independent review remains a separate NOT_RUN gate
```

Final cleanup query initially failed to compile because an ignored one-off TypeScript script used top-level await under CommonJS; wrapping it in an async function fixed the script, and the read-only ledger/cleanup confirmation passed. No application or committed test source changed after code CI.

Acceptance evidence mapping:

- AC-1: memory/provider direct RPC matrix plus real-cookie HTTP and independent Edge authority/eligibility controls; self acceptance included.
- AC-2: schema one-state-per-question, atomic select/change/cancel, independent identical/competing requests and continued later answers.
- AC-3: immutable private transition checks, exact actor/prior/current answer/revision chain, no-op/replay/ABA, neutral later-revision note and snapshot/image byte identity.
- AC-4: 0/1/20/21/41 provider/memory boundaries, 41-answer HTTP/Edge composition and history/edit navigation, keyboard status/alert and visual 390px/320px controls.
- AC-5: accepted official PNG to JPEG to opinion/experience revisions, changes and actual question/answer withdrawal/provider unlink preserve history/snapshots/attribution. Future moderation read-filter extension documented; no moderation implemented.
- AC-6: narrow RLS/grants/definer/allowlist, forged/absent/cross IDs, held edit/restriction/withdrawal race orders, frozen 001–027 and populated rollback/retry/ledger/dump-restore-forward.
- AC-7: locked install, 133/133 tests in 38 files, types/build/harness/52 fixtures, full and production audits zero, actual local suites and affected regressions, exact code CI above; final metadata head must be confirmed separately before STOP.

Remotely recoverable non-rewritten checkpoints: contract 580bfe024a29ba9d97d585fcc2ae29b61965b9de; transactional implementation 56a6a4b50d315fca03e55541aeb4bf91cdd9994d; final code/runners/operations a74b5f3b39125ed130b7a1867a1cf399f887a00a. Recovery initially found no uncommitted work. The only subsequent commit is these three task records.

Independent review: NOT_RUN, intentionally reserved for a separate fresh-context session. Review input is in the Task. PR creation, merge, Issue closure, branch deletion, deployment, production/notice_all access and real scraping: NOT_RUN as explicitly forbidden. Candidate verification does not imply merge or release. Final metadata-only CI/clean remote equality must be observed externally and included in the executor's final report; use [branch Actions](https://github.com/lgm645/aichive/actions/workflows/ci.yml?query=branch%3Afeat%2F19-qna-acceptance) to independently confirm the current head.
