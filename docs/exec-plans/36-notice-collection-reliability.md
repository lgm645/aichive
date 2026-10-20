# Notice collection P0/P1 execution plan

Purpose and authority: [Task36](../../harness/tasks/36-notice-collection-reliability.md). The task owns acceptance/scope/checkpoints; [Evidence](../../harness/evidence/36-notice-collection-reliability.md) owns observations. No earlier chat is needed.

## Starting interfaces and facts

Base f77815f1777e5afad14dd121a6a9eb075dc366cb. `db.ts` creates PostgreSQL/PGlite lazily, persists notices and maintains the shared refresh claim. `sources/run.ts` orchestrates all repository sources for both CLI and manual refresh. `scraper/scrape.ts` currently logs raw errors and judges truthiness; `db-init.ts` runs schema DDL on every scheduled invocation. `api/refresh` claims cooldown before scraping and currently returns ok despite source failures. Existing source config/adapters, SQL and authorization modules stay unchanged.

## Approach and sequencing

1. Freeze exact scope, record preflight, install pinned dependencies with memory-only environment, and create a recoverable planning checkpoint/Draft PR.
2. Add narrow safe-error and configuration helpers. Validate before importing/constructing PostgreSQL; use parsed host for local TLS selection. Never carry raw error messages into public results/logs. Readiness probes inspect notice columns/keys, app_meta and existing collector registration using SELECT only. Preserve explicit local PGlite bootstrap; PostgreSQL and scheduled paths cannot initialize metadata implicitly.
3. Keep existing orchestration/adapters/upsert. Validate selection before fetch, explicitly mark skipped sources, represent source failures independently of their message, and derive one run outcome. Record date-repair and cooldown-write errors separately without losing already-written source counts. `last_refresh` continues to throttle attempts; success is an in-memory/report outcome, with no new persistence/schema.
4. Split scheduled db:init into read-only db:check, then recheck inside collection to protect direct CLI invocation. CLI parsing/summary/exit logic has a testable entry. Manual refresh retains atomic pre-claim and returns truthful partial/failed/no-target results; the button labels the timestamp as an attempt and refreshes cooldown even after failures.
5. Run T1–T8 offline with PGlite, synthetic HTML, guarded child CLIs and injected failures. Tests cover zero sockets/requests, malformed config, raw-error redaction, partial/total/single/auxiliary failure, incomplete schema, DDL rejection, dedup/first-seen and manual claim contention. All 11 sources exercise the existing 5 adapters without network.
6. Run full safe V0–V2, scope/hash checks, review whole main-to-head diff, checkpoint and update Draft PR with exact evidence and remaining operational questions. Confirm final-head CI; leave independent review and merge as separate gates.

## Alternatives, retries and limits

Adding a migration or success ledger is unnecessary and unauthorized. Existing cooldown state is not renamed/reused as a success indicator. Avoid exposing raw PostgreSQL/parser/HTTP errors even when empty or credential-bearing; use fixed codes. No secrets are read to explain the incident. Readiness proves required read structure/registration visibility, not PostgreSQL write privilege, network health after the probe, live HTML compatibility or robots authorization. Lifecycle changes after selection retain the existing next-run observation boundary; this task does not add locks across remote HTTP.

All tests are disposable in-memory state; closing/recreating PGlite permits safe retry. Scoped commits/pushes preserve recovery. Revert this PR's code in a separately reviewed change if necessary; no database rollback or destructive cleanup is needed. Production configuration, schema preparation, real collection and #32 work require separate authorization. Review findings within this allowlist are fixed and rechecked; new scope/architecture questions stop at the affected boundary.

## Plan changes

- Initial plan: 2026-10-19, based on read-only source inspection and user-provided incident diagnosis. Existing recursive discovery eliminates a planned need to edit scripts/test.mjs.
- F-01 follow-up, 2026-10-20: Within the narrowed Task allowance, invalidate notices when sources succeeded or dates were repaired, without promoting a zero-success report to partial_failure. Add a 503/repair branch to the existing button, retaining failed collection and explicit cache-failure uncertainty. Reuse memory fixtures and Next's request work store for API regressions. Exercise the actual button's compiled handler/render output with deterministic hook/router/fetch/timer doubles in the existing test file; this is not a real browser or React DOM lifecycle check. Verify the new regressions fail before the fix and pass after it, then repeat full safe checks and final-head CI. Keep the existing Draft PR and leave finding closure to independent re-review.
