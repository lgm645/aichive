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

## Correction verdict and CI

- subject_commit: 50504accd83312f4fe15dd95aa34196e5760fc2c
- check: Fresh-context source correction verdict; safe Linux CI
- result: PASS
- observed: The reviewer scored both catalog-forgery and current-appearance findings resolved, with no further correction requested for those findings. The documenter confirmed this is an ordinary extension and preserved PRODUCT.md, DESIGN.md, sidecar and global tokens. GitHub quality workflow completed checkout/install, harness, typecheck, full tests and build successfully.
- evidence: https://github.com/lgm645/aichive/actions/runs/42085568476
- limitations: Source review is not independent visual approval. This CI precedes the final scoped embedded-button CSS correction; that final head requires its own CI receipt on PR #108.

## Authenticated browser acceptance and final CSS correction

- subject_commit: 50504accd83312f4fe15dd95aa34196e5760fc2c plus the scoped data-timetable-editor/Q&A button selector working diff
- environment: Production Next preview on loopback; isolated in-memory PGlite and synthetic provider/accounts only; user explicitly authorized the synthetic login
- check: Representative real browser storage/composer/public-copy flow; desktop and 390x844 mobile; final typecheck/build
- result: PASS
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6]
- observed: Preserved default loaded, copy saved as a separate record and new question opened. Title/body/category remained after selecting an existing timetable and searching an exact full section code inside the shared editor, then saving/attaching a new timetable. An injected one-request save failure retained timetable edits and question text; dirty close offered continue/cancel. Three attachments disabled the add control. Actual question submission redirected to a detail page showing all three copies. Renaming the original did not change the published name. The third copy retained its 19px font and omitted professor field. No nested forms were present; Escape closed the clean dialog and returned focus to its opener.
- observed_css: First desktop capture exposed Q&A's white-important button color overriding embedded white secondary controls. The correction excludes the shared editor from Q&A base/hover/disabled button selectors. Final computed colors are ink rgb(32,33,36) on white for secondary controls, white on red rgb(200,16,46) for primary controls. Final mobile dialog bounds were x19..356 within width390, with document width375 and no horizontal document overflow. Desktop/mobile inline captures were visually inspected; viewport override was reset. Final typecheck/build exited 0. The source reviewer scored this visibility correction resolved and retained the two earlier resolved scores.
- evidence: Local-only representative question /qna/de8e4ccc-96a2-43b5-b712-fc4bdb1f95b7; final completion and exact-head CI receipt are recorded on PR #108.
- limitations: Inline captures were available to the root only; the browser API provided no screenshot file-save path for independent visual review. This synthetic provider exercises the real app and SQL but is not hosted Supabase integration. Source deletion/withdrawal/hidden/atomic rollback and negative owner cases are automated PGlite evidence above; they were not all repeated in the browser. No real scraping, external account login, production migration, merge or deployment occurred.
