# Evidence #15: Personalized Notice Subscriptions + Unified Notice Feed MVP

Contract: [Task #15](../tasks/15-notice-feed.md). Plan: [ExecPlan](../../docs/exec-plans/15-notice-feed.md). Records describe observations, not intended results.

## M0 preflight

```yaml
recorded_at: 2026-10-09T02:58:41+09:00
subject_commit: d065f7a83572e24ea024159d10ab7da2e972d7cd
environment: Windows; Node 24.11.1; npm 11.6.2; no database writes
check: merged-baseline and actual Issue/branch discovery
command: git fetch origin --prune; git status --porcelain=v1 --branch; git rev-parse HEAD main origin/main; git ls-remote origin refs/heads/main refs/heads/feat/13-qna-archive; git switch main; git pull --ff-only origin main; GitHub browser PR/Issue/main/Actions/open-Issue inspection; git switch -c feat/15-notice-feed; git push -u origin feat/15-notice-feed; git ls-remote origin refs/heads/feat/15-notice-feed
result: PASS
exit_code: 0
acceptance_criteria: [AC-1]
observed: Local main, origin/main, actual Git remote main and GitHub main/PR merge link match the full subject SHA. Main worktree/index/untracked clean; one worktree. PR #14 MERGED; Issue #13 CLOSED(completed); feat/13-qna-archive deleted remotely and no local matching branch. Actual main includes Auth/verification/Q&A source/migrations. No open Issues; created actual Issue #15 and new unstacked feat/15-notice-feed, pushed/tracking and remote-confirmed at base SHA.
evidence: https://github.com/lgm645/aichive/actions/runs/37819318540 — actual main Harness quality completed successfully at d065f7a; https://github.com/lgm645/aichive/issues/15
limitations: Main quality CI is not new feature verification; no production operations or scraper workflow execution.
```

Initial sandbox Git FETCH_HEAD write and Docker named-pipe read were denied; authorized scoped escalated Git fetch/pull/push and Docker version subsequently PASS. Docker reports healthy Linux server; runtime pin matches. Connected GitHub app returns repository 404/issue-search 422; GitHub CLI absent. Automatic approval review rejected extracting Git credentials for REST as credential probing/unauthorized reuse; that command did not run and no credentials were read/output/stored. Existing authenticated GitHub browser safely supplies actual status and Issue creation; no outstanding environment blocker.

## M1 foundation

```yaml
recorded_at: 2026-10-09T03:13:27+09:00
subject_commit: a6b876004774c91740f3aa593469d6ee1ee04fee plus uncommitted 018 migration, model.test.ts and checksum-manifest additions
environment: Windows; Node 24.11.1; npm 11.6.2; PGlite memory; dedicated loopback Supabase/Docker Linux
check: source/subscription/default/withdrawal model and actual migration preservation
command: node --import tsx --test --test-concurrency=1 tests/notices/model.test.ts tests/auth/migration.test.ts; npm run check:harness; pinnedCli start (excluded ancillary services); pinnedCli migration up --local twice; local postgres in-memory before/after table comparison
result: PASS
exit_code: 0
acceptance_criteria: [AC-2, AC-4, AC-8, AC-9, AC-11]
observed: Six focused tests pass, zero failures/skips. Full legacy row/account preservation, unknown historical source backfill as retired, injected 018 transaction rollback/retry, source FK, canonical defaults once, no preference reset after nickname/ensure/settings, withdrawal preferences removal, raw role/helper denial and accidental-grant RLS denial pass. All reviewed old migration checksums pass. Harness eight contracts/52 fixtures pass. Actual local stack start succeeds; 018 applies and repeat skips recorded versions; ledger contains 18 versions through 202610090018; seven pre-existing Auth/profile/verification/Q&A tables compare exactly unchanged. Existing local stack had no legacy notices/app_meta table; new empty notices/bootstrap is established, while populated-notice preservation is proven in memory and remains required in actual scratch recovery.
evidence: concise observed runner summaries; no raw DB rows, keys, provider diagnostics or logs saved
limitations: Actual subscription/feed/PostgREST/browser behavior not yet implemented or established; real concurrency/plan/recovery remain M7.
```

## Milestone verification

```yaml
recorded_at: 2026-10-09T04:36:00+09:00
subject_commit: 3e60681ccd277f3a25c66659dd8bdb766a8d4a2d plus uncommitted browser fixture URL/stage-label refinement and provider cross-owner cancellation assertion
environment: Windows; Node 24.11.1; npm 11.6.2; dedicated loopback Supabase/Docker Linux; production Next; Edge 154.0.4258.62 disposable profile
check: M7 actual browser, provider repeat, migration repeat and affected baseline regressions
command: npm run test:notices:local -- browser; npm run test:notices:local -- provider; pinnedCli migration up --local with before/after ledger assertion; npm run test:auth:local -- provider; npm run test:verification:local; npm run test:qna:provider; npm run test:qna:http; npm run test:qna:browser; npm run typecheck; npm run check:harness
result: PASS
exit_code: 0
acceptance_criteria: [AC-3, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11]
observed: Notice Edge five groups pass guest public/source/detail/login CTA, real unverified A/C 50+12 and B-only feeds, empty/search/filter/reload/session/pagination, subscription changes, verified requests and capability-native review/default/state forms, planned cancellation/support without auto-subscription, literal stored XSS and safe link omission, zero candidate sentinel requests, withdrawal/stale denial/private preference removal/requester unlink/public retention and 390px no overflow. Provider rerun passes five groups including direct cross-owner cancellation denial. Actual migration repeat retains all 24 version rows unchanged through 024 without reset. Auth provider seven groups, verification thirteen checks, Q&A provider seven/HTTP five/browser seven groups pass actual identity/role/Storage/races/restriction/withdrawal/archive/Korean pagination/image workflows. Typecheck and harness eight contracts/52 fixtures pass.
evidence: Ignored synthetic-only screenshots .recon/issue15-my-feed.png and .recon/issue15-sources-mobile.png visually inspected; actual Issue #15 open with linked Task/Evidence/ExecPlan; concise aggregate runner outputs only
limitations: Browser rerun after opaque-ID repair initially failed request creation because the test had assigned the exact candidate URL to an already registered source; correct duplicate denial was observed, then the fixture metadata URL was made distinct and the full browser suite passed. No application change was needed for that test-fixture collision. Source metadata/default/refresh state was restored and only generated rows/accounts removed after every run. Supabase getSession warning occurs only in fixture refresh-token setup; application authorization uses getUser/requireAccount and SQL identity. M8 full verification and exact CI remain.
```

M7 explicit security inspection: PASS, eleven notice-related tables have RLS and zero anon/auth raw SELECT/INSERT/UPDATE/DELETE grants; every notice SECURITY DEFINER function has empty search_path and private helpers have zero anon/auth EXECUTE grants. Actual PostgREST bypass/privacy/XSS/SSRF/withdrawal negatives pass as above. Scoped source search found no arbitrary fetch/axios/raw HTML rendering/elevated credential/raw diagnostic in new notice production code; final full-range review remains M8. Actual small-fixture EXPLAIN proves a bounded Limit returning 31 rows and presence of five relevant indexes, not a production-scale latency or guaranteed planner index-choice claim.

M7 partial recorded 2026-10-09T04:16:20+09:00; subject ced33547a50a83b16db6b55d389a8b33b15cc38d plus uncommitted actual integration harness/024/form-decoding/opaque-ID repairs: actual local `migration up --local` and repeat PASS through 023, preserving nine pre-existing notice/Auth/profile/verification/Q&A tables exactly without reset. `npm run test:notices:local -- provider` initially FAIL at source-default rewrite: Supabase PostgREST safeupdate code 21000 rejects DELETE without WHERE; new forward 024 adds an explicit predicate and subsequent actual provider suite PASS (5 groups, exit 0). Real shared driver/adapters ingest 93 Korean rows (31 per A/B/C), repeated batch/re-crawl/title update and zero-row parser failure preserve IDs/links/first_seen. A/C 50+12 versus B31, filters/observation/public DTO/privacy, 12 duplicate plus 12 mixed RPC races, PostgREST/raw/forged owner denial, source requests/review/state/defaults, withdrawal and zero sentinel candidate fetches PASS. Actual EXPLAIN ANALYZE returns bounded Limit with 31 fixture rows; five FK/unique/order indexes exist, no per-row source queries. `npm run test:notices:local -- migrations` PASS: generated scratch databases, pre-feature 17-version pg_dump/pg_restore, deliberate 018 failure rollback/schema/ledger preservation, canonical retry/repeat to 24, unchanged 15 populated notice/Auth/profile/verification/Q&A table snapshots and eight private RLS tables with zero anon/auth raw grants. Both scratch DBs removed; existing stack retained.

`npm run test:notices:local -- http` PASS (3 groups, exit 0) on production Next/localhost with the same guarded Supabase DB: native login cookies/subscription 303 idempotence/unverified eligibility; forged/duplicate/malformed UTF-8/oversized/JSON/cross-origin forms deny; all notice routes private/no-store, no Auth/account/email in rendered HTML; verified request/review/default forms, file/FTP denial and zero actual loopback sentinel touches; scoped refresh-cookie rotation, native withdrawal/stale denial, public notices preserved, legacy RSS GUID/XML escaping/public max-age=300 and refresh GET contract preserved. Strict percent-decoding repair is covered by 6 subscription/migration tests, typecheck and a safe production rebuild PASS. Supabase's warning about fixture getSession was observed in the test's refresh-token setup only; application authorization still uses getUser/requireAccount and SQL auth.uid, never cookie user metadata.

First actual Edge 154.0.4258.62 suite FAIL at opaque notice detail (encoded colon ID), with no script execution or leaked data. Focused SSR/HTTP diagnostics showed API lookup correct but dynamic route ID still percent-encoded. Repair decodes once at the route boundary and keeps IDs opaque (no NFC search normalization). `tests/notices/catalog.test.ts` PASS (3 cases), including colon/literal percent/slash/decomposed Unicode and malformed-byte rejection; harness 8/52 PASS. Temporary identifier-shape diagnostics were removed. Actual browser rerun and baseline regressions are outstanding at this recoverable partial checkpoint, not a completion claim. All failed/passed fixture runners restore original source/default/refresh metadata and delete only generated rows/accounts; no upstream notice requests, production credentials or raw logs saved.

M6 recorded 2026-10-09T03:48:29+09:00; subject 9f24f322ec3099c453100f000c732ee2898f398f plus uncommitted 023/catalog/UI/safe-rendering/Auth navigation/architecture/test/checksum changes: PASS `node --import tsx --test --test-concurrency=1 tests/notices/catalog.test.ts tests/auth/migration.test.ts` (5 cases, zero failures/skips), typecheck and harness (8/52), and production `npm run build` with safe memory DB, exit 0. AC-5/9/10: all new routes compile as dynamic SSR; forms have bounded strict payloads and same-origin/account gates, authoritative 303 results, pending state and generic error messages. My feed is the default notice entry with separate all/source/detail/request routes; guest login CTA/no private fallback, unverified subscriptions, no-subscription/no-notice/no-match states, Korean literal search and page controls are implemented. Catalog test demonstrates active/all/own filtering before bounds across 66 sources and A/B isolation. Notice return paths accept only fixed local routes/source namespaces, denying query/traversal/scheme/encoded delimiters. Existing root/RSS reject unsafe rendered link schemes while retaining valid original links, GUIDs, cache/cooldown and exact KNU internal redirect. Initial sandbox build failed Windows Turbopack junction creation (access denied); the identical safe build under authorized normal workspace access PASS. This is compilation/model evidence, not actual browser behavior; M7 remains required.

M5 recorded 2026-10-09T03:34:13+09:00; subject 0087ddbb932df999b7d32c43a2c529920171f80b plus uncommitted 022/requests/management/collector integration/runbook/checksum/tests: PASS `node --import tsx --test --test-concurrency=1 tests/notices/requests.test.ts tests/notices/ingestion.test.ts` (4 cases, zero failures/skips), typecheck and harness (8/52), exit 0. AC-2/4/6/7/8/9: actual shared collector/adapters operate only on mocked repository targets, despite DB metadata pointing to loopback/metadata addresses; same-source duplicate becomes one stable ID, title update/re-ingestion preserves first-seen and original link, missing publication/KST and source failure preserve stored rows, paused/retired targets perform zero fetches, cooldown remains atomic. Memory SQL validates verification/restriction gates, exact duplicate rejection, requester privacy/cancellation/withdrawal unlink, four noncancelled statuses, planned cancellation retention, rejection reason, explicit notice_source_manager (ordinary admin/reviewer denied), trusted active registration before support, no automatic subscription, metadata identity stability, new defaults affect later accounts only and audit persistence/revocation. File/FTP/script/credential URLs deny; stored loopback/metadata candidates are not accessed. Real provider/ingestion/browser/recovery remains M7.

M4 recorded 2026-10-09T03:22:09+09:00; subject d7d0fce1be41830def8c1cf3530305e814fd3b05 plus uncommitted 021/private-feed service/tests/checksum: PASS `node --import tsx --test --test-concurrency=1 tests/notices/feed.test.ts` (2 cases, zero failures/skips), typecheck and harness (8/52), exit 0. AC-5: 93 Korean notice fixtures across A/B/C; User A sees only A/C (50+12, stable disjoint tied-time pages), User B only B (31). Source/substring filters remain within owned subscriptions. Unsubscribe A and subscribe B produces B/C; zero subscriptions produces an empty personalized feed and explicit has_subscriptions=false, never public fallback. Paused subscribed history remains visible with state, as D-12 requires. Guests/withdrawn/forged-owner/unbounded page attempts deny, while public all feed remains accessible. Actual provider/query plan/browser observations remain M7.

M3 recorded 2026-10-09T03:18:14+09:00; subject bb44ec6cd86ac9a50f5f9a782453668113dbbcae plus uncommitted 020/subscription services/form/tests/checksum: PASS `node --import tsx --test --test-concurrency=1 tests/notices/subscriptions.test.ts` (3 cases, zero failures/skips), typecheck and harness (8/52), exit 0. AC-3/8/9: account identity is provider/SQL-derived; unique private rows, repeated subscription/unsubscription and retained retired-source no-op are safe; actual changes only consume the 60/minute configurable technical budget. Unverified/revoked/community-restricted subscriptions pass; guest/unconfirmed/withdrawn, raw mapping/helper, missing/inactive new subscription and forged owner/role/email/Auth ID/URL fields deny. A/B DTOs contain only each account's source status with no account identifiers. Malicious loopback/metadata/file/FTP URL fields are rejected and no arbitrary fetch operation exists. Actual multi-connection provider/browser concurrency remains M7.

M2 recorded 2026-10-09T03:13:27+09:00; subject 7bb0f86a4ca29f300511a2bf3de4099b273388e9 plus uncommitted 019 migration/src/notices public-read/validation/read.test/checksum additions: PASS `node --import tsx --test --test-concurrency=1 tests/notices/read.test.ts` (2 cases, zero failures/skips), `npm run typecheck` and `npm run check:harness` (8 contracts, 52 fixtures), exit 0. AC-2/5/9: eleven active sources; paused historic source still readable; 55 Korean rows exercise bounded nonoverlapping deterministic pages, literal NFC Korean substring/category/source filters, missing-publication observation fallback, no internal keys and generic errors. SQL/TS guards reject unsafe/credential/malformed schemes and preserve the exact source-bound knu-main redirect; untrusted text remains text in DTO. Joined bounded query carries source composites without per-row source lookup. Actual 019 provider/HTTP/browser observations remain NOT_RUN until M7.

M0 contract/plan/evidence diff: `npm run check:harness` PASS, eight contracts and 52 deterministic boundary fixtures. Initial Markdown Evidence field failed the checker; corrected to its required relative-path format and recheck PASS. `npm ci --no-audit --no-fund` PASS, 80 locked packages installed under Node 24.11.1/npm 11.6.2. No dependency/lockfile change.

M8 full verification/security review/exact code and final CI: NOT_RUN at this M7 checkpoint. No implementation-complete claim.

## M8 final local verification

```yaml
recorded_at: 2026-10-09T04:47:12+09:00
subject_commit: f03473a7214794238ce865020b250279d84a0311
environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; NEXT_TELEMETRY_DISABLED=1; test concurrency 1
check: locked full verification and full-range scope/security implementation review
command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; git diff --check origin/main...HEAD; frozen-file/hash and added-content scan; guarded actual security-catalog assertions
result: PASS
exit_code: 0
acceptance_criteria: [AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12]
observed: Locked install adds 80 packages with no dependency/lockfile change. Both full and production audits report total 0, all five severity categories 0. Typecheck PASS. All 33 discovered test files run: 105 PASS, 0 FAIL/cancelled/skipped/todo; seventeen new notice cases cover model/reads/feeds/catalog/requests/subscriptions/ingestion/route IDs. Production Next build PASS; all notice routes dynamic SSR. Both harness modes PASS eight contracts and all 52 named deterministic fixtures. Entire origin/main...HEAD diff check PASS; 58 scoped files, seven added forward migrations, 17 frozen main migrations/checksums unchanged, SPEC/PROJECT_STATE/workflows/lockfile untouched. Added-content credential-pattern scan PASS; no secrets/debug/raw logs staged. Reviewed every new notice production module/UI/SQL and minimal Auth/proxy/legacy ingestion/rendering diff: account-derived private RPCs, narrow DTOs, bounded SQL joins, state/withdrawal locks, no shared personal cache, no arbitrary network target/raw HTML, safe original links and exact KNU redirect retained. Final actual security catalog recheck PASS eleven RLS tables, zero anon/auth raw grants, zero nonempty definer search paths and zero client private-helper EXECUTE grants.
evidence: Concise observed summaries; actual local/tracking/remote code SHA matches subject; fetched main and actual remote remain immutable d065f7a83572e24ea024159d10ab7da2e972d7cd
limitations: Implementation review is not fresh-context independent review or production-scale load testing. Exact code CI and final metadata CI are separately required below. Inherited public refresh/runtime-DDL/robots limitations remain the canonical security-rule follow-up scope.
```

Owned production localhost:3100 server stopped before install/build, with process identity checked. Dedicated local Supabase stopped after fixture cleanup; its database backup volume is verified retained. Scratch databases/disposable Edge profiles were removed by guarded runners. No production access, upstream scraping, dependency update, PR, merge, Issue closure or deployment occurred.

## Exact code CI and final metadata gate

```yaml
recorded_at: 2026-10-09T04:50:29+09:00
subject_commit: f03473a7214794238ce865020b250279d84a0311
environment: GitHub Actions ubuntu-latest; repository Node/npm pin; explicit memory DB; no production secrets/services/scraping
check: exact code HEAD Harness quality
command: GitHub workflow_dispatch of .github/workflows/ci.yml from feat/15-notice-feed; inspect run and full commit link
result: PASS
exit_code: null
acceptance_criteria: [AC-12]
observed: Harness quality run 38 reports Status Success; Harness, types, tests, build job succeeded in 2m 41s. The run's full commit link is exactly the subject SHA and branch is feat/15-notice-feed. Locked install/harness/typecheck/all tests/build are the unchanged quality workflow; operational collection workflow was not run. Local/tracking/actual remote match subject, ahead/behind 0/0 and worktree/index/untracked were clean before this final metadata-only diff.
evidence: https://github.com/lgm645/aichive/actions/runs/37834105601
limitations: GitHub provider status is observed; there is no locally measured CI shell exit code. Actual Supabase/browser/recovery evidence is local and separate from memory-only CI. Ubuntu runner image migration notice is informational.
```

This final record changes only Task/Evidence after the verified code SHA. It cannot contain its own resulting SHA or a future CI result. Before stopping, the executor pushes it, verifies its exact full HEAD CI SUCCESS and rechecks local/tracking/actual remote equality, clean worktree/empty index/untracked and ahead/behind 0/0. The actual final SHA and successful run are published in the open Issue #15 and executor final report, supplying durable shared-state confirmation without creating another unverified evidence commit. Next exact action is fresh-context independent review of Personalized Notice Feed Issue. No required implementation check is deferred; independent review/PR/merge/release are separate states.

## Independent review FAIL and M1/M2 remediation

The earlier implementation/CI records remain historical. Fresh-context independent review of 23f94af598a594e1c7605f0c34591f16d7c5cdc2 returned REVIEW FAIL: BLOCKER 0 / MAJOR 0 / MINOR 2 / NOTE 0, mandatory fixes YES and PR-ready NO. The user authorized only M1 opaque source identifiers and M2 source-detail title layout. Migrations 001-024 and all schema/security/product/dependency definitions remain frozen; no 025 is needed. Remediation RESOLVED dispositions below do not replace independent re-review.

```yaml
recorded_at: 2026-10-09T11:17:35+09:00
subject_commit: 23f94af598a594e1c7605f0c34591f16d7c5cdc2
environment: Windows; Node 24.11.1; npm 11.6.2; retained dedicated loopback Supabase; reviewed production Next build; Edge 154.0.4258.62 disposable profile
check: read-only preflight and actual M1/M2 reproduction before application edits
command: git fetch origin; git ls-remote origin refs/heads/feat/15-notice-feed refs/heads/main; git status/diff/cached-diff/untracked/ahead-behind checks; guarded local source-ID HTTP/RPC probe; guarded production Edge source-detail layout probe
result: FAIL
exit_code: 1
acceptance_criteria: [R-1, R-2]
observed: Preflight PASS local/tracking/actual remote all equal subject, main d065f7a83572e24ea024159d10ab7da2e972d7cd, branch ahead/behind 0/0 and main 10/0, empty worktree/index/untracked. Distinct NFD/NFC source rows have different visible names: guest service/HTTP and direct get_my_notice_source RPC preserve NFD, while mySource and logged-in HTTP return NFC metadata. Actual Edge guest/manager mobile each clientWidth 390, scrollWidth 429, h1 clientWidth 358, h1 scrollWidth 412; 390px desktop emulation also overflows (client 375, scroll 428). Screenshot inspection confirms the overflowing source h1. New service regression fails with actual NFC versus expected NFD before the fix.
evidence: Independent review supplied by user; concise actual probe values; ignored screenshots/probes under .recon
limitations: M1 probe reports observed FAIL without a nonzero shell status; combined result and exit_code above include the failing Edge/unit checks. Initial temporary probe failed TypeScript CJS top-level-await compilation before any fixture writes; wrapping it in async run allowed the actual reproduction. No production or upstream access.
```

```yaml
recorded_at: 2026-10-09T11:17:35+09:00
subject_commit: 23f94af598a594e1c7605f0c34591f16d7c5cdc2 plus uncommitted M1/M2 application, focused notice tests and Task/Evidence remediation diff
environment: Windows; Node 24.11.1; npm 11.6.2; dedicated guarded loopback Supabase/Docker Linux; production Next; Edge 154.0.4258.62 disposable profile; ordinary tests use explicit PGlite memory DB and test concurrency 2
check: M1/M2 observed regression matrix and required local verification
command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; npm run test:notices:local -- provider; npm run test:notices:local -- http; npm run test:notices:local -- browser; git diff --check origin/main...HEAD; git diff --check
result: PASS
exit_code: 0
acceptance_criteria: [R-1, R-2, R-3, AC-3, AC-5, AC-7, AC-8, AC-9, AC-10, AC-12]
observed: Locked install adds 80 packages; both current audits total 0 at every severity. Typecheck/build PASS. All 34 discovered test files run: 106 PASS, 0 FAIL/cancelled/skipped/todo, versus reviewed 33/105; one added service test audits nine source-ID RPC boundaries across NFC/NFD/spaces/case/compatibility/percent/slash while display text still NFC-normalizes/trims. Harness both modes PASS eight contracts and 52 fixtures. Actual provider six groups, production HTTP four groups and Edge seven groups PASS. Direct PostgREST RPC and SQL rows establish NFC/NFD public/own reads, independently stored and coexisting subscriptions, selective unsubscribe, exact SQL-filtered personal feeds, other-account isolation, NFD manager state and defaults without altering NFC. Production HTTP/native Edge also establish exact manager request-to-NFD linkage, identity-safe redirects and defaults retaining both IDs. Guest and member source/notice URLs preserve colon/literal percent/encoded slash/NFC/NFD/percent representation; HTTP double encoding never aliases a different decoded ID. Production Edge 390px guest/member/manager each scrollWidth 390 <= clientWidth 390, complete 120-character unbroken title wraps and heading scrollWidth <= heading clientWidth. Normal cse routes and management's existing long request h2 also fit; only source detail h1 receives scoped CSS. Existing privacy/forged-owner/raw access/capability/cross-origin/XSS/safe-link/withdrawal/session/RSS checks pass; zero candidate fetches. All fixture source/default/refresh metadata restore and owned rows/users/profiles are cleaned.
evidence: Actual provider/HTTP/Edge concise PASS group summaries and 390/390 layout measurements; screenshots .recon/issue15-repair-source-guest-390.png, .recon/issue15-repair-source-member-390.png, .recon/issue15-repair-source-manager-390.png remain ignored and uncommitted
limitations: First new HTTP run FAIL (42703) because its test queried DTO url instead of stored candidate_url; the test query and matching browser fixture query were corrected, and the whole HTTP suite re-ran PASS. Both initial sandbox audits were BLOCKED by registry DNS; authorized registry audit reruns PASS, not historical audit evidence. Shared Auth/verification/Q&A code and schemas are unchanged, so unrelated full provider/Storage/browser suites were not blindly repeated; ordinary npm test still executes all discovered files. No migration/reset/dependency upgrade/real scraping/production access. Exact remediation code and final HEAD CI are still pending at this record.
```

Source-ID audit: public source detail and feedArgs already use opaqueId; dynamic source/notice routes already decode once with routeIdentifier; navigation encodes exact IDs; hidden/select form values and source/request DTOs carry exact strings. Corrected mySource/setSubscription, manageSource/reviewRequest/setDefaults, POST subscription/source destination IDs and the comma-separated defaults parser (no per-ID trim or Unicode conversion). Inspection of frozen 019-024 confirms source predicates, joins, inserts, deletes and manager audit subjects use exact p_source_id/p_source_ids; SQL normalization applies only to human text/title queries. The actual direct RPC/DB matrix corroborates this distinction.

- M1 MINOR: RESOLVED after actual Supabase/provider, production HTTP and Edge PASS.
- M2 MINOR: RESOLVED after actual Edge guest/member/manager 390px PASS and normal-source/management-heading regression PASS.
- Required next gate: scoped commit/push, exact remediation code CI SUCCESS, final Task/Evidence checkpoint and exact final HEAD CI SUCCESS; then fresh-context re-review of Issue #15. REVIEW FAIL is retained; PR-ready approval is not claimed.

Remediation diff audit recorded 2026-10-09T11:20:58+09:00; subject reviewed HEAD plus the explicitly scoped uncommitted diff: PASS `node .recon/issue15-remediation-audit.mjs`, both working/full main-range diff checks and post-record harness. Exactly thirteen candidate files: five production notice files, six focused notice test files, two Task/Evidence records. No schema/migration/checksum/dependency/lockfile/SPEC/shared Auth/Q&A changes, tracked recon/screenshots/probes, credential-shaped additions or local absolute paths in records. Every production change was inspected: existing opaqueId replaces human text validation at ID boundaries, defaults splitting preserves each exact ID, and only the source h1 receives the wrapping class. The initial path scan falsely matched the colon/slashes in an ordinary HTTPS URL; the corrected path-boundary scan establishes zero actual local absolute paths. Final committed-range audit and exact CI remain separate gates.

## Exact remediation code CI and final checkpoint

```yaml
recorded_at: 2026-10-09T11:26:29+09:00
subject_commit: 5eb79ea625a33255ae20796ef24a3671082c0d69
environment: GitHub Actions ubuntu-latest; repository Node/npm pin; explicit memory DB; local Windows isolated Supabase catalog confirmation before preserved shutdown
check: exact remediation code quality CI, committed scope audit and actual security/cleanup confirmation
command: scoped commit/push and git ls-remote SHA comparison; GitHub workflow_dispatch ci.yml from feat/15-notice-feed; inspect full commit link and job status; node .recon/issue15-remediation-audit.mjs; git diff --check 23f94af598a594e1c7605f0c34591f16d7c5cdc2...HEAD; git diff --check origin/main...HEAD; guarded local security/ledger/fixture assertions; owned server shutdown and pinnedCli stop with retained-volume assertion
result: PASS
exit_code: null
acceptance_criteria: [R-1, R-2, R-3, AC-12]
observed: Harness quality run 40 reports Status Success with exact subject full SHA and feat/15-notice-feed; Harness, types, tests, build job succeeds in 2m 40s. All required local checks in the preceding record apply to this committed application/test code. Local/tracking/actual remote equal subject with ahead/behind 0/0 and clean worktree/index/untracked before this metadata diff. Reviewed-HEAD remediation range contains exactly thirteen scoped files; full main range contains 59 files, including the one newly added regression test. Frozen 001-024/schema/SPEC/dependencies/lockfile/shared Auth/Q&A remain unchanged in the remediation range; no 025, tracked recon/screenshots/probes/debug/credentials or local absolute paths in records. Actual isolated final catalog PASS eleven RLS tables, zero raw anon/authenticated grants, zero nonempty definer search paths and zero private-helper client EXECUTE grants; ledger has exactly 24 versions ending 024 and no remaining generated opaque source rows. Owned localhost:3100 test server is stopped and port absent; dedicated Supabase is stopped with its database backup volume verified retained. Fixture accounts/rows and disposable browser profiles cleaned.
evidence: https://github.com/lgm645/aichive/actions/runs/37874280398
limitations: CI status is an observed provider result, not a locally measured CI shell exit code. Earlier local commands and committed scope/catalog checks exit 0. M1/M2 are implementation RESOLVED; fresh-context independent re-review has not yet occurred, so the prior REVIEW FAIL and PR-ready NO remain history and no new review PASS is claimed.
```

This final remediation metadata snapshot changes only Task/Evidence, carrying the already confirmed code SHA above. Its own resulting SHA and exact CI outcome cannot be known inside its commit. The executor must push it, confirm exact FINAL HEAD CI SUCCESS, audit the metadata-only and entire remediation ranges, and recheck local/tracking/actual remote equality, ahead/behind 0/0 and empty worktree/index/untracked before STOP. Publish the actual final SHA and CI link in open Issue #15 and the final report without creating another unverified metadata commit. Next exact action: fresh-context re-review of Issue #15. No PR, merge, Issue closure or deployment is authorized or performed.


## Second independent re-review and N1/N2 remediation checkpoint

- recorded_at: 2026-10-09T16:41:00+09:00
- subject_commit: 913df3b9eb9b6b9f541bcb976026363fc88b4e22; explicitly uncommitted N1/N2 application/test/Task/Evidence diff where noted below.
- environment: Windows, Node 24.11.1, npm 11.6.2; ordinary checks use explicit PGlite memory and no DATABASE_URL; actual checks use guarded loopback AICHIVE Supabase and production Next. Generated credentials remain in memory, values suppressed.
- check: second independent review and remediation preflight
- result: FAIL (independent review), PASS (preflight)
- observed: reviewed HEAD has REVIEW FAIL, BLOCKER 0 / MAJOR 0 / MINOR 2 / NOTE 0; mandatory fixes YES, PR-ready NO. That review independently confirms historical M1/M2 RESOLVED. Fetch/ls-remote confirm local/tracking/actual feature HEAD equal 913df3b9eb9b6b9f541bcb976026363fc88b4e22 and immutable main d065f7a83572e24ea024159d10ab7da2e972d7cd, 0/0 and clean worktree/index/untracked before scoped edits. Issue OPEN; branch PR search shows zero open/closed results.
- limitations: historical CI on 913df3b is not new remediation evidence.

- check: pre-edit N1/N2 actual DB/HTTP reproduction
- command: node --import tsx .recon/issue15-n1n2-old.ts
- result: FAIL
- exit_code: 1
- acceptance_criteria: [R-4, R-5]
- observed: before production edits, valid fixture IDs A, B and A,B are separate active registered rows. Read/render/reason-only unchanged POST of [A,B as one ID] returns 303 saved but persists the two A/B fragments. Canonical 78-code-point/143-UTF-16-unit emoji ID is stored exactly by setDefaults, then both response and getDefaults fail unavailable; management GET 200 has no defaults form. Fixture rows/accounts are removed and baseline metadata restored.
- root_cause: N1 management input joins IDs with comma and action splits comma; N2 defaultsDTO counts UTF-16 string.length instead of the canonical opaqueId code-point contract.

- check: focused old-code regression and corrected service/form contract
- command: node --import tsx --test tests/notices/defaults.test.ts
- result: FAIL (reviewed production source), PASS (corrected diff)
- exit_code: 1 (old), 0 (new)
- acceptance_criteria: [R-4, R-5]
- observed: old 5-test run has 2 PASS / 3 FAIL: repeated source_ids denied, valid astral DTO unavailable, and malformed control-character read DTO accepted. Corrected run has 5 PASS / 0 FAIL / 0 SKIP. Tests retain exact ASCII/comma/multiple/NFC-NFD/emoji/percent/space IDs, empty selection and safe malformed-array/count/duplicate/unknown-field/reason behavior.
- implementation: native multiple select submits existing source_ids repeatedly; feature-only strict parser permits only this list (max 50), action getAll() delegates each ID to existing setDefaults/opaqueId, with unchanged capability/origin/reason/SQL constraints. Current defaults absent from the first active catalog page remain selected. Defaults DTO maps through opaqueId(id,128), wrapping malformed read data as unavailable. No delimiter, trim, normalization, case folding or new identifier limit. Related notice source/request/feed DTOs and mutation/filter/route boundaries have no other source-ID UTF-16 max check; human text and bounded encoded-route prechecks retain their separate contracts.
- limitations: N1/N2 UNRESOLVED until corrected actual provider/HTTP/Edge PASS.

- check: new actual HTTP regression against reviewed production build
- command: npm run test:notices:local -- http
- result: FAIL
- exit_code: 1
- observed: original two HTTP groups pass. New read/render/unchanged POST/DB assertion fails in http.ts at the comma singleton round trip because persisted fragments differ from the one expected source. This run uses the existing reviewed production build with the new focused fixture/tests. All generated rows/accounts are cleaned.

- check: locked install, audits and ordinary local verification of corrected diff
- command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run check:harness; npm run check:harness -- --fixtures
- result: PASS
- exit_code: 0 (each)
- acceptance_criteria: [AC-12, R-6]
- observed: locked install adds 80 packages without dependency/lock changes. Both audits have zero vulnerabilities at every severity. Typecheck PASS; 111 tests / 35 files, 111 PASS, 0 fail/cancel/skip/todo. Harness has 8 contracts and all 52 deterministic fixtures PASS.
- limitations: corrected production build, actual integration and exact new code/final CI remain NOT_RUN at this recoverable checkpoint. Historical M1/M2 independent resolution is retained; no new independent-review PASS claimed.


## Exact N1/N2 code verification and final metadata gate

- recorded_at: 2026-10-09T16:50:00+09:00
- subject_commit: 2bdd7fe405b6ae7a8174f1d2ba8ac9411a1ca721
- environment: Windows, pinned Node/npm; guarded loopback Supabase CLI 2.120.0/PostgreSQL, production Next 16.3.8, actual Edg/154.0.4258.62. No upstream scrape or production target.
- check: production build and actual isolated provider
- command: npm run build; npm run test:notices:local -- provider
- result: PASS
- exit_code: 0 (each)
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-6, AC-7, AC-8, AC-9, AC-12, R-4, R-5, R-6]
- observed: optimized production build PASS. Provider eight groups PASS: exact ASCII/comma-only/multiple/NFC-NFD/78-point emoji/literal-percent/empty defaults write DTO/read/reason-only DB cycles; four newly initialized accounts receive the exact saved set with one initialization, repeated ensure is unchanged, existing four accounts keep exact source/subscribed_at sets. Duplicate/unknown/inactive/unregistered/over-limit/invalid/count denial preserves stored defaults. Guest/member direct default RPCs deny. Eleven tables have RLS and zero anon/authenticated raw grants; all notice definers retain empty search_path and private helpers have zero client EXECUTE. Twenty-four migrations remain through 202610090024. Historical M1 distinct rows/own reads/subscriptions/unsubscribe/manager/defaults/request link and cross-account isolation PASS. Existing fixture ingestion/dedup/first_seen/feeds/races/privacy/withdrawal PASS; sentinel fetches zero.

