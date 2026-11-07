# Evidence #113: Collector recovery

## Initial focused implementation

```yaml
recorded_at: 2026-11-07T23:25:00+09:00
subject_commit: ce8670e627f072090718b6cec84922db611c6ecc plus uncommitted initial Issue113 transport/retry/diagnostic/test changes
environment: Windows, Node24.11.1, npm11.6.2, PGlite memory, DATABASE_URL empty
check: focused collector recovery and existing boundaries
command: node --import tsx --test --test-concurrency=1 tests/scraper/collector-recovery.test.ts tests/scraper/schedule-status.test.ts tests/scraper/hourly.test.ts tests/scraper/list-pagination.test.ts tests/notices/manual-collection.test.ts
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
observed: 25 tests passed; third-attempt recovery, request budget, Retry-After, cancellation, diagnostics, private dispatcher cleanup, existing lease/stale-write and partial-page regressions passed. A local stalled TLS handshake remained pending beyond ten seconds and honored the eleven-second cancellation.
evidence: concise local test output, 25 PASS / 0 FAIL, duration 23.25s
limitations: Source-stage diagnostics were added afterward; first_seen assertion was strengthened to require actual numeric first_seen_ms values and must be rerun. No external source or production DB request; historical network root cause remains unconfirmed.
```

## Schedule read

```yaml
recorded_at: 2026-11-07T23:28:00+09:00
subject_commit: ce8670e627f072090718b6cec84922db611c6ecc plus uncommitted Issue113 read-only schedule inspector
environment: Windows, Node24.11.1, authenticated GitHub CLI, no DB/source access
check: bounded GitHub schedule observation
command: npm run notice:schedule-status
result: PASS
exit_code: 0
acceptance_criteria: [AC-4]
observed: Current workflow active; 48 sampled runs, 40 scheduled and 8 manual mode-unverified. Latest scheduled run42379505887 completed successfully; maximum generation gap9.73 hours. No dispatch or rerun.
evidence: https://github.com/lgm645/aichive/actions/runs/42379505887
limitations: Two GETs cannot establish historical disable/delete/actor events or source freshness; this reports rather than repairs GitHub schedule timing.
```

## Full safe verification and follow-up review

```yaml
recorded_at: 2026-11-07T23:44:00+09:00
subject_commit: 6723ee97741c611825675b9a7da0390e629f757c plus Issue113 follow-up working diff (safe classification/state phases, final fixtures, schedule hostname, host grouping and documentation)
environment: Windows, Node24.11.1, npm11.6.2, PGlite memory, DATABASE_URL empty, TEST_CONCURRENCY1, telemetry disabled
check: full safe suite and production build
command: npm ci --no-audit --no-fund; npm run verify
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
observed: npm ci succeeded; harness51 contracts/52 dependency fixtures and types passed; 90 test files,374 tests passed with zero fail/skip; production build compiled and generated24 static pages.
evidence: concise local374 PASS /0 FAIL and compiled build output; prior exact checkpoint CI https://github.com/lgm645/aichive/actions/runs/42381960590
limitations: The host-group option and its additional test were added during the long full-suite run; final affected behavior was rechecked separately below and requires final-head Linux CI. No actual school source/production DB calls.
```

```yaml
recorded_at: 2026-11-07T23:44:00+09:00
subject_commit: 6723ee97741c611825675b9a7da0390e629f757c plus final Issue113 runtime/test working diff
environment: Windows, Node24.11.1, npm11.6.2, PGlite memory, DATABASE_URL empty
check: final recovery, host isolation and existing boundary regressions
command: npm run typecheck; node --import tsx --test --test-concurrency=1 tests/scraper/collector-recovery.test.ts tests/scraper/hourly.test.ts tests/scraper/list-pagination.test.ts tests/notices/manual-collection.test.ts tests/scraper/schedule-status.test.ts
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
observed: Types and29 tests passed. A stalled university host did not block another host; same-host sources stayed serial and report order stayed deterministic. Third-request recovery, actual numeric first_seen_ms preservation, no fourth request, cancellation/pacing clock, state errors, parser diagnostics, source leases and private dispatcher cleanup passed.
evidence: concise29 PASS /0 FAIL /0 skipped, duration38.44s
limitations: Author review, not independent approval. Final-head CI and human review remain required before live activation.
```

