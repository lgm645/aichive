# Evidence: Task #121

## Baseline

- recorded_at: 2026-11-10T09:25:00+09:00
- subject_commit: 9a4f68f1db619c6008b4056c365c523d87632bb0
- environment: Windows, Node 24.11.1, npm 11.6.2; read-only GitHub/Vercel metadata and public feed
- check: incident and release preflight
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-2, AC-4]
- observed: Clean worktree and remote main confirmed. Current pin 0a4b056 is present in both failing run logs. CONNECT_TIMEOUT occurs 18 and 21 times respectively; six common sources exhaust all three attempts. Public refresh subsequently reports all eleven healthy; user confirms explicit refresh. Linked AICHIVE Vercel team is Hobby.
- evidence: https://github.com/lgm645/aichive/actions/runs/42582550873 ; https://github.com/lgm645/aichive/actions/runs/42677159239
- limitations: Physical connection failure phase and environment-specific behavior remain unestablished; no new collection was run during baseline analysis.

## Initial offline milestone

- recorded_at: 2026-11-10T09:34:00+09:00
- subject_commit: 9a4f68f1db619c6008b4056c365c523d87632bb0 plus Task #121 uncommitted connection/probe changes
- environment: Windows, Node 24.11.1, npm 11.6.2, in-memory PGlite, DATABASE_URL unset
- check: install, typecheck, harness and focused connection/recovery/hourly tests
- command: npm ci --no-audit --no-fund; npm run typecheck; npm run check:harness; node --import tsx --test tests/scraper/network-diagnostics.test.ts tests/scraper/connection-progress.test.ts tests/scraper/collector-recovery.test.ts tests/scraper/hourly.test.ts
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3]
- observed: Install completed; typecheck and harness pass; 25 tests pass, zero fail/skip. Synthetic errors/addresses stay out of diagnostics; DNS/TCP/TLS stalls and socket cleanup verified; existing 11-second loopback cancellation and default/global dispatcher behavior retained.
- limitations: Initial sandbox install EPERM and loopback EACCES were retried outside the restricted sandbox; neither was an upstream/production failure. A type declaration mismatch was repaired before passing checks. Hosted comparison, full verification, review and release remain pending.

## Hosted comparison and actual-attempt guard

- recorded_at: 2026-11-10T09:41:00+09:00
- subject_commit: 3d75aee33f5897cbeb99f1a58c5cd792fc7cb6a5 for hosted probes; that commit plus uncommitted schedule/due-guard changes for focused tests
- environment: Standard GitHub Ubuntu/Windows/macOS with Node 24.11.1; no database credentials or HTTP source requests. Local guard tests use mock Actions responses/in-memory PGlite.
- check: compare hosted connection phases and verify bounded due decisions
- command: gh workflow run notice-hourly.yml --ref fix/121-collector-network -f diagnostics_only=true -f network_only=true; node --import tsx --test tests/scraper/collection-due.test.ts tests/scraper/hourly.test.ts
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-4]
- observed: All three environments resolve and establish verified TCP/TLS to all four hosts; each job reports hosts=4 ready=4. Collector job is skipped and has no database activity. Eight focused guard/hourly tests pass, including recent failures, skipped/readiness workflows, bounded reads and fail-closed malformed/API cases. A read-only check against real Actions metadata returns ACTUAL_COLLECTION_DUE=true, matching the old last actual batch.
- evidence: https://github.com/lgm645/aichive/actions/runs/42729388455
- limitations: Snapshot success does not identify the historical physical failure or justify a permanent runner change. Retain Ubuntu. Initial broad verification passed419 tests but build found a new helper's overly narrow ProcessEnv test signature; repaired to an explicit string record, and full final verification must be repeated after all source edits.

## Final local verification and contract-led review

- recorded_at: 2026-11-10T09:48:00+09:00
- subject_commit: 329b7349e1ec89aa5c98d5874b888c1c765adbad; subsequent31-line delta adds read-only due-check wiring and its focused test
- environment: Windows, Node24.11.1/npm11.6.2, DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, TEST_CONCURRENCY=2
- check: safe full verification, final-delta verification and full-range contract review
- command: npm run verify; node --import tsx --test tests/scraper/collection-due.test.ts tests/scraper/hourly.test.ts; npm run typecheck; npm run check:harness; npm run build; git diff origin/main...HEAD --check; full range/source review against Task121 and canonical rules
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
- observed: Full verify423 tests pass, zero fail/skip, harness/typecheck/build pass. Final readiness delta passes nine focused tests, typecheck, harness and build. The review covers the entire9a4f68f...329b734 range plus that delta: only allowed scripts/workflow/tests/docs change; source/manual/DB/schema/roles/dependencies/web config and quality CI have zero diff. Original leases, pacing, budgets, certificate validation and dispatcher cleanup remain authoritative. Reruns cannot bypass the due guard; manual live mode cannot use the diagnostic exception. No unresolved actionable review finding.
- limitations: This is a repository/contract-led self-review, not an independent external review. Exact final-head CI and operational acceptance remain pending. Diagnostics establish phase visibility and current connectivity, not the physical cause of historical failures or zero future failure risk.

## Exact-head CI and authorized release

- recorded_at: 2026-11-10T10:04:16+09:00
- subject_commit: PR head35e324bfdd2601e462327050adad7e4c203c3216 and released main67257a8bababe14bfb80e3092f47793a2909b39e; identical tree12877c4fb18bbcf9ab0003191df6b77ca6f12ca2
- environment: GitHub Ubuntu/Node24.11.1 safe in-memory quality CI; linked AICHIVE Vercel production; existing dedicated Actions collector role and exact eleven-source scope
- check: exact-head/main CI, merge/deployment/pin transition, read-only due/readiness, one bounded collection and public health
- command: required Harness quality workflow; SHA-guarded PR122 squash merge; disable collection, set reviewed pin, run diagnostics_only=true, restore enable, run diagnostics_only=false once; read public /notices/all and scoped Vercel deployment/runtime metadata
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
- observed: PR and main CI each pass harness/typecheck,424 tests with zero fail/skip and production build. Production deployment dpl_DBpjsKvgk6prcrwdbtBayyNjNPXA is READY for main67257a8 with aichive-eight.vercel.app assigned. Disabled readiness42732316281 logs COLLECTOR_DUE, DB_READY and HOURLY_READONLY_DIAGNOSTIC_READY, zero collector-http records. Enable restoredtrue; policytrue; existing expanded scope startup,library,kosaf,seeai retained. Live42732497014 completes10:01:54KST success11/11,new0;47 HTTP records allOK,24 connection records allready/OK with complete DNS/TCP/TLS timings. Public GET200 shows all eleven 정상 갱신, with last-success timestamps10:00:33–10:01:53KST replacing09:09 timestamps. Scoped new-deployment error/fatal aggregation returns no rows in the observed window.
- evidence: https://github.com/lgm645/aichive/pull/122 ; https://github.com/lgm645/aichive/actions/runs/42731088712 ; https://github.com/lgm645/aichive/actions/runs/42732244572 ; https://github.com/lgm645/aichive/actions/runs/42732316281 ; https://github.com/lgm645/aichive/actions/runs/42732497014
- limitations: One bounded collection and current connectivity establish initial operation, not zero future failures or a sustained rate change. The new normal scheduled opportunity/defer cadence has not yet been observed over time. GitHub may still delay/drop schedules. Historical DNS/TCP/TLS cause remains unknown. Rollback coordinates the prior workflow and pin; no new provider, paid plan, source, credential, schema or role was introduced. No independent external review is claimed.