- check: production HTTP defaults round trips and denials
- command: npm run test:notices:local -- http
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-2, AC-3, AC-7, AC-8, AC-9, AC-10, R-4, R-5, R-6]
- observed: six groups PASS. Each accepted selection is configured, read/rendered from management GET, posted unchanged, inspected in DB/read DTO and re-rendered; a second reason-only POST returns 303 saved with exact selections. Comma singleton stays one source with neither fragment substituted; ASCII+comma stays two; ASCII, NFC/NFD pair, emoji, literal-percent and no selections remain exact. Emoji response/GET succeeds and form never disappears. Two new accounts initialized from the resulting comma-only/multiple HTTP settings match exactly; old accounts never backfill. Duplicate/malformed-array/unknown/inactive/unregistered/over-limit/excess/invalid-ID/encoding/forged account-role-capability/reason/JSON/origin cases safely deny and leave DB unchanged; guest unauthenticated/non-manager forbidden. A saved source absent from active catalog remains selected and its unchanged invalid save is denied instead of silently clearing it. Historical M1 URL/POST/manager/request-link identity, privacy, refresh-cookie/RSS and withdrawal regressions PASS.

- check: actual Edge native forms and M1/M2 responsive regressions
- command: npm run test:notices:local -- browser
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-10, R-4, R-5, R-6]
- observed: eight groups PASS. Native multiple select -> save -> reload -> reason-only native save -> reload retains comma singleton, ASCII+comma, emoji (78 points/143 units), ASCII, NFC/NFD pair, literal-percent and empty defaults; form stays present and existing subscriptions unchanged. Original source-ID distinction/subscriptions/unsubscribe/manager/request-link/privacy/stored-XSS/withdrawal checks PASS. Complete unbroken 120-character source headings wrap for guest/member/manager at 390px and 320px: all three roles measure scrollWidth/clientWidth 390/390 and 320/320. ASCII and NFC/NFD source pages plus management long h2 and defaults form also fit. No CSS change. Disposable profile and generated fixtures cleaned.

