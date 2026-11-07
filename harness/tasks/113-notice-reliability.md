# Task #113: Bounded notice collector recovery

## Contract

- Issue: https://github.com/lgm645/aichive/issues/113
- Product requirement/decision: User approved applying the 2026-11-07 collector reliability recommendations; preserve SPEC D-12/D-13.
- Outcome: Scheduled requests expose safe cause categories, use an explicit connection timeout and spread bounded transient retries; operators can inspect missing schedules without scraping.
- Base commit: ce8670e627f072090718b6cec84922db611c6ecc
- Dependencies: Existing eleven-source collector, shared host pacing, four-minute source leases and reviewed operational pin. Promote the existing locked undici 7.30.1 to a direct dependency without upgrading it.
- Allowed modification areas: src/lib/http.ts and new safe HTTP diagnostics helper; src/sources/run.ts and request-fetch.ts; scripts/collect-hourly.ts and collector-only transport/schedule diagnostic scripts; package.json/package-lock.json for the existing undici pin and read-only script; focused tests/scraper/**; .github/workflows/notice-hourly.yml for bounded read-only observation; docs/development/NOTICE_HOURLY.md and docs/PROJECT_STATE.md released behavior description; this task, matching evidence and ExecPlan.
- Forbidden modification areas: Existing/new migrations, DB schema/roles/RLS, source IDs/URLs/adapters, Auth/Q&A/timetable/admin, manual collection behavior, notice_all, production data/credentials, unrelated user edits.
- Non-goals: New sources, backfill, broad automatic workflow reruns, false all-success, paid/new scheduler infrastructure, credential rotation or schema changes.
- Acceptance criteria:
  - AC-1: Per-request diagnostics distinguish connect/request timeout, DNS/reset/TLS, HTTP rate/server errors, guard/deadline and unknown errors. Only registered source, numbered page/attempt, fixed phase/code, elapsed milliseconds and numeric status are emitted; synthetic foreign secrets never leak.
  - AC-2: Hourly-only dispatcher uses explicit 20-second connection timeout, TLS validation and redirect rejection; it closes on success/failure and never changes the global/manual dispatcher.
  - AC-3: Scheduled transient retries spread over bounded waits with at most three attempts per exact URL; shared pacing, Retry-After, existing batch/source deadlines and write fencing remain authoritative. Terminal guard failures do not issue repeated requests; final source outcomes remain truthful.
    Sources on one registered host remain serial; independent hosts progress without being blocked behind that host, within the same global request budget.
  - AC-4: A read-only schedule diagnostic distinguishes absent/queued/running/failed/successful/diagnostic runs and reports generation gaps using a bounded GitHub Actions read. It cannot dispatch workflows or access a database/source.
  - AC-5: Focused offline recovery, transport cleanup, safe-output and lease/budget regressions; safe harness/typecheck/full tests/build and exact-head CI pass. Review full main...head diff and immutable migrations.
- Required verification: Node 24.11.1/npm 11.6.2, npm ci; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL empty and telemetry disabled; focused scraper tests then npm run verify. No live collection in verification.
- Approval boundaries: On 2026-11-08 the user explicitly approved PR114 squash merge at af7cfb6, linked Vercel production deployment, existing eleven-source collector activation, read-only diagnostic and one bounded collection check. Continuous source expansion is deferred. No new paid infrastructure, credentials, schema, source scope or backfill is authorized.
- ExecPlan: ../../docs/exec-plans/113-notice-reliability.md
- Evidence: ../evidence/113-notice-reliability.md

## Checkpoint

- State: complete
- Branch: fix/113-notice-reliability
- Last remote checkpoint SHA: af7cfb608d8c58ff2a214f177cad22f782ff091f (confirmed PR114 head; operational receipt follows on this branch)
- Last verified commit SHA: 0a4b056317ce20d1c45619352779f2081dfd2fa8 (main CI375 PASS, production READY, read-only diagnostic PASS and live run42385127736 success11/11 with public timestamps updated)
- Last completed milestone: Approved release applied to the existing eleven sources; 47 first-attempt HTTP requests succeeded, source-health timestamps updated on the public feed, enable/policy gates and pagination scope preserved. Initial operational acceptance PASS.
- Next exact action: No implementation/release action remains for the approved scope. Observe ordinary cron operations through the existing status/diagnostics; source expansion is a separate deferred task.
- Blockers: none
- Checks still required: None for approved implementation and initial deployment acceptance. Sustained cron reliability remains unestablished; historical schedule gaps are reported, not fixed by HTTP recovery.

## Implementation discoveries

- 2026-11-07: Historical 48 hourly runs include five diagnostic-only runs. Fourteen of 43 actual collections were partial failures; 59 of 60 failed source attempts show about eleven seconds per retry interval after subtracting retry sleep. Connect timeout is a hypothesis, not an observed error code.
- 2026-11-07: The existing operational pin ca0360f differs from current main ce8670e. Code merge alone cannot update the live collector.
- 2026-11-07: Expanding requests to a delayed second source pass would require re-acquiring leases and budgeting all previous URL attempts; prefer bounded backoff inside the existing source lifetime for the first implementation, preserving the maximum of three requests.
- 2026-11-07: Longer retries in a fully serial batch could starve healthy later hosts before the ten-minute deadline. Scheduled-only grouping serializes each registered host and lets independent hosts progress, matching the private dispatcher's one-connection-per-host limit; shared DB pacing and all request budgets remain.
- 2026-11-08: User explicitly approved exact merge/deployment/one bounded collection after an initial automatic-approval rejection. The old enable state was restored before approval; authorized rollout then passed with no credential/schema/source expansion.
- 2026-11-08: New collection completed00:12:45KST with success11/11, zero newly posted notices, 47 HTTP OK records and no retries. All11 public success timestamps advanced to00:11:37–00:12:44KST. This establishes initial operation, not a long-term failure-rate reduction.

