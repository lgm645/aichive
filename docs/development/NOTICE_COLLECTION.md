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
| partial_failure | Some sources succeeded but others failed, or an auxiliary/cache update failed | 2 | 207 / ok:false |
| failed | No selected source succeeded, or preflight/connection failed | 1 | 503 for all-source failure; 500 for preflight/claim exceptions / ok:false |
| no_targets | No eligible source exists | 4 | 503 / ok:false |
| invalid selection | Bad CLI syntax, unknown, disabled or noncollectible explicit source | 3 | Not a manual API input |

CLI summary-write/cleanup failures also produce a nonzero exit and safe code; an existing source failure exit is retained. GitHub summaries show per-source success/failed/skipped and run-level errors. Preflight failures say collection did not execute. Empty Error.message and non-Error throws still count as failures. Failure to repair legacy future publication dates or update cooldown metadata is visible separately and never erases already persisted source counts. Failed sources retain previous notices; the collector does not roll back successful sources in a partially failed run.

`--dry` is a network preview with no notice/metadata writes, not an offline test. It still validates configuration/selection/readiness and source lifecycle. It is not used for repository verification. T1–T8 use in-memory PGlite, synthetic HTML and guarded child processes instead.

## Cooldown and success observations

`app_meta.last_refresh` is the existing shared attempt/cooldown marker. Manual POST atomically claims it before collection, so simultaneous clicks admit only one request. Failures and no-target manual attempts retain that claim. Scheduled and manual collections that attempted sources update it at completion even when sources failed; dry/no-target scheduled runs do not update it. Date-repair failure does not prevent a separate attempt to update this cooldown. The UI labels the time as a collection attempt and reloads cooldown after failures.

Success is expressed by the separate run report (`trigger`, `status`, explicit source statuses/counts, auxiliary `failures`) and Actions summary. There is no new persisted success timestamp or migration. The manual API returns truthful partial/total/no-target outcomes and safely reports cache invalidation errors; it does not claim all-source success merely because the cooldown slot was claimed. Source registration/state is observed before the run, as in the existing collector; this work does not add locks held across remote HTTP.

Manual refresh invalidates the notices cache when at least one source succeeds **or** existing notice dates are repaired. Repairs do not count as successful collection: zero source successes remains failed/503/ok:false, including when cache invalidation reports `CACHE_REFRESH_FAILED`. A source success plus a cache error retains partial_failure/207. For failed/503 with positive repairs, the button requests a screen refresh and shows both the collection failure and repair count; if invalidation failed it explicitly says screen freshness cannot be confirmed. Zero repairs with total failure does not request that refresh. These paths retain the same cooldown claim and attempt timestamp meaning.

## Incident follow-up and independent review

The supplied diagnosis identifies empty DATABASE_URL at the failed initialization step; missing Secret versus environment/repository scope is unresolved. An authorized operator still needs to establish correct Secret scope/availability without exposing its value, intended isolated database target, connection/TLS/write permissions, deployed schema and collector registration, and permitted live source behavior. Those checks require separate authorization; a memory PASS or PR CI PASS cannot close them.

The independent Reviewer should read the Task's exact allowlist and T1–T8 mapping, full main-to-head diff, commit-specific Evidence and final-head CI. Reproduce focused tests and Notice regressions using the safe environment in [WORKFLOW](WORKFLOW.md). Confirm migrations 001–044/hash manifest, source config/adapters, Auth/RLS/capability and Stage A/#32 records are unchanged. This PR remains Draft; review, merge and operational recovery are separate states.