- check: exact remediation code CI and scoped final audit
- command: normal git commit/push/ls-remote; Harness quality workflow_dispatch on feat/15-notice-feed; git diff --check origin/main...HEAD; git diff --check 913df3b9eb9b6b9f541bcb976026363fc88b4e22...HEAD; node .recon/issue15-n1n2-audit.mjs
- result: PASS
- exit_code: 0 (local checks); null (browser CI observation)
- acceptance_criteria: [AC-12, R-6]
- observed: exact code HEAD local/tracking/actual remote equals 2bdd7fe405b6ae7a8174f1d2ba8ac9411a1ca721 with clean 0/0. CI page exposes that full commit link, assigned branch and Status Success. Eleven scoped files comprise four production notice files, five tests/fixture files and two records; no migration 001-024, SPEC, CSS, schema/RPC/RLS, dependencies/lock or unrelated Auth/Verification/Q&A changes relative to latest reviewed HEAD. No tracked .recon/screenshot/debug files, credential-shaped added content or personal absolute paths in records. Full main range includes the earlier approved implementation unchanged.
- evidence: https://github.com/lgm645/aichive/actions/runs/37900719892
- limitations: temporary GitHub DNS/offline page recovered without credential extraction; no independent-review PASS claimed and no operational scraping workflow run.

