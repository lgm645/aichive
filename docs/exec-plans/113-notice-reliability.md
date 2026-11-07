# Collector reliability execution plan

Task: [#113 contract](../../harness/tasks/113-notice-reliability.md).

## Starting facts and boundaries

Current main is ce8670e. The original checkout is dirty on an older unrelated branch and remains untouched. Implementation is in a clean managed worktree. Hourly execution pins a reviewed revision; source request guards enforce GET-only registered list pages, three attempts per URL, shared host pacing and a ten-minute batch deadline. Expanded sources have a three-minute deadline and all writes require the existing four-minute lease. The web/manual path shares runScrape and requestFetcher, so changes must be opt-in for scheduled collection.

## Approach

1. Add a fixed-code HTTP failure classifier and collector-only structured diagnostics. Do not serialize upstream text, URL, cause object, headers, body or DB details.
2. Promote the already-locked undici package to a direct exact dependency. Use a locally injected Agent only in the scheduled runner with a twenty-second connect timeout; close/destroy it in finally.
3. Add an opt-in retry policy to fetchHtml/runScrape. Keep three attempts and use longer bounded backoff (10s then 30s), respecting Retry-After and abort budgets. An existing source lease need not be held through a later whole-batch pass. That larger orchestration is unnecessary before the classified production evidence exists. The approved recovery outcome is implemented through spread retry timing rather than replaying successful sources.
4. Give requestFetcher fixed source/phase context and safe timing logs. Split guard/reservation/wait/response/read failures. Avoid retrying deterministic scope/body/budget/lease failures.
5. Add a bounded read-only Actions diagnostic script and operational instructions. It reports event type, conclusions and gaps; it cannot cause collection or hide missing evidence.
6. Verify deterministic failures/recovery, unchanged manual defaults, safety budgets and lifecycle cleanup; full safe suite/build and final-head CI. Review the complete PR and prepare an exact pin/rollback receipt.

Budget review: a fully serial batch with longer connection attempts could delay
unrelated healthy hosts beyond the existing deadline. The scheduled path groups
sources by registered hostname, keeps each group serial and runs independent
groups concurrently, with one transport connection per host. It preserves shared
pacing, source ownership, exact URL budgets and deterministic report row order.

## Milestones and verification

- Contract and implementation checkpoint: git diff --check, focused tests, remote SHA confirmed, early Draft PR.
- Recovery tests and full safe verification: npm ci and npm run verify with memory-only environment; no external source or production DB calls.
- Review and final checkpoint: inspect main...HEAD, migration hashes and scoped paths; exact-head CI; update evidence/checkpoint.
- Operations: reviewed merge/pin activation after the required human gate, observe normal scheduled execution without a duplicate scrape, compare safe diagnostics/source outcomes.

On 2026-11-08 the user explicitly approved this exact PR114 merge/deployment,
existing-scope pin activation and one deliberate bounded collection after the
read-only diagnostic. Use that approved run for initial acceptance rather than
dispatching any additional duplicate batch while waiting for cron. Continuous
source expansion remains deferred.

## Risks and recovery

Longer attempts must remain within three-minute source and ten-minute batch limits. Abort/deadline errors stop work, releases preserve previous success, and failed outcomes remain nonzero. Agent cleanup cannot leave open sockets. Rollback uses the previous operational pin; no data/schema rollback or deletion is needed. Historical timing does not prove DNS, blocking, IPv6 or connect-timeout causes. Schedule gaps do not establish actor/account/enable history. No replacement scheduler is provisioned.

