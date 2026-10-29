# Notice collection reliability

[Task36](../../harness/tasks/36-notice-collection-reliability.md) · [Evidence](../../harness/evidence/36-notice-collection-reliability.md) · [Notice feed operations](NOTICE_FEED.md)

## Configuration and preparation

`DB_DRIVER=postgres` requires a nonempty PostgreSQL URL. Malformed addresses, bad ports/encoding and non-PostgreSQL protocols fail before client creation. Errors use fixed codes such as `DB_URL_REQUIRED`, `DB_URL_INVALID` and `DB_PROTOCOL_UNSUPPORTED`; logs never include the supplied value or raw exception. Local TLS handling uses the parsed hostname, not a substring of credentials. Explicit `DB_DRIVER=pglite` continues to override any URL, and an unconfigured local environment retains PGlite. An unknown explicit driver or a nonempty invalid auto-detected URL fails closed.

`npm run db:check` performs SELECT-only readiness probes for collection columns/types/defaults, the notice conflict key, the existing `last_refresh` row, and source/collector registry visibility. Missing or incompatible state reports `DB_SCHEMA_NOT_READY`, `DB_METADATA_NOT_READY` or `DB_REGISTRY_NOT_READY`. Connectivity failure reports `DB_CONNECTION_FAILED`. A successful check does not prove write privileges or future connectivity. It creates no tables, source registrations or rows, and applies no migration. Zero eligible sources is a distinct collection outcome even if the schema is ready.

The scheduled workflow runs `db:check` followed by collection. Direct collection repeats readiness checks, so it cannot bypass them. `db:init` remains a separate explicit bootstrap command and is absent from the scheduled path. PostgreSQL metadata access never performs runtime DDL. PGlite retains its local manual-refresh metadata bootstrap, while scheduled collection's readiness and metadata update perform no DDL even in PGlite. The legacy registry fallback is PGlite-only; PostgreSQL requires the normalized public/private registry. A partially present local registry also fails closed.

Schema preparation/migration and deployment configuration remain separately authorized operator work. This code change does not establish or repair the actual GitHub Secret, hosting configuration or database. Do not run initialization/migrations, retrieve real connection strings or dispatch collection as a verification shortcut.

## Selection and outcomes

Use exactly one selector: `--all` or `--source <id>`. Missing values, unknown flags, duplicate/conflicting selectors and unknown IDs fail before collection. Explicit selection cannot override repository `enabled`, active DB state or private registration. All-source runs show ineligible sources as `skipped`; they make no request for those sources. Repository URLs/adapters remain the only fetch authority; public metadata URLs are never used. Existing source configuration and robots/access policy are unchanged; no new access authorization is implied.

| Outcome | Meaning | Scheduled CLI exit | Manual HTTP / body |
| --- | --- | --- | --- |
| success | All eligible sources persisted (or parsed for explicit preview), auxiliary updates succeeded | 0 | 200 / ok:true |
| partial_failure | Some sources succeeded but others or an auxiliary update failed | 2 | 200 / explicit partial_failure and per-source results |
| failed | No attempted source succeeded | 1 | 502 / ok:false; unavailable configuration/preflight is 503 |
| no_targets | No eligible source exists | 4 | 200 / explicit no_targets, no collection |
| invalid selection | Bad CLI syntax or invalid manual scope/body | 3 | 400 / invalid_input |
| shared busy/cooldown | Another caller owns the source or started within five seconds | Reported as skipped | 200 / skipped, Retry-After:5; no duplicate collection |

CLI summary-write/cleanup failures also produce a nonzero exit and safe code; an existing source failure exit is retained. GitHub summaries show per-source success/failed/skipped and run-level errors. Preflight failures say collection did not execute. Empty Error.message and non-Error throws still count as failures. Failure to repair legacy future publication dates or update cooldown metadata is visible separately and never erases already persisted source counts. Failed sources retain previous notices; the collector does not roll back successful sources in a partially failed run.

`--dry` is a network preview with no notice/metadata writes, not an offline test. It still validates configuration/selection/readiness and source lifecycle. It is not used for repository verification. T1–T8 use in-memory PGlite, synthetic HTML and guarded child processes instead.

## Cooldown and success observations

`app_meta.last_refresh` remains an attempt marker, updated after actual attempts even on failure. It is not the new five-second admission authority. A private source row atomically grants one four-minute lease, requiring at least five seconds since the previous start. Concurrent manual/hourly callers skip that source; independent sources may proceed. Expired workers cannot upsert or finalize after replacement. Failure leaves saved notices and the previous `last_success_at` intact. Host reservations retain cse10s/home5s/others2s intervals, including retries and shared Retry-After backoff.

Success is expressed by the run report and per-source collection health, including last successful persistence. The manual API exposes only allowlisted statuses/counts/error codes. Source selection uses current Auth identity and the active compiled registry: all feed, own subscriptions, or one selected source. Category/search/page filters remain on the displayed feed and never supply network targets. GET/status polling and browser F5 only read stored data. The explicit "최신 공지 확인" button performs the POST and re-reads the feed. It distinguishes no new notices, failures, skipped work and unavailable service.