- check: fixture and owned-service cleanup
- result: PASS
- observed: final guarded DB inspection has eleven canonical source rows, zero generated notice-default/q13 provider accounts, original four default sources restored and unchanged 24-entry ledger. Owned production Next and local Supabase are stopped; Supabase DB backup volume retained. Raw credentials, logs and screenshots remain untracked/ignored.

- check: finding dispositions and separate final metadata gate
- result: PASS (implementation dispositions); NOT_RUN (future metadata HEAD CI at record authoring)
- observed: N1 RESOLVED and N2 RESOLVED only after actual provider/HTTP/Edge PASS. Previous independent M1/M2 RESOLVED retained and affected regressions PASS. Original first-review FAIL, second-review FAIL (two new MINOR), pre-edit reproductions and old-code failing tests are preserved above. Only Task/Evidence are changed in this final metadata snapshot; production/test code remains exactly the verified code SHA above.
- limitations: resulting metadata SHA does not exist when this record is authored and is not self-referenced. After pushing, confirm exact resulting full HEAD CI SUCCESS and final local/tracking/actual remote 0/0/clean; record the actual final SHA/run in the open Issue and final report. Latest review remains FAIL pending focused fresh-context independent re-review of Issue #15 N1/N2 remediation. No PR, merge, Issue close or deployment.
- next_exact_action: focused fresh-context independent re-review of Issue #15 N1/N2 remediation.

