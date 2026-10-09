# Issue #17 evidence

This file records observations for [Task #17](../tasks/17-qna-revisions.md). No implementation/review/release success is inferred from this initial preflight.

## Preflight

```yaml
recorded_at: 2026-10-09T22:44:53+09:00
subject_commit: b4a204ad6495f96bcf607742660812763b119788
environment: Windows; Node 24.11.1; npm 11.6.2; no DB connection
check: Issue, canonical documents, Git and runtime preflight
command: GitHub Issue 17/comments; git status --short --branch; git rev-parse HEAD/main/origin/main; git ls-remote origin refs/heads/main refs/heads/feat/17-qna-revisions; git fetch origin main; node --version; npm --version
result: PASS
exit_code: 0
acceptance_criteria: [AC-8]
observed: Issue open with no comments; clean main at exact supplied SHA; remote main matches; feature branch absent; branch created from fetched origin/main; prescribed runtime matches.
evidence: https://github.com/lgm645/aichive/issues/17
limitations: implementation checks pending.
```

```yaml
recorded_at: 2026-10-09T22:44:53+09:00
subject_commit: b4a204ad6495f96bcf607742660812763b119788
environment: Windows; Docker Linux server; Supabase CLI 2.120.0
check: isolated local prerequisites
command: docker version --format '{{.Server.Os}}'; docker ps --format '{{.Names}} {{.Status}}'; node node_modules/supabase/dist/supabase.js --version
result: PASS
exit_code: 0
acceptance_criteria: [AC-6, AC-7]
observed: Linux Docker server available; no containers running; pinned CLI present.
evidence: concise command observations above
limitations: local stack, migrations and live behavior not yet established.
```

```yaml
recorded_at: 2026-10-09T22:44:53+09:00
subject_commit: b4a204ad6495f96bcf607742660812763b119788
environment: GitHub Actions Ubuntu; repository-pinned Node; memory DB
check: exact main Harness quality CI
command: GitHub Actions browser inspection; fetch_workflow_run_jobs(37935656549)
result: PASS
exit_code: null
acceptance_criteria: [AC-8]
observed: main push run 48 references exact b4a204ad6495f96bcf607742660812763b119788; completed successfully; install/harness/typecheck/test/build steps all SUCCESS.
evidence: https://github.com/lgm645/aichive/actions/runs/37935656549
limitations: feature branch implementation and local integration untested.
```

## Foundation observations

```yaml
recorded_at: 2026-10-09T23:00:38+09:00
subject_commit: 2314eb994b1cc282e9a31581f58407c5b7b94c9d plus uncommitted forward migrations 025/026 and Q&A service/form/read tests
environment: Windows; Node 24.11.1; npm 11.6.2; PGlite memory; dedicated loopback Supabase
check: locked install, local prerequisites, audits, revision memory checks and typecheck
command: npm ci --no-audit --no-fund; repository pinnedCli local start with excluded optional services; npm audit --json; npm audit --omit=dev --json; node --import tsx --test --test-concurrency=1 tests/qna/revisions.test.ts; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-8]
observed: locked install 80 packages; local stack start exit 0; full/production audits each 0 vulnerabilities at every severity; seven revision tests passed; types passed. Existing archive/schema and read/answer focused runs each 5/5 PASS.
evidence: concise observations above
limitations: memory tests do not establish real concurrency or provider/storage/HTTP/Edge behavior; full regression still running.
```

- Retained repair evidence: first focused run 4/7 PASS, 3 FAIL due to invalid PL/pgSQL local-variable qualification (42P01); replaced it with unambiguous clean_title/clean_body variables, rerun 7/7 PASS. Initial typecheck found missing fixture row typing; corrected, subsequent typecheck PASS.
- Harness first attempt FAIL: strict checkpoint fields require plain full SHA/branch and a relative Evidence path; formatting fixed. All 52 boundary fixtures themselves passed.

## Pending observations

- Main CI access discovery: combined legacy statuses empty; unauthenticated REST 404; credential-helper extraction rejected by automatic approval review and never executed. Browser + connector then established main CI PASS above.
- Full memory regression: PASS, 126/126 tests in 37 files, 0 failed/skipped, TEST_CONCURRENCY=2; includes Auth, Verification, Q&A and Notices. Harness plus all 52 fixtures PASS after checkpoint-field formatting repair. Observed at 2026-10-09T14:02:47.000Z on 2314eb994b1cc282e9a31581f58407c5b7b94c9d plus the foundation diff described above.
- Exact feature CI and independent review: NOT_RUN; implementation continues.
- Topic-preservation method: human approved guidance plus mandatory UI/server/RPC confirmation; no semantic classification or blanket edit restriction. Confirmation cannot objectively guarantee topic preservation.

## UI and actual local verification checkpoint

```yaml
recorded_at: 2026-10-09T23:28:16+09:00
subject_commit: 29baea124436cb9d0439af5ce1ccbe13bd32c03c plus edit/delete/history UI and scoped integration suites
environment: Windows; Node 24.11.1; npm 11.6.2; isolated Supabase PostgreSQL/PostgREST/Auth/Storage and production Next HTTP on loopback
check: actual revision/provider/HTTP behavior and related regressions
command: npm run build; npm run test:qna:revisions; npm run test:qna:provider; npm run test:qna:revisions:http; npm run test:qna:http; npm run test:auth:local -- provider; npm run test:auth:local -- http; npm run test:verification:local
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-8]
observed: production build passed; revisions provider 7 groups, revisions HTTP 4 groups, existing Q&A provider 7 groups/HTTP 5 groups, Auth provider 7 groups/HTTP 4 groups and Verification 13 checks passed. Real independent edit/edit and both first-answer/delete lock orders serialize correctly; historical PNG/JPEG bytes persist; role/storage bypasses deny; safe DTOs and withdrawal attribution persist; bounded public history, server confirmation, Unicode/XSS and native form errors observed.
evidence: concise PASS group observations; synthetic fixture cleanup completed
limitations: Edge/mobile and final feature-head CI pending; this is the explicitly described uncommitted UI/test diff.
```

```yaml
recorded_at: 2026-10-09T23:28:16+09:00
subject_commit: 29baea124436cb9d0439af5ce1ccbe13bd32c03c plus tests/qna/integration/revision-migrations.ts
environment: isolated loopback PostgreSQL; two generated disposable scratch databases; pinned Supabase CLI 2.120.0
check: populated forward migrations and backup recovery
command: pinnedCli migration up --local (twice); npm run test:qna:revisions:migrations
result: PASS
exit_code: 0
acceptance_criteria: [AC-3, AC-4, AC-5, AC-6]
observed: local ledger applied 025/026 and repeated without reapplication. Scratch baseline 001–024 contained Auth, Verification, Notice/subscription and Q&A official-evidence fixtures. Deliberate failure of each forward migration rolled back schema/RPC/ledger; canonical retry/repeat and pre-feature pg_dump/pg_restore recovery preserved all 19 prior table snapshots, publication/first-seen times and exact initial backfill; new RLS/grants enforced. Generated scratch databases/files cleaned, repository local data retained.
evidence: PASS real revision migrations; PASS real revision recovery; PASS generated revision scratch databases/files cleaned
limitations: backup is synthetic and isolated; production restore/deployment was neither attempted nor authorized.
```

- Retained environment repair: ordinary sandbox production build FAIL on Windows Turbopack junction creation (access denied); the same safe-memory build with authorized elevated execution PASS.
- Retained test repairs: the first revision HTTP run expected adjacent React HTML text despite comment separators; display assertions now strip only HTML comments. A second run assumed withdrawn cookies always retain a JWT; it now accepts the observed withdrawn or unauthenticated denial after provider global logout. Both fixes were fixture expectations, with final 4 groups PASS.
- Retained recovery-fixture repairs: scratch fixture used a nonexistent subscription RPC, then omitted the rejected-application notice timestamp; corrected to the existing RPC and required notice timestamp. Final complete migration/recovery suite PASS.
- Edge: BLOCKED pending explicit permission for an isolated headless Edge alternative. Connected browser tool returned `Browser is not available: edge`; Chrome remains available for authenticated GitHub CI inspection.

## Final code candidate observations

```yaml
recorded_at: 2026-10-09T23:44:04+09:00
subject_commit: 2315be26962b63d079e3b8ae135ecc7cc17ebd93 plus 027, safe answer-page DTO/navigation, related ledger assertions, expanded revision checks and isolated Edge runner
environment: Windows; Node 24.11.1/npm 11.6.2; memory PGlite and dedicated loopback PostgreSQL/Supabase; production Next 16.3.8; installed Edg/154.0.4258.62 disposable profiles
check: final ordinary, actual revision and related Notice/Q&A behavior
command: pinnedCli migration up --local twice; npm run test:qna:revisions; npm run test:qna:revisions:migrations; npm run test:notices:local -- provider; npm run test:notices:local -- http; npm run check:harness -- --fixtures; npm run typecheck; TEST_CONCURRENCY=2 npm test; npm run build; npm audit --json; npm audit --omit=dev --json; npm run test:qna:revisions:http; npm run test:qna:revisions:browser; npm run test:qna:browser
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: new 027 application and repeat passed; revisions provider 8 groups/HTTP 4/Edge 6, existing Q&A Edge 7 and Notice provider 10/HTTP 7 groups passed. All 128 tests in 37 files passed, no failures/skips; types/build/harness and all 52 fixtures passed; full/production audits each zero vulnerabilities. Populated failure/retry/repeat/pg_dump-pg_restore recovery passed again for 025–027 with 19 prior table snapshots preserved.
evidence: concise PASS observations; ignored synthetic screenshot .recon/issue17-edge-history.png visually inspected at 390px
limitations: these checks cover the explicitly identified candidate diff; exact code/final metadata CI and fresh-context review pending.
```

- Deletion integration: actual absent public attribution becomes `none`; unreferenced historical reservations release, active claims persist until ordinary withdrawal cleanup, and surviving content remains `retained`. Memory checks also preserve nickname protection when only an answer survives. No Auth privilege axis changed.
- Navigation: an edited answer older than twenty stays on its original creation-order page; edit redirects and current-answer history links reach page 2 in actual HTTP/Edge.
- Edge permission resolved: human explicitly approved disposable headless Edge. Native author edit/no-op/conflict, guest/cross-author/unverified denials, answered required checkbox, allowed/forbidden deletion, corrupt-image denial, PNG/JPEG replacement/retention/type changes, real historical `decode()`, public 20/20/5 pages, inert Unicode/XSS, privacy and 390px no overflow observed. Generated profiles and synthetic fixtures cleaned.
- Retained regression repair: first Notice provider attempt FAIL at provider.ts:154 because it froze the total ledger at 24. It now compares every canonical migration version with the actual ledger, preserving frozen historical hashes. Rerun provider 10 groups and HTTP 7 groups PASS; production Notice behavior was unchanged.
- Historical image/privacy limitation: previously public content/evidence remains public in revision history. Author confirmation cannot objectively guarantee topic preservation. Reporting/moderation remains a follow-up Issue; no automatic semantic classifier or vote-reset rules were added.
- Existing operational limitation retained: an interrupted or failed upload compensation may leave private unpublished artifacts without an automatic cleanup worker. Normal compensation, detached-slot retry and attached-asset protection are covered; no worker/scheduler was added.

## Verified code checkpoint and review preparation

```yaml
recorded_at: 2026-10-10T00:06:06+09:00
subject_commit: 7fdcfc60e88ef9288726d8f2867424cc91fdbe7c
environment: GitHub Actions Ubuntu/pinned Node/memory DB; local Windows and dedicated loopback verification observations above
check: exact code CI, complete branch scope/security, remote equality and owned cleanup
command: scoped commit/push; git rev-parse HEAD; git ls-remote origin refs/heads/main refs/heads/feat/17-qna-revisions; git rev-list --left-right --count HEAD...origin/feat/17-qna-revisions; existing ci.yml workflow_dispatch; fetch_workflow_run_jobs(37948626557); git diff --check origin/main...HEAD; full changed-content seven-pattern scan; frozen-area comparisons; guarded local cleanup count query; owned server stop; pinnedCli stop
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: exact subject code run SUCCESS; every checkout/setup/install/harness/typecheck/test/build/post/complete step SUCCESS. Code is identical to the candidate diff observed above (128/128 local tests). Local/tracking/actual feature SHA equal with 0/0 ahead/behind and clean worktree; actual main remains the base. Complete 34-file range permitted; seven credential/private-key/personal-path patterns found zero matches. Historical 001–024, already-applied 025/026, Product Spec/PROJECT_STATE, Auth/Verification/Notice implementation, workflow and lockfile unchanged. Only related integration ledger/count assertions changed outside Q&A implementation.
evidence: https://github.com/lgm645/aichive/actions/runs/37948626557
limitations: independent review NOT_RUN; the following metadata-only head requires its own observed CI/remote confirmation before STOP, reported externally because self-referential Git metadata is impossible.
```

- Observed owned fixture cleanup counts: questions, answers, both revision tables, evidence slots/images, historical nickname reservations and generated Issue 17 scratch databases each zero. Generated Edge profiles cleaned; owned production server terminated and dedicated Supabase stopped with default backups preserved (exit 0). No reset or existing-data deletion.
- Acceptance evidence mapping: AC-1/2 provider/HTTP/Edge author states, attestation and real competing lock tests; AC-3 memory/provider/HTTP/Edge snapshots/no-op/conflicts/paging; AC-4 decoder/replacement/type/history bytes/storage/compensation tests; AC-5 public allowlists, raw denial, withdrawal and deletion attribution; AC-6 populated scratch failure/retry/ledger/recovery; AC-7 production HTTP/Edge/mobile plus existing regressions; AC-8 locked install/audits/all checks/scoped diff/exact code CI and final metadata confirmation.
- Four remotely verified non-rewritten checkpoints: Task/plan 2314eb994b1cc282e9a31581f58407c5b7b94c9d; foundation 29baea124436cb9d0439af5ce1ccbe13bd32c03c; UI/live suites 2315be26962b63d079e3b8ae135ecc7cc17ebd93; final code 7fdcfc60e88ef9288726d8f2867424cc91fdbe7c. Independent-review input is in the Task.
- PR creation, merge, Issue closure, deployment, production/notice_all access and real scraping: NOT_RUN as explicitly forbidden. No independent reviewer was invoked; user requested preparation and STOP.
