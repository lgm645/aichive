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
- Remaining live acceptance, production build, exact feature CI and independent review: NOT_RUN; implementation continues.
- Topic-preservation method: human approved guidance plus mandatory UI/server/RPC confirmation; no semantic classification or blanket edit restriction. Confirmation cannot objectively guarantee topic preservation.