## Third independent review: N3 focused remediation

- commit: 662d188a99eb73a957476dff9a898f7cd1c743b2 (reviewed production code)
- check: preflight and pre-edit N3 reproduction
- result: PASS (preflight/fixture isolation); FAIL (old-code N3 regression, expected)
- exit_code: 1 (old regression); 0 (preflight/cleanup)
- acceptance_criteria: [R-7]
- observed: local/tracking/actual Git remote/actual GitHub branch match reviewed HEAD; immutable main matches d065f7a83572e24ea024159d10ab7da2e972d7cd, 0/0 and initially clean; Issue #15 OPEN, no PR. Latest independent review FAIL with zero BLOCKER/MAJOR, one MINOR N3, zero NOTE; mandatory fix YES, PR-ready NO. Previous M1/M2/N1/N2 independently RESOLVED.
- command: guarded pinned local Supabase start/apply-repeat; reviewed production Next serve; ignored N3 probe with 107 additional active registered synthetic sources and empty defaults
- observed: first default-select catalog has 50 options; the 51st fixture ID is absent and manage?page=2 returns the same catalog. Trusted repeated-field POST returns 303 saved and underlying default_sources stores that exact comma ID; only then is it appended to the UI. Required catalog-next-control assertion FAILS before production edits. All generated sources/accounts removed and original metadata/defaults restored. Ledger stays 24 with zero migrations newly applied.
- limitations: corrected provider/HTTP/Edge/ordinary checks and new code/final SHA CI NOT_RUN at this checkpoint. GitHub connector permits repository/run reads; browser login access was rejected by automatic approval review for missing explicit account-access authorization, with user input pending. No credential extraction or bypass attempted. N3 remains UNRESOLVED.

