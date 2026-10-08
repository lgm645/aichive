# Evidence: Issue #11 Member Verification

## M0 baseline preflight

```yaml
recorded_at: 2026-10-08T10:56:11+09:00
subject_commit: afa896ad81ea1d5a2fe9af5e7e892a7f25618467
environment: Windows; Node 24.11.1; npm 11.6.2; no DB writes
check: merged-baseline preflight
command: git fetch origin --prune; status/branch/ls-remote; GitHub REST PR 10 / Issue 9 / commits main / Actions; git diff --stat main feat/9-auth-account-profile; git switch main; git pull --ff-only origin main
result: PASS
exit_code: 0
acceptance_criteria: [AC-7, AC-8]
observed: PR 10 merged 2026-10-08T01:37:39Z to subject SHA; Issue 9 closed completed; local main/origin/main/GitHub main equal; old local feature tree equal; old remote branch absent; clean worktree/index/untracked. Main Harness quality successful at exact SHA.
evidence: https://github.com/lgm645/aichive/actions/runs/37713870669
limitations: No verification workflow implemented by this baseline check. Historical scrape runs failed on earlier SHA; not invoked here.
```

Initial Docker Linux daemon probe failed (missing named pipe); `docker desktop start` subsequently returned successful startup request. Actual healthy daemon/Storage integration is not inferred. Shell sandbox failed before commands with ACL helper error; escalation permitted scoped execution. GitHub CLI absent/connected GitHub repository reads 404; existing Git credential-backed REST calls succeeded, credentials suppressed.

## Implementation decisions

- Human 2026-10-08: revoked members may not reapply in MVP. Record in Task, preserve SPEC and independent restriction/lifecycle axes.
- All implementation/live/full-check results after M0 are NOT_RUN until individually observed. Model tests are never counted as actual Supabase evidence.


## M1 model

```yaml
recorded_at: 2026-10-08T11:00:13.6604783+09:00
subject_commit: 7954908befdce8331548c8b45d6041ded06d1640 plus uncommitted 008/model-test/checksum diff
check: private model and migration recovery
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-model.test.ts tests/auth/migration.test.ts
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-3, AC-7]
observed: 5 tests passed; 0 failed/skipped. Private reads denied for anon/member/reviewer, admin capability insufficient, explicit reviewer accepted, duplicate pending and identity/reopening rejected; failed migration atomic and retryable; existing account/notice preservation/checksums verified.
limitations: Synthetic auth/PGlite model only; not live Supabase or implemented applicant/reviewer workflow.
```

M0 harness PASS: 6 contracts and 52 deterministic boundary fixtures. npm ci --no-audit --no-fund PASS (79 packages); Node/npm pins matched. Docker Linux 29.8.2 observed healthy after startup.

## M2 applications

```yaml
recorded_at: 2026-10-08T11:03:07.1309010+09:00
subject_commit: 182282662763fb764fccedd7311c3cddede4aedf plus uncommitted 009/service/lifecycle-test diff
check: applicant lifecycle, expiry, authorization and DTO
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-applications.test.ts tests/auth/verification-model.test.ts; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-4, AC-6]
observed: 4 focused tests passed, 0 failed/skipped; create/duplicate/cancel/new application, guest/unconfirmed/wrong/withdrawn/verified/revoked denial, minimal DTO and idempotent operator expiry. Typecheck passed.
limitations: Model only; upload/finalize/reviewer UI/live integration not yet verified.
```

Dedicated local Supabase start including Storage exit 0; generated values suppressed. Actual workflow integration remains NOT_RUN.

## M3 private Storage

```yaml
recorded_at: 2026-10-08T11:06:49.7473882+09:00
subject_commit: 4024ae32aa81c14754df20e0e38833692e29140b plus uncommitted 010/Storage-adapter/fixture diff
check: Storage policy and migration regression
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-storage.test.ts tests/auth/verification-applications.test.ts tests/auth/migration.test.ts; npm run typecheck; git diff --check
result: PASS
exit_code: 0
acceptance_criteria: [AC-2, AC-6, AC-7]
observed: 6 tests passed, 0 failed/skipped; private bucket, own reservation insert, no direct SELECT/UPDATE/DELETE for any caller including reviewer; capability-authorized server path only. Restrictive gates survive synthetic unrelated permissive policy; rejected/cancelled proof authorization denied; typecheck/diff check passed.
limitations: Synthetic Storage metadata model; actual signed HTTP access and Storage service still require M7.
```

