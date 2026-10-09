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
