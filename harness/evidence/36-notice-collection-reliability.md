# Evidence — Notice collection P0/P1

[Task](../tasks/36-notice-collection-reliability.md) · [Plan](../../docs/exec-plans/36-notice-collection-reliability.md) · [Issue36](https://github.com/lgm645/aichive/issues/36)

## Preflight

```yaml
recorded_at: 2026-10-19T23:52:00+09:00
subject_commit: f77815f1777e5afad14dd121a6a9eb075dc366cb
environment: Windows; Node 24.11.1; npm 11.6.2; no DB commands
check: remote main, working tree, existing work and incident steps
command: git status --short; git branch --show-current; git ls-remote origin refs/heads/main; GitHub open Issue/PR and run-job reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: clean worktree; main equals expected; prior branch and PR35 head 1a1ecd727cf1ce689ab735313fcb252008544af6 preserved; open Issues27/29/32 and PR35; new Issue36/branch created
evidence: https://github.com/lgm645/aichive/actions/runs/39249266124
limitations: run shows install success, db:init failure and skipped scrape; empty URL is supplied independent diagnosis, not a fresh secret read
```

The initial sandbox git remote read failed; an approved network-enabled git read/fetch succeeded. GitHub CLI is absent; connected GitHub tools perform issue/PR operations. No raw incident logs or secret values were retrieved.

## Implementation milestone checks

```yaml
recorded_at: 2026-10-20T00:07:00+09:00
subject_commit: b4a812636b8725cd67b27e98afc3ddb88cb9ce16 plus scoped uncommitted P0/P1 code/tests/docs
environment: Windows; Node 24.11.1; npm 11.6.2; explicit PGlite memory; DATABASE_URL empty; telemetry disabled
check: dependency installation and initial T1–T8 suite
command: npm ci --no-audit --no-fund; node --import tsx --test --test-concurrency=1 tests/scraper/configuration.test.ts tests/scraper/reliability.test.ts tests/scraper/refresh.test.ts
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: 80 packages installed; focused suite 9 tests, 9 pass, 0 fail/skip; 13 guarded CLI scenarios; all 11 source fixtures; DDL tripwire/read-only readiness; actual Route Handler cooldown contention/partial/failure
evidence: concise local test-run observation
limitations: npm ci first failed with sandbox EPERM and succeeded with approved escalation; no actual external connection; later metadata-type/repair-only assertions still require rerun
```

```yaml
recorded_at: 2026-10-20T00:07:00+09:00
subject_commit: b4a812636b8725cd67b27e98afc3ddb88cb9ce16 plus scoped uncommitted diff
environment: same safe memory environment
check: Harness and Typecheck
command: npm run check:harness; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: Harness 17 contracts and 52 fixtures PASS; Typecheck PASS after correcting test socket this annotation and the configuration helper environment input type
evidence: local commands
limitations: earlier Typecheck FAIL was test typing (implicit this and Next ProcessEnv.NODE_ENV augmentation), not a runtime result; corrected run passed; full tests/build still pending
```

## Committed implementation verification and retry

```yaml
recorded_at: 2026-10-20T04:54:03+09:00
subject_commit: 799b79f0617e4783bcd300c90eb54d8c8438cd0b
environment: Windows; Node 24.11.1; npm 11.6.2; PGlite memory; empty DATABASE_URL; TEST_CONCURRENCY=2
check: local full suite
command: npm test
result: FAIL
exit_code: null
acceptance_criteria: [AC-6, AC-9]
observed: at approximately 00:10 KST the existing tests/notices/requests.test.ts process terminated with V8 native assertion jit_page_->allocations_.erase(addr) == 1; earlier Notice/collector regressions passed; later new tests began
evidence: native WASM runtime failure, no application assertion at the failing boundary
limitations: original exec session became unavailable after continuation; no aggregate exit/count inferred. Retry the complete suite serially, preserving this failure.
```

```yaml
recorded_at: 2026-10-20T04:54:03+09:00
subject_commit: 799b79f0617e4783bcd300c90eb54d8c8438cd0b
environment: Linux GitHub Actions; pinned Node; PGlite memory, no production secrets
check: CI108 and scope review
command: Harness quality workflow; Git main-to-head diff and migration SHA256 checks
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: CI108 completed success; exact 23 files allowed; all 44 migration Git contents/canonical hashes and hash manifest unchanged; lockfile/dependency versions/source config/adapters/Auth/Q&A unchanged
evidence: https://github.com/lgm645/aichive/actions/runs/39275378458
limitations: CI is memory-only; self-review is not independent review. Small subsequent UI availability recovery requires its own checks.
```

## Original P0/P1 code verification (before F-01 review)

```yaml
recorded_at: 2026-10-20T04:59:00+09:00
subject_commit: 5ca5fba27488be854d1ae193cf93f8bba8f2d794
environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL empty; NEXT_TELEMETRY_DISABLED=1; TEST_CONCURRENCY=1
check: Harness, Typecheck, full tests including Notice regressions/T1–T8, Build
command: npm run check:harness; npm run typecheck; npm test; npm run build
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: Harness 17 task contracts/52 boundary fixtures; Typecheck clean; 53 files/202 tests, 202 PASS, 0 FAIL/skip; build compiled and generated 16 static pages plus existing dynamic routes
evidence: local commands at the exact code commit; CI109 independently repeats the repository quality workflow on Linux
limitations: concurrency=2 native failure above is retained, not relabeled. Initial sandbox build exited 1 due to junction creation access denial; identical safe build with approved normal workspace permissions exited 0. No production/server startup or live scrape.
```

```yaml
recorded_at: 2026-10-20T04:59:00+09:00
subject_commit: 5ca5fba27488be854d1ae193cf93f8bba8f2d794
environment: GitHub Actions Linux; pinned runtime; PGlite memory; no production secrets
check: exact code CI109
command: Harness quality workflow
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: job118273090343 completed success; install, Harness, Typecheck, npm test and Build each completed success
evidence: https://github.com/lgm645/aichive/actions/runs/39314718304
limitations: a subsequent Task/Evidence-only commit cannot contain its own SHA; the final PR37 body/receipt records that head and its separate CI result before handoff
```

### T1–T8 acceptance results at the verified code SHA

| Test | Result | Observed boundary |
| --- | --- | --- |
| T1 / AC-1 | PASS | Empty/whitespace explicit PostgreSQL URL and malformed/protocol/port/encoding cases reject with zero sockets. Guarded bad-address transport model returns safe failure with no native connection. PGlite override/default retained. |
| T2 / AC-2 | PASS | Synthetic password/token/connection-string errors absent from captured CLI/stdout/stderr, Actions summaries/annotations, HTTP retry logs and manual responses, including cleanup/summary failures. |
| T3 / AC-3 | PASS | Invalid/unknown/disabled/unregistered/paused/retired selection makes zero upstream requests; zero eligible targets is explicit and scheduled cooldown stays unchanged. |
| T4 / AC-4 | PASS | Empty Error.message fails; guarded actual CLI exits success0, partial2, total/single1, bad selection3, zero4. Per-source summary, separate date-repair/metadata failures and retained persisted counts verified. |
| T5 / AC-5 | PASS | Read-only transaction readiness; missing table/column/default/conflict key/metadata row or type/collector table rejects before fetch. Scheduled run succeeds with a DDL-rejecting event trigger; deliberate DDL control fails. Strict registry probe rejects absent registry; PGlite legacy probe succeeds. |
| T6 / AC-6 | PASS | Full Notice suite plus collector repeat/upsert fixtures preserve IDs, duplicate elimination, first_seen_at, original links, KST dates, state/subscriptions/history; Auth/RLS/capability regressions pass. |
| T7 / AC-7 | PASS | Real Route Handler under synthetic Next request context admits exactly one of two concurrent refreshes (200/429); partial207, total503 and no-target503 remain throttled; cache/claim/status errors safe. Local metadata close/reopen works. |
| T8 / AC-8 | PASS | All 11 unchanged sources and 5 adapters execute against synthetic HTML; repeated ingestion makes 22 fixture fetches and no live request. |

Tests are in [configuration](../../tests/scraper/configuration.test.ts), [reliability](../../tests/scraper/reliability.test.ts), [refresh](../../tests/scraper/refresh.test.ts), [HTML fixtures](../../tests/scraper/fixtures.ts) and [guarded CLI fixture](../../tests/scraper/cli-fixture.ts). Existing notice/date/HTTP tests were not modified or omitted.

### Scope and review handoff

Full PR range is main f77815f1777e5afad14dd121a6a9eb075dc366cb to the final PR37 head, not just the last implementation commit. Exactly the Task's 23 paths changed. All 44 migration Git contents and canonical SHA-256 hashes match main and the unchanged manifest. db/schema.sql, package-lock.json/dependency versions, source config/registry/adapters, Auth/Q&A/Stage A and #32 artifacts are unchanged. Remote main and preserved #32 branch1a1ecd727cf1ce689ab735313fcb252008544af6 were reconfirmed after continuation. No collection workflow was dispatched.

Executor self-review covered the entire diff, acceptance matrix, forbidden areas and direct-import boundaries; no unresolved implementation finding was identified. This is not independent review. PR37 stays Draft. An independent Reviewer needs only repository/Issue36/Task/Plan/Evidence, base/head, [operations semantics](../../docs/development/NOTICE_COLLECTION.md) and the final-head CI receipt; reproduce with the safe environment above. Merge, real PostgreSQL validation and operational recovery are separate approvals.

## Unexecuted operational gates (historical record; operational limits unchanged)

```yaml
recorded_at: 2026-10-19T23:52:00+09:00
subject_commit: f77815f1777e5afad14dd121a6a9eb075dc366cb
environment: none
check: real PostgreSQL, Secret scope, live source/robots validation, operations recovery and independent review
command: none
result: NOT_RUN
exit_code: null
acceptance_criteria: [AC-1, AC-5, AC-8, AC-9]
observed: operations access and real collection are outside authorization; independent Reviewer receives the completed diff later
evidence: task approval boundaries
limitations: memory tests cannot establish actual DB connectivity/privileges/schema, deployment configuration or successful live collection
```

## Independent review F-01 and limited follow-up

The user supplied `INDEPENDENT_REVIEW_NEEDS_FIX` for PR37 at f324989597fa57f2ec0752b0eddc89d62c5be223: one Medium merge-blocking finding, F-01. All sources can fail while legacy date repair changes notices, leaving API cache and button refresh paths stale. This supersedes the historical independent-review NOT_RUN state above; it does not negate the earlier observed CI110 PASS or represent a GitHub APPROVED review. Finding closure requires a separate independent re-review after the correction.

```yaml
recorded_at: 2026-10-20T09:52:00+09:00
subject_commit: f324989597fa57f2ec0752b0eddc89d62c5be223
environment: Windows; Node 24.11.1; npm 11.6.2; read-only preflight
check: F-01 expected base/head, worktree, existing Task/ExecPlan/Evidence and GitHub state
command: git status --short; git branch --show-current; git rev-parse HEAD; git ls-remote; GitHub PR/Issue/comments/reviews reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-9, F01-T1, F01-T4]
observed: clean expected branch; local/remote/PR head equals expected f324989; main/base equals f77815f1777e5afad14dd121a6a9eb075dc366cb; PR37 OPEN/Draft/unmerged; Issue36 OPEN; no GitHub review submission
evidence: user-supplied independent finding and existing PR37/Issue36
limitations: review is supplied read-only evidence, not an official GitHub approval; operational checks remain NOT_RUN
```

```yaml
recorded_at: 2026-10-20T09:57:19+09:00
subject_commit: f324989597fa57f2ec0752b0eddc89d62c5be223 plus F-01 regressions before runtime changes
environment: Windows; pinned Node/npm; explicit PGlite memory; DATABASE_URL empty; telemetry disabled; TEST_CONCURRENCY=1
check: reproduce F-01 before correction
command: node --import tsx --test --test-concurrency=1 tests/scraper/refresh.test.ts
result: FAIL
exit_code: 1
acceptance_criteria: [F01-T1, F01-T2, F01-T3, F01-T4, F01-T5]
observed: 7 tests, 4 PASS and 3 FAIL; T1 had no notices tag, T3 had no CACHE_REFRESH_FAILED because invalidation was omitted, T4 had zero router refresh calls
evidence: controlled regression run against unchanged runtime files; no external I/O
limitations: intentional pre-fix failure, not the final verification result
```

```yaml
recorded_at: 2026-10-20T09:57:19+09:00
subject_commit: f324989597fa57f2ec0752b0eddc89d62c5be223 plus seven allowed F-01 files
environment: same safe memory environment; no runtime or dependency version change
check: dependency install, focused regressions, Harness, Typecheck and scope/hash audit
command: npm ci --no-audit --no-fund; node --import tsx --test --test-concurrency=1 tests/scraper/configuration.test.ts tests/scraper/reliability.test.ts tests/scraper/refresh.test.ts; npm run typecheck; npm run check:harness; Git diff and canonical SHA-256 audit
result: PASS
exit_code: 0
acceptance_criteria: [F01-T1, F01-T2, F01-T3, F01-T4, F01-T5, AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: 80 packages installed from unchanged lockfile; 14/14 focused tests pass, zero fail/skip; Typecheck clean; Harness 17 contracts/52 fixtures PASS after State correction; exactly seven allowed follow-up paths and same 23 total PR paths; all 44 migration contents/canonical hashes and manifest unchanged; source config/adapters, dependencies/lockfile, DB schema and Auth/Notices/Q&A unchanged
evidence: local run and scope assertions; full verification follows at the correction checkpoint
limitations: UI test executes actual compiled RefreshButton handler and rendered element props with hook/router/fetch/timer doubles; browser DOM, effects/lifecycle scheduling and real screen/cache propagation NOT_RUN. An initial Harness run failed only because State contained descriptive text rather than its required enum; corrected to implementing and rerun separately.
```

### F-01 correction checkpoint verification

```yaml
recorded_at: 2026-10-20T10:03:10+09:00
subject_commit: 652502ff8081cc48befc8cb46dbfa936768e48d3
environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL empty; NEXT_TELEMETRY_DISABLED=1; TEST_CONCURRENCY=1
check: full suite, production build, clean diff and remote checkpoint
command: npm test; npm run build; git diff f77815f1777e5afad14dd121a6a9eb075dc366cb...HEAD --check; git status --porcelain=v1; git ls-remote
result: PASS
exit_code: 0
acceptance_criteria: [F01-T1, F01-T2, F01-T3, F01-T4, F01-T5, AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: 53 test files, 207/207 PASS, zero failure/cancellation/skip; Build compiled, typechecked and generated 16 static pages with existing dynamic routes; no Next dev server; clean worktree; local/remote correction SHA match; main and Issue32 branch unchanged
evidence: local full suite and build; scoped seven-file correction commit and remote confirmation
limitations: Build used approved workspace permissions for Windows junction creation; no deploy/server startup. Prior native/sandbox failures above remain historical records, not failures in this 207-test run. Memory fixtures do not prove production connectivity or actual screen freshness.
```

```yaml
recorded_at: 2026-10-20T10:03:10+09:00
subject_commit: 652502ff8081cc48befc8cb46dbfa936768e48d3
environment: GitHub Actions Linux; pinned Node/npm; PGlite memory; no production secrets
check: correction commit CI111
command: Harness quality workflow
result: PASS
exit_code: 0
acceptance_criteria: [AC-9, F01-T1, F01-T2, F01-T3, F01-T4, F01-T5]
observed: job118394096232 completed success; install, Harness, Typecheck, npm test and Build each completed success
evidence: https://github.com/lgm645/aichive/actions/runs/39350750728
limitations: distinct from pre-fix CI110 PASS and independent review NEEDS_FIX; a later Task/Evidence-only final head requires its own CI receipt in PR37 and Issue36
```

| Criterion | Result at correction SHA | Observed result |
| --- | --- | --- |
| F01-T1 | PASS | Two legacy notice dates actually repaired in memory; sources 0/2, inserted0, exact failed source results, notices tag with expire0, failed/503/ok:false; ID/first_seen_at and cooldown preserved. |
| F01-T2 | PASS | All sources failed with repairedDates0; no tag invalidation, failed/503/ok:false; second POST429 with unchanged claim and no extra fetch. |
| F01-T3 | PASS | One actual repair, invalidator exception from missing Next context; CACHE_REFRESH_FAILED, failed/503 and exact results/counts retained; cooldown preserved. |
| F01-T4 | PASS (component handler/render harness only) | Actual compiled button with 503/repairs2 calls router.refresh, shows full collection failure and repair count; cache-error case says screen freshness cannot be confirmed. Hook/router/fetch/timer doubles; browser DOM/lifecycle and cache-to-screen propagation NOT_RUN. |
| F01-T5 | PASS | Existing actual API 200/207/503/429, concurrent single claim and safe raw errors; component handler covers those statuses, no_targets, zero repairs, malformed repair count and thrown synthetic secret; cooldown prevents another fetch. |
| T1–T8 | PASS | All 14 focused tests repeated in full 207 suite: guarded configuration/CLI, zero external requests, all 11 source fixtures/5 adapters, readiness/no DDL, IDs/upsert/first_seen_at/KST, Notice and cooldown regressions. |
| Harness / Typecheck / Test / Build | PASS | Local checks above and all corresponding CI111 steps succeeded. |
| Scope / migration preservation | PASS | Exactly seven approved follow-up files; same total 23 PR paths; all 44 canonical migration hashes/contents match base and unchanged manifest. Dependencies/lockfile, source config/adapters, Auth/RLS/Stage A and #32 records unchanged. |

Exact F-01 changed files: `src/app/api/refresh/route.ts`, `src/app/components/RefreshButton.tsx`, `tests/scraper/refresh.test.ts`, `harness/tasks/36-notice-collection-reliability.md`, `harness/evidence/36-notice-collection-reliability.md`, `docs/exec-plans/36-notice-collection-reliability.md`, `docs/development/NOTICE_COLLECTION.md`. No new test or feature file was added. The subsequent evidence checkpoint changes only this Evidence and the Task; PR37/Issue36 carry the authoritative final SHA and final CI receipt.

Independent re-review handoff: compare f324989597fa57f2ec0752b0eddc89d62c5be223 to the final head for F-01, and f77815f1777e5afad14dd121a6a9eb075dc366cb to final head for the whole PR. Reproduce the focused command above, inspect the actual route/button and limits of the component harness, and verify the final CI receipt. Executor status is `ISSUE36_F01_FIXED_READY_FOR_INDEPENDENT_REREVIEW` only after that final CI is confirmed. F-01 closure remains for the independent Reviewer; no GitHub APPROVED review is asserted or submitted.

Real PostgreSQL, actual DATABASE_URL/Secret scope, production DB/Storage, live boards/robots and collection recovery remain **NOT_RUN** (outside authorization). Browser DOM/React lifecycle and real cache propagation are **NOT_RUN** (the approved existing-file harness exercises handler/render logic only). Independent re-review is **NOT_RUN** pending the separate Reviewer. PR37 stays Draft, Issue36 stays OPEN; no Ready, merge, deployment, migration, #32/#35 or notice_all operation.
