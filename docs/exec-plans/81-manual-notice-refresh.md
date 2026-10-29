# Manual notice refresh execution plan

[Task #81](../../harness/tasks/81-manual-notice-refresh.md) owns acceptance and boundaries.

## Verified facts and approach

Current main9b334c8 disables web collection; notice pages read user-scoped RPCs. Existing runScrape owns parser/upsert/date behavior and accepts lifecycle hooks. src/lib/db.ts uses a global driver; web requests need an explicit AsyncLocalStorage-scoped driver rather than changing process.env. Keep the modular monolith and bounded synchronous Route Handler; no durable queue/new service is introduced. The route awaits eligible collection and returns structured per-source outcomes. Concurrent callers observe shared in-flight/cooldown results instead of launching duplicate work.

Forward SQL adds source lease metadata and private host request slots, plus an inheriting NOLOGIN aichive_notice_manual role with no wider permissions than the existing notice collector. Five-second attempt gating and token fencing apply equally to manual/hourly execution. A separate runtime URL is server-only and validated to isolated AICHIVE or opted-in loopback; service_role/postgres/notice_all cannot be runtime writer fallbacks.

## Milestones

1. Generate forward migration through pinned CLI; implement atomic source claim/finish and host reservation/backoff. Add meaningful memory and local PostgreSQL contention/role tests; preserve old migration hashes.
2. Add scoped driver, fenced upserts and injectable fetch to existing collector; preserve legacy callers. Add per-request bounded exact-list fetch with shared host slots, deadline and safe error codes. Adapt hourly lifecycle to shared admission/fencing.
3. Compose active account/origin/strict bounded input and server-derived scopes in /api/refresh. Add explicit UI control on notice views, truthful results and saved-feed reread; GET remains read-only and no automatic scrape on initial page mount.
4. Align obsolete #79 tests with the resulting contract. Run focused tests, full safe verification and isolated provider/HTTP/browser tests with synthetic upstream responses. No live scraping.
5. Write role provisioning/enable/pin/migration/rollback sequence, update evidence, scoped commit/push/confirm SHA and Draft PR. Retain unobserved checks and operational boundaries explicitly.

## Recovery

Runtime disabled by default. Provisioning is separate from shipping source. Apply forward SQL and update reviewed hourly pin before enabling manual collection. Roll back by disabling runtime manual flag first, leaving persisted notices and health intact; retain source/host gates until all callers use a compatible pin. Never edit an old migration or reset a hosted database. Lease expiry permits recovery; fenced persistence prevents stale workers from writing. Local fixtures are owned/generated; old QA stack/data remains separate until explicitly reused by validated helpers.

## Result and remaining review

Implementation milestones1–5 are complete. The [evidence](../../harness/evidence/81-manual-notice-refresh.md) records306 passing safe tests/build, actual isolated PostgreSQL/HTTP checks and earlier browser observations. Real PostgREST exposed an incorrect STABLE declaration around an idempotent account check; removing it repaired the actual transaction. Shared Retry-After is checked again after waiting on a reserved slot. Skipped work with failed/unavailable health is explicitly shown in the UI. The final visual repeat was blocked by the current local-browser setting; no bypass was attempted. Independent review/merge/activation remain separate and the PR stays Draft until review.
