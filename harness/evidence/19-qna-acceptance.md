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
