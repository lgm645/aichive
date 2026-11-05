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

## Shared editor and immutable attachment milestone

- subject_commit: c0b663fd7b091bf6026b281848d6f947c6a8b4bd plus the scoped shared editor/composer, snapshot migration and tests working diff
- environment: Windows; Node 24.11.1; in-memory PGlite; no production access
- command: node --import tsx --test tests/timetable/attachments.test.ts tests/timetable/named.test.ts tests/timetable/database.test.ts tests/timetable/appearance.test.ts tests/qna/write.test.ts; npm run typecheck; npm run check:harness
- result: PASS
- observed: Ten focused tests passed before adding the request-bridge regression. The extended attachment test separately passed 2/2, covering three copies, four/duplicate denial, owner isolation, frozen copies after source mutation/deletion, atomic rollback, hidden/restore boundaries, authorized parent deletion and withdrawal retaining published copies. Typecheck exited 0; harness reported 48 contracts and 52 fixtures. An ambiguous SQL alias in the first attempt was repaired before these passes.
- limitations: Browser guest page renders. Browser auto-review rejected the synthetic localhost login twice and requested explicit user approval; authenticated browser acceptance is pending. Hosted Supabase and deployment are not tested. Final complete verification and fresh-context review remain NOT_RUN.
