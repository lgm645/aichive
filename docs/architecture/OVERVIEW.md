# Architecture overview

## Notice subscription/feed composition

`src/notices` owns explicit public DTOs, bounded feed/subscription/request services, safe text/link validation and capability-scoped source management. `src/app/notices` composes per-request Auth clients and those services with SSR/native forms; its scoped proxy responses are private no-store. The default notice entry is my feed, with independent all/source/detail/request views. Auth identity/lifecycle remains in the existing Auth module; notices does not depend on Q&A internals or verification proof storage.

Forward migrations 018-024 normalize public source metadata over the existing notices table and keep private subscriptions, initialization, rate windows, source requests and action audit in a non-exposed schema. SQL RPCs derive the account, bound/filter pages in SQL and return allowlisted fields. Personal reads never use the global legacy public cache. Account and notice SQL must share one isolated AICHIVE Supabase project; the legacy PostgreSQL/PGlite ingestion driver remains the only notice writer. [Notice operations](../development/NOTICE_FEED.md) describes defaults, lifecycle, registration and recovery.

Collection still uses repository config/adapters as network authority; a private collector attestation plus public active state controls whether a known source is collected. Submitted/admin metadata URLs are not fetch targets. Valid legacy IDs, links, first-seen, KST, upsert, RSS and cooldown contracts are retained; presentation rejects unsafe links without rewriting stored data. No dependency/runtime upgrade or scraper-engine redesign is introduced.

This document owns code boundaries and architecture, not product priorities, database policy, or branch progress. Current code basis: `932828fdc44bd4e07e557c70433adb308004496c`.

## Live school catalog — Issue #111

The timetable module checks a shared per-semester, per-scope cache before searching or reopening a saved timetable. The platform adapter sends bounded requests to the fixed KNU public endpoint. Configured classification recipes preserve the school's scope membership. A dedicated publisher capability atomically stores normalized public sections and their attachment fingerprints using a fenced lease. Owner-scoped preparation projects current sections in the database while published question copies retain their original course and display data. See the [catalog operations guide](../development/timetable-catalog-operations.md).

## Approved timetable/question composition — Issue #107

The timetable module exposes server workspace/preparation services, pure snapshot DTOs and a shared client editor/grid. Both Next timetable and Q&A routes compose those public interfaces; feature code does not import another route's internals. Q&A publication reads owner-private prepared copies through the timetable public SQL function, then copies them into Q&A-owned rows in the same question transaction. Public copies use Q&A's question visibility predicate and never query private schedule tables or enter the existing image evidence/Storage pipeline. Attachment copies are immutable except the existing authorized pre-first-answer parent deletion cascade.

## Current architecture

- `src/app`: Next App Router, server-rendered notice feed, refresh/RSS/redirect Route Handlers, two client components.
- `src/lib/loadFeed.ts` -> `queries.ts` -> `db.ts`: parameters, cached reads, and persistence.
- `src/scraper`: schema/collection CLI entry points.
- `src/sources/run.ts`: collection orchestration shared by CLI and refresh API.
- `src/sources/config.ts`, `registry.ts`, `adapters/`: source configuration, adapter lookup, HTML-to-notice parsing.
- `src/lib/types.ts`, `normalize.ts`, `http.ts`, `logger.ts`: shared contracts and utilities.

Explicit authenticated refresh POST composes account-scoped source selection, a request-scoped notice-only database driver, and the existing collection core. GET/status polling and ordinary feed reads never collect or initialize schema. Manual and hourly collection share SQL source leases, five-second admission and per-host pacing; persisted writes/finalization require current ownership. See [ADR 0005](../decisions/0005-request-driven-notice-refresh.md) and [activation/recovery](../development/NOTICE_COLLECTION.md#manual-refresh-activation-and-recovery).

## Approved direction: modular monolith

Keep one repository and cohesive deployment/application code. Introduce logical modules only as approved feature tasks need them; harness setup does not move code or create empty module directories.

| Future module | Ownership |
| --- | --- |
| auth | Identity/session integration and permission decisions |
| notices | Notice contracts, retrieval, ingestion persistence and feed behavior |
| qna | Questions, answers, acceptance/helpful and moderation behavior |
| timetable | Schedule data and timetable behavior |
| admin | Authorized administrative use cases calling feature services |
| platform | Database driver, HTTP, environment, logging infrastructure |
| existing adapters | Source-specific fetching/parsing emitting notice contracts |

Allowed direction: Next server composition -> feature public interfaces -> platform. Q&A/timetable may use auth public contracts. Admin may call feature public interfaces. Collection orchestration may use adapters and notices persistence. Adapters use notice contracts/platform HTTP, never persistence directly. Platform must not depend on feature modules; features must not depend on Next routes or another feature's internal tables/files. Client components must not import server/credential/database implementations.

## Enforced v1 boundaries

Only rules already compatible with current code are checked:

1. `src/lib` does not import `src/app`, `src/sources`, or `src/scraper`.
2. `src/sources` does not import `src/app` or `src/scraper`.
3. Adapters do not import `src/lib/db`, `src/lib/queries`, or `src/lib/loadFeed`.
4. Client components do not import `src/lib`, `src/sources`, `src/scraper`, or direct database packages.

Existing exception: the server `src/app/api/refresh/route.ts` calls source orchestration. It is explicitly allowed; no refactor is required by the harness. The checker is a simple direct-import guard, not transitive dependency analysis or a general linter.

New architectural decisions need approval and an ADR. See [database rules](../database/RULES.md), [security rules](../security/RULES.md), and [harness decision](../decisions/0001-project-harness.md).

## Approved Auth foundation

[ADR 0002](../decisions/0002-auth-account-profile-foundation.md) records Issue #9's approved Supabase Auth/SSR and stable account identity direction. `src/auth` owns identity/profile/lifecycle policy; `src/platform/auth` owns provider clients/configuration. Next routes/proxy compose those interfaces. Auth uses a separate user-scoped Supabase data path rather than the notice driver's global connection/cache. New versioned SQL lives only under `supabase/migrations`; private state is not exposed with profile fields. Branch progress and check results belong to Task/Evidence, not this overview or PROJECT_STATE.

The scoped [administrator operator tool](../development/ADMIN_OPERATOR.md) uses its own operator-only PostgreSQL connection and a private fixed-roster SQL boundary. It never reuses the notice driver's connection or the app service client. `src/admin/operator.ts` validates targets/confirmations; the CLI composes that with the database driver. Ordinary-session roster audit reads use `src/admin/audit.ts` and `/account/admin`, under the existing account proxy/no-store boundary. No app endpoint grants or restores authority.
