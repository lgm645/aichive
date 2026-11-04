# My Q&A posts

The [task contract](../../harness/tasks/89-qna-my-posts.md) owns the accepted scope. Existing Q&A tables are private. The public feed uses canonical visibility helpers and cannot produce a complete owner list by filtering its response in the app.

1. Add a read-only RPC with an empty search path. Derive the owner from the current confirmed active account and grant execution to authenticated only. Reuse canonical visibility helpers for questions, answers and their parents. Page by creation time and ID and return only the visible fields needed for a row. Existing author indexes support the filter.
2. Add the Q&A entry, two URL-based views and a narrow sign-in return allowlist. Reuse the archive list styles and pagination. Resolve answer position through the existing answer detail service when its link opens.
3. Use the isolated PostgreSQL model to verify ownership, lifecycle, moderation, bounds and order. Check the real page rendering with synthetic data and leave the broad checks to CI. Record the observed results in [evidence](../../harness/evidence/89-qna-my-posts.md).

If approved for release, apply the new migration to the confirmed AICHIVE database before releasing app code that calls it. Validate deployment without writing production accounts or posts. The migration adds one function and changes no data. A missing function produces the page's retry state. To roll back, first roll back the application. Removal of the unused function is optional and requires a separately reviewed forward migration.
