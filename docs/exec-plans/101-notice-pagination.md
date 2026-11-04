# Notice pagination

[Task contract](../../harness/tasks/101-notice-pagination.md)

The hourly collector is pinned to a reviewed executable and first-page scope. Keep that scope as the default, and let a separately approved source list opt into deeper list requests without granting access to detail pages or redirects. Use each adapter's existing parser and retain the first occurrence of duplicate items. Persist successfully parsed pages under the existing lease when a later fetch fails, and reflect that failure in collection health. See the [operator runbook](../development/NOTICE_HOURLY.md#expanded-list-pages) for the activation and rollback sequence.

The public, personal and source feeds use the existing paginated read RPCs. Pass a validated page size, retain it alongside existing filters in navigation, and reset the page when the user changes the size. Surface a single refresh control before search and reuse the existing authorization and cooldown.

- [x] Confirm the initial list URL, item identity and feed RPC contracts.
- [x] Implement both flows with isolated fixtures.
- [x] Run the required verification steps with the in-memory database described in the [workflow](../development/WORKFLOW.md#safe-verification).
- [x] Review the complete diff and checkpoint the PR.
