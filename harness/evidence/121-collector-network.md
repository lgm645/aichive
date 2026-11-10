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