- recorded_at: 2026-10-09T18:25:02+09:00
- subject_commit: 662d188a99eb73a957476dff9a898f7cd1c743b2 plus explicitly uncommitted N3-only diff
- environment: Windows; Node 24.11.1, npm 11.6.2; explicit pglite memory for ordinary checks
- check: bounded selector implementation and ordinary checks
- command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test (TEST_CONCURRENCY=2); npm run check:harness; npm run check:harness -- --fixtures
- result: PASS
- exit_code: 0
- acceptance_criteria: [R-8, R-9, R-10]
- observed: 119 tests/36 files, zero failures/skips, including eight focused N3 additions; both audits zero vulnerabilities, typecheck PASS, eight task contracts/52 harness fixtures PASS. Fixed 50-row catalog uses the existing RPC; selection is separate and limited to50, with repeated hidden source_ids. Current-page search is explicitly labeled and does not reconstruct selected IDs; removable entries remain independent. No mutation parsing or ID validation change.
- limitations: build and actual corrected provider/HTTP/Edge NOT_RUN at this record authoring; N3 UNRESOLVED. User subsequently explicitly authorized GitHub browser/login and completed sign-in; Run workflow is available, resolving the CI dispatch blocker without credential extraction.

- recorded_at: 2026-10-09T18:36:31+09:00
- subject_commit: 11ccd4b38856a2c92dcdeff189f240f15c732301; actual Edge runs include an explicitly uncommitted notice browser-fixture helper correction only, production code unchanged
- check: scoped first code checkpoint and quality gate
- result: PASS
- exit_code: 0
- acceptance_criteria: [R-10]
- observed: normal commit/push confirmed local/tracking/actual remote 11ccd4b38856a2c92dcdeff189f240f15c732301, clean and0/0. Memory production build PASS includes dynamic /notices/manage/catalog; full main-range diff check PASS. GitHub Harness quality CI44 SUCCESS on this exact full SHA/assigned branch; this run will remain historical after the browser-fixture checkpoint.
- evidence: https://github.com/lgm645/aichive/actions/runs/37911597512