```yaml
recorded_at: 2026-11-07T23:44:00+09:00
subject_commit: 6723ee97741c611825675b9a7da0390e629f757c plus final Issue113 working diff
environment: Git full PR range against confirmed ce8670e main
check: author review, scope and operations preflight
command: git diff --check; git diff origin/main --name-status; git diff origin/main -- supabase/migrations tests/auth/migration-hashes.json; targeted non-secret GitHub variable GETs
result: PASS
exit_code: 0
acceptance_criteria: [AC-5]
observed: Sixteen scoped paths; no SQL/migration-manifest/source-config/adapter/manual-module/Auth/Q&A changes; package lock changes only root direct dependency on the already-locked undici7.30.1. Current enabled/policy gates true, existing pin ca0360f, pagination startup/library/kosaf/seeai. Review corrected state-error classification during pacing and prevented long retries from starving unrelated hosts.
evidence: https://github.com/lgm645/aichive/pull/114
limitations: No production variable mutation, credential read/change, migration or live scrape. A separate human/fresh review and approved operational transition are outstanding.
```

## Approved production rollout — 2026-11-08

The user limited this release to the existing eleven sources and deferred ongoing
source expansion. An initial exact merge request was rejected by automatic
approval review; the original enable=true state was restored immediately. The
user then explicitly approved PR114 squash merge, linked Vercel deployment,
collector-pin activation, read-only diagnostic and one bounded live collection.
The subsequently approved merge succeeded; no alternative merge path was used.

```yaml
recorded_at: 2026-11-08T00:11:43+09:00
subject_commit: 0a4b056317ce20d1c45619352779f2081dfd2fa8
environment: GitHub Ubuntu, Node24.11.1, npm11.6.2, PGlite memory, DATABASE_URL empty
check: exact-main post-merge quality
command: npm ci --no-audit --no-fund; npm run check:harness; npm run typecheck; npm test; npm run build
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
observed: Main tree matches tested PR head af7cfb6 exactly; parent ce8670e. Main CI passed375 tests with zero fail/skip and compiled the build. Existing schema/permissions/source adapters are unchanged.
evidence: https://github.com/lgm645/aichive/actions/runs/42384516480
limitations: Isolated checks do not establish external source reliability; no formal GitHub APPROVED review was submitted. Author review and explicit user release approval are recorded separately.
```

```yaml
recorded_at: 2026-11-08T00:11:43+09:00
subject_commit: 0a4b056317ce20d1c45619352779f2081dfd2fa8
environment: AICHIVE production; existing notice-only Actions role; read-only diagnostic
check: activation preflight and public deployment
command: Existing notice-hourly workflow with diagnostics_only=true; Vercel deployment read; public GET /notices/all
result: PASS
exit_code: 0
acceptance_criteria: [AC-5]
observed: Diagnostic42384599142 used0a4b056, reported DB_READY and HOURLY_READONLY_DIAGNOSTIC_READY, with zero source-request diagnostics. Production deployment dpl_Rsy6oipQffdsntKrZbbFSNseynB3 is READY at the same SHA. Public notices/all returned200 and displayed11 healthy sources with the earlier23:00–23:04KST success times. Collector then enabled at the reviewed pin for the approved run; pagination remains startup,library,kosaf,seeai.
evidence: https://github.com/lgm645/aichive/actions/runs/42384599142
limitations: Diagnostic performs no source requests/writes; the old public timestamps are a baseline, not proof of a new collection. No credentials, roles, migrations or source scope changed.
```

## Live collection outcome

```yaml
recorded_at: 2026-11-08T00:13:42+09:00
subject_commit: 0a4b056317ce20d1c45619352779f2081dfd2fa8
environment: AICHIVE existing scoped collector operation, approved eleven sources and existing four pagination targets
check: one approved live collection and public freshness observation
command: Existing notice-hourly workflow with diagnostics_only=false, exactly one dispatch; public GET /notices/all after completion
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-5]
observed: Run42385127736 checked out0a4b056 and completed00:12:45KST, success11/11, newly posted notices0. It emitted47 HTTP OK records, all first attempts, no source failures/retries. Collection start00:11:29KST. Public page returned200, reported11 healthy sources and all11 successful timestamps advanced after activation, from00:11:37 to00:12:44KST.
evidence: https://github.com/lgm645/aichive/actions/runs/42385127736
limitations: This run had no transient source failure, so delayed recovery was exercised in isolated fixtures rather than claimed from production. One bounded run does not establish sustained cron timing or long-term failure-rate reduction. No synthetic production data or extra source requests were used.
```

Initial operational acceptance is PASS. The previous working pin
ca0360f4dffbc04c8843b0e382da0b47f2ab6610 remains the rollback target. Continuous
source expansion is deferred. Task/evidence/plan receipt changes on the recovery
branch do not change the activated runtime tree or its pinned main commit.
