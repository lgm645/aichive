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
