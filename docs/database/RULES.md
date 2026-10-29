# Database rules

This document owns data invariants, schema-change expectations, and safe database use. The actual current schema is [db/schema.sql](../../db/schema.sql); do not copy its full columns here.

## Existing invariants

- Notice ID is `{source_id}:{external_id}`. Changing either namespace requires an approved data-transition plan.
- Upsert preserves the original `first_seen_at`; `scraped_at` records the latest observation.
- Publication dates use KST. Event dates and deadlines are separate concepts and must not be stored as publication dates.
- Missing publication dates fall back to first-seen time for display/sorting. Future-date repair is a safety fallback, not proof of the original publication date.
- SQL inputs use parameter binding. Query result shapes and indexes must be verified when their behavior changes.
- The existing shared refresh cooldown is claimed atomically; changes need contention/failure verification.
- Request-driven collection uses a shared per-source five-second attempt-start gate and finite ownership lease. Manual/hourly callers must share the gate and token-fence persistence/finalization. Preserve last successful observation on failures. Private host reservations preserve stricter upstream pacing and Retry-After; browser claims/timers are not authority.

## Environment isolation

AICHIVE uses isolated development infrastructure and later its own production environment. notice_all production remains separate. Do not reuse production credentials, endpoints, or datasets for routine development/verification.

Verification uses `DB_DRIVER=pglite`, `PGLITE_DATA=memory://`, and an unset/empty `DATABASE_URL`, as shown in the [workflow](../development/WORKFLOW.md). No `db:init` CLI or real scraper is required. Existing tests may initialize their in-memory database only.

Persistent local PGlite paths must not be shared across concurrent processes. Use separate local paths or an explicitly provisioned isolated development PostgreSQL database. Next environment loading and CLI `dotenv/config` can differ; confirm the target before any database-writing command without printing connection strings.

## Future schema changes

`db:init` is idempotent initial schema application, not a versioned migration framework. A schema task must define forward transition, safe retry, existing-data implications, rollback/recovery, and verification on isolated data before choosing a migration mechanism. Do not introduce a mechanism during unrelated work.

User-owned data requires approved authorization/RLS design and negative-access tests before release. Repository SQL does not establish live RLS, role grants, backups, or hosting configuration. See [security rules](../security/RULES.md). Harness setup changes none of these.
