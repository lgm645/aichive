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

## Review corrections and automated verification

- subject_commit: 61977003c6d45cf4b76aa2948515a5f233005b53; corrections are the explicitly scoped working diff adding catalog fingerprints and current-editor appearance handoff
- environment: Windows; Node 24.11.1; in-memory PGlite; TEST_CONCURRENCY=2; no production access
- command: npm test; node --import tsx --test tests/timetable/attachments.test.ts; npm run typecheck; npm run check:harness; impeccable detect --json src/timetable/ui src/app/qna/question-composer.tsx
- result: PASS
- observed: Full suite passed 354/354 on the implementation before review corrections. The additive correction then passed the focused attachment tests 2/2, including canonical SHA-256 matching for all 5,588 official catalog sections, rejection of forged names/locations/meetings, and denial of direct private-helper/registry access. Typecheck and harness passed on the correction; the UI detector returned an empty findings array. The separate question request-bridge test passed 4/4 earlier. No existing migration/hash was changed.
- review: Fresh-context source reviewer requested two fixes: direct-RPC official course validation and using current in-memory appearance when storage fails or another tab changes it. The correction adds a private catalog fingerprint registry/public validation wrapper and passes current WeeklyView appearance through the shared editor to attachment preparation. Source documenter found no new global design rule; PRODUCT/DESIGN/sidecar/global tokens are preserved. Correction verdict is pending.
- limitations: Full suite is not repeated locally after the additive correction; final-head CI remains required. Build and authenticated browser acceptance are pending. The review and documenter are source-only because no screenshot file was available to them.

## Production build of the review correction

- subject_commit: 61977003c6d45cf4b76aa2948515a5f233005b53 plus the catalog-validation and appearance-handoff correction working diff
- environment: Windows; Node 24.11.1; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; Next telemetry disabled
- command: npm run build
- result: PASS
- exit_code: 0
- observed: Next production build completed and included the timetable API, question composer, question detail and existing routes. Servers using this worktree's .next output were stopped before building. The independent synthetic provider then restarted with all additive migrations; the production preview runs on loopback only.
- limitations: This proves local compilation/build, not hosted Supabase or deployment. Authenticated browser verification remains gated by the pending explicit synthetic-login approval.