Current account-backed notice feeds use per-request RPC reads and private/no-store responses; `router.refresh()` retains current URL filters. The old unused refresh component/cache contract is covered only as a legacy compatibility path. Manual collection requires no global fetch/environment mutation and uses an AsyncLocalStorage-scoped connection; hourly CLI retains its isolated process.

## Manual refresh activation and recovery

[Task #81](../../harness/tasks/81-manual-notice-refresh.md) / [ADR 0005](../decisions/0005-request-driven-notice-refresh.md) separate implementation from operations. Before any hosted change, obtain review/merge and separate deployment/database/credential authorization under [WORKFLOW](WORKFLOW.md).

1. Keep `AICHIVE_MANUAL_COLLECTION_ENABLED` absent/false. Back up and confirm the isolated AICHIVE target; never notice_all. Apply the reviewed forward migration `20261029072911_manual_notice_refresh.sql` through the existing migration process. It adds a NOLOGIN runtime role and shared gates; it does not assign a password.
2. Update the hourly workflow's reviewed `COLLECTOR_REVISION` to an approved commit containing both the new source/host gate and fenced writes. Coordinate stopping older workers; old code does not provide the new persistence fence. Verify migration/role grants and read-only diagnostics before enabling either new path. Do not run live scraping as a connectivity check.
3. In a trusted operator session, provision `aichive_notice_manual` LOGIN with a separately generated password (use an interactive secret prompt such as psql `\password aichive_notice_manual`, never a committed SQL value or chat). Keep NOBYPASSRLS/NOSUPERUSER/INHERIT, one membership in `aichive_notice_collect_haksa`, and connection limit12. Do not grant Auth, subscriptions, operator authority, table creation or service_role. Actions keeps its existing credential.
4. Add only the server hosting secret `AICHIVE_MANUAL_COLLECTOR_DATABASE_URL`, using the approved AICHIVE Seoul pooler, database postgres and user `aichive_notice_manual.<AICHIVE project ref>`. The validator requires the existing AICHIVE Auth project. Never put it under NEXT_PUBLIC or substitute the root/Actions connection. Then enable `AICHIVE_MANUAL_COLLECTION_ENABLED=true` in the authorized environment and deploy the reviewed application commit with a platform function budget supporting240 seconds. The collection network budget is180 seconds, first list only, at most33 requests/three per source and8MiB per response; redirects are refused.
5. Verify configuration without printing values, authenticated/guest/origin denials, one approved bounded source request and displayed persistence under separately approved live-test scope. Record deployed SHA and observations. Local tests explicitly opt into loopback with `AICHIVE_MANUAL_COLLECTION_LOCAL=1`; this flag must remain absent on hosting.

Rollback starts by disabling the manual enable flag and redeploying; revoke LOGIN/rotate the separate runtime secret if needed. Preserve notices, health, role/schema and migration ledger. Keep compatible hourly code and gates; do not revert to an unfenced old collector while current leases can exist. Wait for owned work to finish or its finite lease to expire. A host postponed beyond the request budget fails closed; inspect its upstream Retry-After before any authorized adjustment. Repair forward rather than resetting data or modifying old migrations.

Reproduce offline against a dedicated local stack with the current forward migrations: run `npm run test:notices:local -- manual-refresh` for actual SQL contention/persistence. After the safe build, run `npm run test:notices:local -- manual-serve`, then `npm run test:notices:local -- manual-refresh-http` in a second terminal. Set `AUTH_TEST_APP_ORIGIN` consistently if3100 is unavailable; the origin/stack guard still applies. The server preloads synthetic first-list responses and refuses every other external request. Its fixed public test password applies only to the guarded loopback role and is removed on owned server exit. `.recon/manual-refresh/control.json` controls synthetic version/failures/delay; generated counts and fixture data stay ignored. No real account or school fetch is needed. Browser interaction uses the supported Computer Use surface, not the old CDP fixture scripts.

## Incident follow-up and independent review

The supplied diagnosis identifies empty DATABASE_URL at the failed initialization step; missing Secret versus environment/repository scope is unresolved. An authorized operator still needs to establish correct Secret scope/availability without exposing its value, intended isolated database target, connection/TLS/write permissions, deployed schema and collector registration, and permitted live source behavior. Those checks require separate authorization; a memory PASS or PR CI PASS cannot close them.

The independent Reviewer should read the Task's exact allowlist and T1–T8 mapping, full main-to-head diff, commit-specific Evidence and final-head CI. Reproduce focused tests and Notice regressions using the safe environment in [WORKFLOW](WORKFLOW.md). Confirm migrations 001–044/hash manifest, source config/adapters, Auth/RLS/capability and Stage A/#32 records are unchanged. This PR remains Draft; review, merge and operational recovery are separate states.