An initial focused run failed one old expiry fixture because its proof deadline exceeded the already-aged application by milliseconds; fixture now uses the application's actual deadline. No product invariant was relaxed.

Technical defaults: 10 MiB, JPEG/PNG/PDF, 10-minute upload reservation, 60-second signed view. Limits live in platform config and bucket/SQL constraints; altering them requires a forward migration, never SPEC edits. Direct user Storage SELECT is denied even to reviewers to prevent arbitrary SDK-chosen signed lifetimes; reviewer reads go through the capability-checked server signer. Random UUID object names contain no user PII. Public responses never persist signed URLs. Unfinished reservation proof becomes due after 10 minutes.

## M4 reviewer decisions

```yaml
recorded_at: 2026-10-08T11:09:48.8428118+09:00
subject_commit: 631cd065fa804243decb300b18ff3dc3e51dfc18 plus uncommitted 011/reviewer-service/tests diff
check: reviewer capability and atomic decisions
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-review.test.ts tests/auth/verification-applications.test.ts tests/auth/verification-storage.test.ts; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-3, AC-6]
observed: 5 tests passed, 0 failed/skipped; admin/member decision/queue denied, explicit reviewer allowed; approval commits verified cohort/decision/7-day deadline; rejection retains unverified/restricted axes and reapplication; repeat decisions rejected and audit has one terminal event; typecheck passed.
limitations: Actual independent concurrent connections remain M7; model does not establish concurrent HTTP behavior.
```

Initial M4 run failed because a deferred consistency trigger executes after SECURITY DEFINER RPC return under caller role. Corrected the new unpushed trigger to narrow SECURITY DEFINER with empty search_path and revoked direct EXECUTE; no private-table client grants added. Rejection notice is the durable result in applicant status, available atomically at rejection commit; no new notification channel or hidden notice delay.

## M5 retention/withdrawal/revoke

```yaml
recorded_at: 2026-10-08T11:16:20.7380058+09:00
subject_commit: 8e0e78e4bf08358a3ba6b3116496263a16d19c42 plus uncommitted 012/maintenance/withdrawal-tests diff
environment: Windows; Node 24.11.1; npm 11.6.2; PGlite model and separate guarded local Supabase PostgreSQL 17/Storage; Docker Linux 29.8.2
check: retention and cleanup regressions
command: node --import tsx --test --test-concurrency=1 tests/auth/verification-maintenance.test.ts tests/auth/verification-review.test.ts; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-3, AC-4, AC-5]
observed: 6 tests passed, 0 failed/skipped; pending withdrawal prevents approval and makes proof due; decided withdrawal retains exact deadline; revoke changes no restriction/lifecycle; failed job 101 not starved; lease token fences stale/repeated acknowledgement; withdrawn applicant and reviewer links removed after 90 days even while deletion job incomplete; archive identity survives.
limitations: Model timeout injected; actual Storage deletion/provider concurrency remain M7.
```

```yaml
recorded_at: 2026-10-08T11:16:20.7380058+09:00
subject_commit: 8e0e78e4bf08358a3ba6b3116496263a16d19c42 plus uncommitted 012 diff (008-011 already remotely checkpointed)
check: actual local migration apply/repeat and worker connection
command: guarded pinnedCli migration up --local twice; localStackEnvironment plus verificationMaintenanceAdapter/maintainVerification
result: PASS
exit_code: 0
acceptance_criteria: [AC-4, AC-7]
observed: First apply listed actual 008,009,010,011,012; second applied none and exited 0. Storage container healthy. Actual worker RPCs succeeded with all six counters zero on empty fixture queue.
limitations: Empty worker invocation proves connection/grants only; no actual proof deletion yet. Scratch recovery remains required.
```

Initial M5 model run exposed a PL/pgSQL variable/table alias collision in the new unpushed unlink guard; renamed source alias and reran successfully. Added only server-only@0.0.1 because standalone worker execution cannot use Next's compiler-only alias; no existing dependency upgrade. Worker is runnable with react-server condition and environment-only secrets. Scheduling every minute/draining full batches/monitoring overdue work is specified in Supabase runbook; production scheduling is deliberately undeployed.

