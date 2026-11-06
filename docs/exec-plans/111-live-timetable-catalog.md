# Query-time official catalog refresh

[Contract](../../harness/tasks/111-live-timetable-catalog.md) · [Evidence](../../harness/evidence/111-live-timetable-catalog.md)

Keep the existing framework and feature interfaces. Replace the runtime's static-only authority with an updatable shared public-course cache, retaining the committed data as explicitly labelled last-known-good bootstrap/fallback. Lookup first checks shared timestamps, refreshes stale official results, then filters and renders. Use one-minute successful query freshness, a short failed-attempt cooldown, finite fenced leases, bounded fixed-host fetches and shared in-process promises. No timer alone is publication authority.

Verify school query parameters before deciding exact scope cache keys. Preserve school-defined classification membership rather than infer cross-listings from display names. Publish course DTOs, selected-code lookup data and official fingerprints atomically behind a narrow server-only publisher; user RPCs have read-only cache access and cannot submit course truth. Frozen attachment rows never follow the live cache.

Milestones: (1) verified source contract, design and day rule; (2) additive shared-cache/lease/publisher SQL and deterministic negative/concurrency tests; (3) fixed-host reader/orchestrator and shared UI/API freshness/selected-course integration; (4) safe checks, representative browser behavior, finish/document review and recoverable PR; (5) concrete operating publisher provisioning and rollout within the approved boundary.

Failure keeps last successful payload and its timestamp. A new owner cannot publish an expired token after takeover; a failed fetch cannot erase or mark old data fresh. Readers must distinguish fresh, refreshing, stale-after-failure and configuration-unavailable. Last-known-good course data is never silently called current. New semester support remains keyed by year/term and operator-published school hierarchy; unknown unapproved semesters/URLs do not trigger collection.

Pause refresh by clearing the publisher digest while continuing to read the last successful cache. Keep the new reader and attachment preparation path active because the legacy deployment uses the original bundle to prepare attachments and its fingerprints can differ after publication. No down migration or user-data removal is automatic. Operating credentials remain outside source/tests, and notice identities are never reused.
