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

## Pending observations

- Main CI access discovery: combined legacy statuses empty; unauthenticated REST 404; credential-helper extraction rejected by automatic approval review and never executed. Browser + connector then established main CI PASS above.
- All implementation acceptance checks, install/audit/regression/CI and independent review: NOT_RUN; implementation is pending.
- Topic-preservation method: human approved guidance plus mandatory UI/server/RPC confirmation; no semantic classification or blanket edit restriction. Confirmation cannot objectively guarantee topic preservation.