## M6 UI/server authorization

```yaml
recorded_at: 2026-10-08T11:25:36.6392560+09:00
subject_commit: b2f2a439453cd4102fbafd3800e64cd5d747cbe1 plus uncommitted verification UI/routes/form-regression diff
environment: Windows; pinned runtime; explicit memory notice DB; TEST_CONCURRENCY=1
check: whole unit/model regression and UI compilation
command: node --import tsx --test tests/auth/verification-request.test.ts; npm run typecheck; npm run check:harness; npm run build; npm test
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-8]
observed: Request security test passed; all 58 tests across 19 discovered files passed, 0 failed/skipped. Typecheck and harness (52 fixtures) passed. Production build includes dynamic applicant/action/proof/reviewer routes under existing account proxy matcher.
limitations: Compilation/model evidence only; actual new Next/Storage behavior is being tested separately in M7.
```

Initial full run: 56/58 passed, two old Unicode test assumptions failed (Windows CRLF embedded data comparison; assuming 007 remains newest forever). Normalized only the test comparison and selected exact 007 plus preceding versions; no old migration rewrite. Full rerun passed 58/58, including all original auth/notice tests.

Server mutations verify current provider identity/current account and exact origin; bound actual streamed body before FormData parsing; reject unknown/duplicate/privilege fields; verify allowed MIME/magic header. Applicant upload uses user JWT and no upsert/cache retention; failure cancels reservation when possible. Preview uses local object URLs with cleanup. Reviewer proof frame is sandboxed with no-referrer and server rechecks capability/application before bounded signing. Existing account proxy covers every new route; no notice caching behavior changed.

## M7 partial actual integration checkpoint

```yaml
recorded_at: 2026-10-08T11:37:50.7161701+09:00
subject_commit: 9b06b79fa2547d05c29a1a735a1246bf03d8f116 plus uncommitted actual verification runner
check: actual Auth/Next/PostgREST/PostgreSQL/Storage workflow
command: npm run test:verification:local
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
observed: 13 actual groups passed: multipart user-JWT upload/finalize/status; duplicate/wrong/forged/origin denial; Storage ownership/read/update/delete/public/sign bypass denials; actual bucket size/DB MIME denial; reviewer SSR/sandbox and fixed <=60s sign; actual private-table grants; two concurrent HTTP reviews exactly one terminal event; Next reject/reapply/approve/revoke; Storage deletion/metadata/idempotent absent remove; aged expiry/pending withdrawal/stale JWT denial; decided withdrawal and 90-day applicant/actor unlink with archive preserved; concurrent claims/lease fencing/SKIP LOCKED; actual elapsed signed URL expiry.
limitations: Synthetic random local fixtures only. Transient failure injected before actual remove, not a measured network outage. Aged 30/90-day DB fixtures verify thresholds, not elapsed 30/90-day wall time. Later 013/UI refinements require candidate rerun; browser UI still pending.
```

Initial new live suite passed eight groups then its aged proof fixture failed because separate requests made its deletion deadline slightly exceed the application; now uses the actual application expiry. Full corrected suite passed all 13. Initial old provider rerun failed while new 013 existed in files but was not yet applied; after observed local 013 apply, all seven provider groups passed. No keys/raw proof/URLs were logged.

Actual `npm run test:auth:local -- migrations` PASS: PostgreSQL 17.11 pg_dump/pg_restore; CLI initial apply, failed 006 rollback/retry/repeat, backup/restore notice/account/reservation/RLS preservation, new deliberate 008 failure rollback of table/version preserving old notices/accounts, ordered 007-013 forwards, independent fair claims/expired lease/SKIP LOCKED and idempotent archive cleanup. Scratch DBs removed by guarded runner; populated stack never reset/restored. Existing provider suite PASS: seven actual Auth/mail/PKCE/login/PostgREST/RLS/recovery/withdrawal groups after 013 apply.

Own inspection found late expiry/cancel trigger should preserve already-due deletion deadline rather than moving it to worker time. Corrected using additive 013 (008-012 remain immutable), with terminal deadline/upload immutability regression. Six focused tests, typecheck and revised production build passed. Decisions now redirect to application detail so approval's revoke foundation remains accessible, and detail labels current verification separately from historical application state.