- check: actual Edge failure diagnosis and fixture repair
- result: FAIL (two initial Edge runs); PASS (corrected rerun below)
- exit_code: 1 (initial); 0 (corrected)
- observed: the old exact-replacement fixture helper expected choosing cse on the visible page to clear saved paused/off-page defaults. The new UI correctly preserved those off-page choices, so the fixture's selection equality wait failed. Safe diagnostic showed saved management page, with no credential/identity output. Fix only the test helper to click native global removal buttons before exact replacements and dispatch the real select change event; page-specific N3 selection tests still deliberately preserve other pages. Separate stages and safe path/message/operation-only timeout diagnostics make future failures actionable. Production code did not change in this repair.

- check: actual isolated Supabase/provider and underlying DB
- command: npm run test:notices:local -- provider
- result: PASS
- exit_code: 0
- acceptance_criteria: [R-8, R-9]
- observed: ten groups PASS. Additional107 registered active fixture rows,0/49/50/51/107 active-count matrix, stable/disjoint50/50/7 pages and empty trailing page; inactive omitted, invalid/duplicate/unknown/forged paging denied. Exact beyond-page-one IDs, two-page coexistence and both selective removals/reason-only DB saves PASS. Fifty eligible IDs accepted; direct manager RPC51 and inactive deny with unchanged DB. Final comma/78-point astral/NFC-NFD set initializes one new account exactly once; existing accounts' subscriptions/timestamps unchanged. Prior M1/N1/N2, private/raw RPC denial, revoked/restricted eligibility, withdrawal, ingestion/feed/link contracts and24-entry ledger retained. No real scraping.

