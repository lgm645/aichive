# Hourly collection implementation

[Contract](../../harness/tasks/65-hourly-notice-refresh.md) owns scope and checkpoint; [evidence](../../harness/evidence/65-hourly-notice-refresh.md) owns observed checks.

1. Add a forward private health table keyed by source ID, server timestamps and optimistic attempt tokens. Constrain writer access to the existing eleven-source collector. Expose only bounded source metadata through an anonymous/authenticated read RPC; never expose tokens/error internals.
2. Reuse the existing DB pool and add optional asynchronous source lifecycle hooks to the collector. Record start before fetch, finish only after parsing/persistence; a health-write failure fails the run and cannot manufacture success. Existing callers without hooks preserve their behavior.
3. Add a scheduled entry that validates main/reviewed SHA, enable flag, event/attempt, collector identity/readiness/scope and health availability before installing the existing bounded fetch guard. Retain host pacing, retry limits and shared workflow concurrency. Install dependencies without credentials.
4. Render source success timestamps and three-hour stale/failure/unknown statuses on feed and source surfaces. Handle unavailable health independently of feed reads. A native GET refresh keeps filters and never initiates scraping.
5. Verify real SQL permissions/state transitions in memory, runner failures without network, UI states and all existing checks. Inspect the full PR range and immutable migration inventory. Publish a Draft PR after a meaningful tested milestone.
6. Produce a concrete release bundle: migration first, dedicated credential via operator secret entry, reviewed web/collector commit, diagnostic-only dispatch, activation and one observed run. Existing workflows stay disabled; rollback disables the new workflow/variable and revokes only its credential while preserving rows/history.

No retrospective success is inferred from notice scraped_at or the shared last_refresh attempt timestamp. A hung worker remains running and becomes stale based on last success; out-of-order completions cannot replace a later attempt. GitHub schedule delay is expected and surfaced, not represented as exact execution time.

Health is operational metadata, not a change to source identity, subscriptions, publication dates or authority. Existing public SECURITY DEFINER read RPC conventions are retained with explicit grants/search_path and bounded inputs. Schema changes use only a CLI-generated forward migration and are tested before any hosted application.
