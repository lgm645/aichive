# Notice subscription/feed execution plan

Purpose: implement [Task #15](../../harness/tasks/15-notice-feed.md) from inspected merged main, with observations in [Evidence](../../harness/evidence/15-notice-feed.md).

## Verified interfaces

- `src/sources/config.ts` supplies eleven immutable source namespaces and server-controlled crawler URLs/options; adapters emit `NoticeItem` without DB access. `src/sources/run.ts` isolates failures and rejects future publication dates.
- `src/lib/db.ts` owns driver/upsert/coalesced sorted reads and atomic refresh cooldown; `db/schema.sql` owns legacy bootstrap. Keep ingestion SQL and original links intact.
- `src/auth/account.ts` verifies provider identity, ensures stable account and rejects withdrawal. Private accounts, verification, restrictions and capabilities remain separate axes. `src/app/auth/context.ts` composes per-request SSR clients and cookies; same-origin form guards and explicit DTO RPCs are established.
- Migrations 001-017 are frozen; tests/auth/database-fixture.ts provides synthetic memory SQL only. Real checks use tests/auth/integration/local-stack.ts loopback/project guards and pinned local CLI; existing runner patterns provide safe fixture cleanup and Edge contexts.
- Auth and notices must share the AICHIVE local Supabase database for SQL personalization; legacy isolated PGlite reads remain available. No production target is needed.

## Approach and milestones

1. M0: Verify actual Git/GitHub main, merged PR/closed Issue/CI; discover/create actual Issue, branch and durable contract/plan/evidence. Check harness; commit/push/confirm.
2. M1: Transactional forward legacy bootstrap-if-absent plus public-only source metadata, safe historical-source backfill, notice source FK/indexes, private subscriptions/init/settings/rate windows. Atomically initialize defaults on new account creation; mark existing accounts initialized empty. Add withdrawal preference cleanup trigger. Verify preservation, RLS/grants, idempotence and lifecycle races.
3. M2: Forward scoped public DTO RPCs for sources, filtered list and notice detail, using bound pagination and coalesced order. Unsafe URLs return null; the exact existing internal link contract stays valid. Add strict TS DTO/validation tests.
4. M3: Account-derived subscription RPCs and TS service/form boundary; lock account before source/subscription writes so withdrawal and repeat clicks serialize. Store unique account/source pair; counters count real preference changes only. Verify unverified/revoked/restricted eligibility and denial/privacy.
5. M4: SQL personalized feed reuses public shape through joined subscriptions, not app fetch-all; bounded 50-row pages and source/category/substring-title search. Empty state is explicit. Verify A/C versus B, ties, pagination and filters.
6. M5: Source registry governs collection state without changing adapters/upsert/refresh contracts; repo config remains fetch authority. Add canonical requests/capability review/default-set administration with no public source-config write or network fetch. Verify state transitions and defaults affect future accounts only; ingest fixtures/re-crawl/failure/link/RSS/cooldown regressions.
7. M6: SSR my/all/source/detail management UI and verified requests/admin review/settings. Per-request clients and private no-store responses, native forms with authoritative redirects and safe errors. Root account entry and login returns connect to my notices without altering RSS/refresh cache semantics.
8. M7: Apply/repeat actual local migrations preserving stack, real PostgREST/provider SQL matrix and concurrency/ingestion, production browser Korean/XSS/session/guest/A/B/subscriptions and source request review. Scratch apply/failure/retry/backup restore-forward; affected Auth/verification/Q&A regression sequentially.
9. M8: Final locked install/audits/typecheck/tests/build/harness/full-range diff/security review; push code and obtain exact code SHA CI through workflow_dispatch on branch, then separate final Task/Evidence metadata and exact final CI. Confirm clean local/tracking/actual remote, stop for fresh-context independent review. No PR/merge/closure/deploy.

Every milestone has relevant observed checks and scoped commit/push/full remote SHA confirmation. Continue automatically across checkpoints. Contract owns current continuation fields; this plan owns approach only.

## Retry, recovery and boundaries

- Never modify frozen SQL or reset/restore over a populated local project. Forward migrations wrap transactions; failure leaves old data intact. Retry only after diagnosis. Recovery tests use generated scratch databases and remove only owned synthetic fixtures.
- Backup/restore the scratch pre-feature state, then forward migrate. For an incompatible rollout disable new notice feature routes and retain tables; use reviewed forward repair. No destructive down migration.
- Existing unknown historical sources are preserved as retired public metadata with nullable safe URL, not deleted or guessed crawler targets. Missing/unsafe external links are rendered as text.
- Account locks fence withdrawal versus subscriptions, source-row locks fence retirement versus subscribe, unique constraints prevent duplicates. Counters are modest technical abuse bounds; idempotent repeats consume none.
- Source request URLs are stored proposals only. Marking supported links an existing active repo-registered source; parser/config changes need a trusted reviewed repository change. Browser tests never click real upstream notice links or invoke production scraping.
- Credentials remain private in local runner memory. Git credential extraction for REST was rejected; GitHub UI and normal Git use existing authorization without probing tokens. Browser Issue creation and workflow dispatch are within the user's request.

## Approach changes

- Initial inspection found canonical defaults and detailed source requests; explicit opt-in-only and source-request deferral would violate the inspected policy, so implement defaults and decision A.
- Actual PostgREST safeupdate rejects a settings rewrite with an unqualified DELETE. Preserve frozen 022 and add forward 024 with an explicit predicate; repeat/recovery checks include all 24 versions.
- Actual Next dynamic route params retained encoded opaque notice identifiers. Decode exactly once at that route boundary and keep identifier bytes separate from NFC-normalized search text; include colon, literal percent/slash and decomposed Unicode regressions.
- Third independent review (N3 only): the default editor uses the first catalog page plus already saved IDs, making new out-of-page choices inaccessible. Add a client selector with one bounded 50-row page, current-page text filtering and a separate at-most-50 selected list. Native page controls fetch the existing public DTO through a manager-scoped read route; hidden repeated source_ids submit all selections regardless of the displayed page/filter. Reuse the existing SQL/RPC/page bound and mutation parser unchanged. Reproduce old FAIL first, then actual multi-page/cap/default-init/opaque-ID/provider/HTTP/Edge and responsive PASS before resolution. No schema, dependency or unrelated feature changes.