- check: actual production HTTP
- command: npm run test:notices:local -- http
- result: PASS
- exit_code: 0
- acceptance_criteria: [R-8, R-9]
- observed: seven groups PASS. Old-code catalog-next assertion now PASS; page1 remains50 and the new manager catalog route exposes page2/partial3 deterministically with only six public metadata fields, private/no-store/nosniff. No duplicate IDs; inactive omitted; invalid/duplicate/forged query fields return400, guest401/member403. Repeated exact two-page form selections, reload, reason-only and both removals persist in DB;50 accepted/51 denied/inactive and unauthorized mutations denied. N1/N2 unchanged/reason-only/DTO/invalid boundaries, M1 opaque routes/mutations, proxy refresh, withdrawal, RSS and refresh-status regressions PASS; zero arbitrary metadata/candidate fetches.

- check: actual production Edge native controls, DB and responsive layouts
- command: npm run test:notices:local -- browser (corrected fixture)
- result: PASS
- exit_code: 0
- acceptance_criteria: [R-8, R-9]
- observed: eleven groups PASS, Edg/154.0.4258.62. Native page2 Korean comma-ID choice survives no-results search, return to page1 and adding page1 ID; save/reload/reason-only unchanged exact DB set. Removing page1 while on page2 and page2 while on page1 preserves the other, with all selected entries visible/removable. Fifty native choices remain intact after51st attempt with understandable alert; save exact50 and direct HTTP51 deny without DB changes. Final comma/78-code-point143-UTF16 astral/NFC-NFD choices native-save/reload/reason-only exactly; new account final four defaults once, original accounts/timestamps unchanged. Stored source names inert. Management search/previous/next operate at390px and320px with scroll/client390/390 and320/320; last partial browser page18 rows. Empty active catalog keeps all saved entries removable and page buttons correctly disabled. Earlier source-heading/ASCII/NFC-NFD/mobile/guest/member/manager and withdrawal/privacy flows PASS. Screenshots inspected locally and remain ignored.

- check: scope/security audit and final owned environment cleanup
- result: PASS
- exit_code: 0
- observed:15 scoped files:6 production notice files,6 notice tests/fixtures and3 Task/Evidence/ExecPlan records. Only CSS addition is the new selector's flex/min-width container; existing M2 title rules unchanged. No migration001-024/025, SPEC, dependencies/lock, Auth/Verification/Q&A, scraper/ingestion, RPC/RLS/grants, mutation parser or source-ID validation changes. Added-content audit finds no credential patterns/local paths in records/tracked recon/screenshots; full main-range diff check PASS. Guarded final DB has11 original sources, zero synthetic Auth accounts,4 original defaults and24 ledger entries. Owned Next/Supabase stopped; DB backup volume retained; each suite restored original metadata and removed its exact generated data/profiles.

- check: N3 executor disposition and remaining gates
- result: PASS (N3 RESOLVED after actual DB/browser); NOT_RUN (future browser-helper code and final metadata SHA CI at authoring)
- observed: N3 executor RESOLVED; independently resolved M1/M2/N1/N2 remain intact. Latest independent review still FAIL with one MINOR N3 until focused independent verification, mandatory review finding history retained; no new independent PASS or PR-ready claim. Current-page search is deliberately labeled; navigation, not unbounded/global loading, reaches further catalog pages. Code/records checkpoint and its resulting exact CI plus any final metadata exact CI/clean Git are still required before stop. No PR/merge/Issue close/deployment.

- recorded_at: 2026-10-09T18:47:06+09:00 (code gate subsequently observed SUCCESS before final metadata authoring)
- subject_commit: bc717da9d47519e225863d1428eb133dc64f901e
- environment: Windows Node24.11.1/npm11.6.2, explicit pglite memory for final ordinary verification; isolated local Supabase and disposable production Edge for integration
- check: exact final code verification and CI
- command: npm run verify (TEST_CONCURRENCY=2); normal git commit/push/ls-remote; GitHub Harness quality workflow_dispatch on feat/15-notice-feed; git diff --check origin/main...HEAD; git diff --check 662d188a99eb73a957476dff9a898f7cd1c743b2...HEAD; node .recon/issue15-n3-audit.mjs
- result: PASS
- exit_code: 0
- acceptance_criteria: [R-10]
- observed: exact code local/tracking/actual Git remote/actual GitHub branch equals bc717da9d47519e225863d1428eb133dc64f901e, clean0/0; immutable main unchanged. Final verify passes119 tests/36 files, zero failures/skips, typecheck, production build and harness8/52. Earlier locked install and both audit-zero results remain valid: package.json/lock and runtime versions unchanged. Diff from11ccd4b to this code SHA changes only browser fixture helper/diagnostics and Task/Evidence; production is byte-identical to actual provider10/HTTP7/Edge11 verified code. Exact GitHub CI45 completed SUCCESS; branch and full commit link observed through API and browser, quality job's install/harness/types/tests/build PASS.
- evidence: https://github.com/lgm645/aichive/actions/runs/37913203428

- check: final N3 remediation file inventory and frozen contracts
- result: PASS
- observed: production files are src/notices/default-catalog.ts, src/notices/default-selection.ts, src/app/notices/manage/catalog/route.ts, src/app/notices/manage/default-source-selector.tsx, src/app/notices/manage/page.tsx and src/app/notices/notices.module.css. Notice tests/fixtures are catalog.test.ts, default-selector.test.ts and integration/browser.ts, fixture.ts, http.ts, provider.ts. Records are this Evidence, Task15 and docs/exec-plans/15-notice-feed.md. The fifteen-file diff has no forbidden changes, tracked logs/screenshots/recon, secrets or personal record paths. Opaque validation, repeated source_ids/getAll(), server50/active/registered/reason/origin/capability checks and default initialization are unchanged. Full main-range diff includes earlier reviewed feature code unchanged; ordinary and actual affected regressions preserve it.

- check: separate final metadata gate and authorized stop
- result: PASS (N3 executor disposition); NOT_RUN (resulting future metadata HEAD CI at record authoring)
- observed: only Task/Evidence change in this final metadata snapshot; implementation/tests remain the exact verified code SHA above. M1/M2/N1/N2 independently RESOLVED, actual regressions PASS; N3 executor RESOLVED after actual DB/browser PASS. Original/second/third independent FAIL histories, old N3 regression and test-helper failures remain retained. Search remains explicitly current-page, with fixed bounded paging for discovery and a separate50-choice selection limit. Fixture/owned-service cleanup PASS, backup retained.
- limitations: the metadata SHA does not exist when this record is authored. After push, confirm its exact full SHA CI SUCCESS and local/tracking/actual remote equality0/0 with worktree/index/untracked clean, and report the actual final SHA/run. This record does not claim a new independent-review PASS or PR-ready approval. No PR, merge, Issue close, deploy, production access, migration025 or unrelated deep-suite run.
- next_exact_action: focused independent verification of N3 remediation, then create Issue #15 PR if no mandatory finding remains.
