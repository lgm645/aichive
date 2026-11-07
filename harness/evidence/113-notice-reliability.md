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

## Release boundary

Live collector activation and improved school-source reliability are NOT_RUN.
The previous live pin remains ca0360f4dffbc04c8843b0e382da0b47f2ab6610.
Only normal authorized scheduled operation after reviewed activation can establish
actual cause categories and recovery. No migrations, hosted writes or credentials
were changed during verification.
