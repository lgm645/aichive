# Named timetables and question attachments evidence

- subject_commit: 29633315777a2f85497e19c3fb341e0fac6a36d7 dependency plus task-only preflight
- environment: isolated local workspace; no production access
- check: Branch/remote/worktree and Q&A/timetable boundary preflight
- result: PASS
- observed: Local and remote dependency SHA matched, working tree was clean, and main remains ca0360f4dffbc04c8843b0e382da0b47f2ab6610. Existing per-semester owner/version RPCs and strict question form/visibility boundaries were read. User confirmed frozen attachment-time copies and up to three attachments per question.
- limitations: New storage, UI and attachment behavior are NOT_RUN until implemented.

## Named-record storage milestone

- subject_commit: 29633315777a2f85497e19c3fb341e0fac6a36d7 plus the scoped named migration/public DTO/persistence/named-test working diff
- environment: Node 24.11.1; in-memory PGlite with synthetic users
- command: node --import tsx --test tests/timetable/named.test.ts tests/timetable/database.test.ts; npm run typecheck
- result: PASS
- observed: Both DB tests passed, including applying the new migration after a populated legacy table, owner isolation, rename/copy records, duplicate names, stale updates/deletes, limits, semester isolation and withdrawal. Typecheck exited 0 after adding the explicit generic to a test-only count query. Existing SQL files/hashes are untouched; the new migration hash is appended.
- limitations: Named UI and Q&A attachments remain NOT_RUN. This is synthetic PostgreSQL behavior, not hosted Supabase.
