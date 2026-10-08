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

## M7/M8 failures and authorized repairs

On candidate 398a488c908a0edc8165321a6263f00d77d34b25, both full/production audits returned FAIL (exit 1): Next.js 16.3.6 had one high dependency result containing six advisories of mixed severity. The complete range whitespace check returned FAIL (exit 2) solely for 008's extra final empty line. Human explicitly approved only Next.js 16.3.8 security patch and deletion of that one empty line plus its checksum. Next.js is now exact 16.3.8; lockfile changes are only Next and matching env/SWC bundles. SQL semantics and original 001-007 are unchanged; no pushed commit was amended/rebased.

Initial real browser verification reached local preview, native upload, pending UI and reviewer detail, then returned FAIL (exit 1) because the parent frame tree contained no signed frame. A second attempt with same-origin sandbox permission still failed. A synthetic diagnostic observed parent child-frame count 0, isolated iframe count 1, signed Storage frame present, and no parent error frame. The actual frame was isolated in Chromium's separate renderer; the test now follows that renderer and asserts decoded image dimensions. Restored the complete original sandbox; no permission relaxation remains. Diagnostic source/profile and generated users/proofs were removed, and no URLs/tokens/raw proof were logged.

```yaml
recorded_at: 2026-10-08T15:16:39+09:00
subject_commit: 398a488c908a0edc8165321a6263f00d77d34b25 plus uncommitted approved Next/008 fixes and browser test repair
environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; TEST_CONCURRENCY=1; Next.js 16.3.8
check: clean installation, dependency audits and whole ordinary verification
command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run verify; npm run check:harness -- --fixtures; git diff --check origin/main
result: PASS
exit_code: 0
acceptance_criteria: [AC-7, AC-8]
observed: Clean install added 80 packages. Both audits returned 0 vulnerabilities. Harness passed 6 task contracts and 52 fixtures; typecheck passed; all 58 tests in 19 files passed, 0 failed/skipped; production build passed on 16.3.8. Whitespace check includes the complete feature range and working diff. Immutable SPEC and 001-007 have no diff. After restoring the complete original iframe sandbox, affected typecheck/build were rerun and passed.
limitations: The full ordinary run preceded the final browser instrumentation repair; model tests were unchanged. Exact final pushed-head Linux CI remains separately required. This does not establish production scheduling/deployment.
```

Actual provider regression rerun PASS (7 groups) with 16.3.8; actual CLI repeat PASS (exit 0), ledger unchanged and equal to all 13 canonical versions, 0 newly applied versions. Earlier full scratch rollback/restore/concurrency evidence remains applicable: the only SQL edit since then is the explicitly approved trailing empty line in 008.

## M7 complete actual integration

```yaml
recorded_at: 2026-10-08T06:19:23Z
subject_commit: 398a488c908a0edc8165321a6263f00d77d34b25 plus uncommitted approved Next/008 patch and corrected isolated-renderer browser test
environment: dedicated loopback Supabase 2.120.0; Docker Linux 29.8.2; actual PostgreSQL 17.11/Auth/PostgREST/private Storage/Mailpit; production Next.js 16.3.8; disposable Edge 154.0.4258.62
check: actual final candidate workflows and regression
command: npm run test:verification:local; npm run test:auth:local -- browser; npm run test:auth:local -- http; npm run test:auth:local -- provider; guarded pinnedCli migration up --local with ledger comparison
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
observed: Verification 13 groups, browser 8 groups (including new verification workflow), HTTP 4 groups and provider 7 groups passed. Full original sandbox image actually decoded in the isolated renderer. Browser verified preview/native multipart/pending/reviewer queue/proof/approve/revoke and revoked no-reapply UI; stale-cookie withdrawal and other user access remain correct. Real server-issued 60-second signed URL expired and was denied after elapsed time. CLI repeat ledger exactly equals canonical 13 versions with 0 new versions; synthetic users/proofs/contexts removed by runners.
limitations: Only synthetic local fixtures; browser proof-rendering case uses PNG. Thirty/ninety-day thresholds use aged DB fixtures; transient failure is injected before actual Storage remove. Hosted deployment/scheduling and fresh-context independent review are NOT_RUN by explicit scope and next-action instruction.
```

Own complete-range review: acceptance criteria map to the model/live evidence above; only scoped auth/UI/platform/new SQL/tests/scripts/runbook/task/evidence/plan/dependency patches changed. Existing SPEC, migrations 001-007, notice schema/scrapers/feed/cooldown and production remain unchanged. No raw proof, generated key, permanent signed URL or full raw log is tracked. This is executor inspection; independent review is still required.

## M8 implementation-complete checkpoint

```yaml
recorded_at: 2026-10-08T06:23:52Z
subject_commit: 2b4c3fde0f602db4336602cc1f08b52cb040be2c
environment: Linux GitHub Actions; .node-version runtime; explicit memory notice DB; no production secrets/scraping
check: exact implementation-head CI and remote completion
command: existing Harness quality workflow_dispatch on feat/11-member-verification; GitHub run/jobs REST; git fetch origin --prune; rev-parse HEAD/upstream; rev-list --left-right --count; ls-remote; status; diff --cached --quiet; git diff --check origin/main...HEAD
result: PASS
exit_code: 0
acceptance_criteria: [AC-8]
observed: Run completed success with head_sha exactly equal to subject. Actual checkout/setup/npm ci/harness/typecheck/test/build steps all succeeded. Local/tracking/actual remote equal subject; ahead/behind 0/0; clean worktree, empty index, no untracked; complete-range whitespace check passed; actual main remains immutable base.
evidence: https://github.com/lgm645/aichive/actions/runs/37737034976
limitations: Independent review, production deployment and operational scheduler are NOT_RUN per explicit scope. The final Task/Evidence-only commit has a different SHA; its required exact-head CI and remote confirmations are recorded in Issue #11 / branch Actions after push without a self-referential evidence commit.
```

Local fixture cleanup observed applications/proof jobs/events/Storage proof objects all 0. Owned loopback Next server stopped; dedicated Supabase stop exited 0 with backup confirmation and no volume-reset option. No generated credentials or raw proof were retained by tests. Implementation candidate is ready for the exact next action: fresh-context independent review of Member Verification Issue. No PR/merge/deploy performed.

## Independent review: required PDF repair

Human-provided fresh-context review targets dbdbd8ad16f5705676292417041e13f6e61cff2a: REVIEW FAIL; BLOCKER 0, MAJOR 1, MINOR 0, NOTE 0; mandatory fixes before PR YES; PR-ready NO. All other areas independently PASS and are frozen for this repair. MAJOR: allowed valid PDF uploads/pending/capability/signing/HTTP 200 succeed, but the production reviewer iframe with complete sandbox renders an internal Chromium error document; the same PDF renders outside that sandbox. Previous PNG-only browser coverage did not establish PDF support. Finding disposition is NOT_RESOLVED until this executor observes actual native PDF browser rendering.

Repair preflight PASS: assigned branch unchanged; local/tracking/actual remote all equal reviewed dbdbd8ad16f5705676292417041e13f6e61cff2a; ahead/behind 0/0; clean worktree, empty index and no untracked before edits. Node 24.11.1/npm 11.6.2 match pins. Clean lockfile npm ci --no-audit --no-fund PASS, 80 packages; no dependency update.

```yaml
recorded_at: 2026-10-08T19:02:05.000+09:00
subject_commit: dbdbd8ad16f5705676292417041e13f6e61cff2a plus new proof-browser test; production rendering unchanged
environment: isolated local Supabase Storage/Auth; production Next.js 16.3.8; Edge 154.0.4258.62
check: reproduce independent PDF MAJOR with the new actual browser regression
command: safe npm run build; npm run test:auth:local -- serve; npm run test:auth:local -- proof-browser
result: FAIL
exit_code: 1
acceptance_criteria: [AC-9]
observed: Valid synthetic PDF native upload/pending and reviewer signing/HTTP 200 succeeded. Reviewer visible-render assertion failed: nativePdfRendered false, internalErrorDocument true. Production sandbox remained empty. This is the intended failing regression on the reviewed behavior, not a signature/provider failure.
limitations: Baseline run stops on PDF failure; later image/security cases remain unobserved until repaired run. Docker initially stopped; starting its existing desktop installation and dedicated stack succeeded without reset or hosted keys.
```

Chosen fix reuses the existing authorized proof RPC to obtain only a trusted MIME for server-side detail rendering. Images keep the full original sandbox; PDF detail renders only a stable protected app link with noopener/noreferrer. Every click independently rechecks current provider identity/account/capability and intended application through the unchanged RPC, then redirects to a new 60-second signed Storage URL for browser-native PDF viewing. Signed URL/path is never placed in detail HTML or stored in audit. Pre-submit PDF link is a local blob URL with lifetime cleanup, not a Storage read. Redirect and denial retain private/no-store/no-referrer and add nosniff; provider returns actual application/pdf. No streaming, parser, filename-derived headers, migration, policy, retention or dependency change. Finding remains NOT_RESOLVED pending actual repaired viewer results.

Focused repair checks PASS: 4 tests (MIME/magic/current-identity/capability/type privacy and unchanged Storage model), typecheck/build/harness. Both current audits PASS, 0 vulnerabilities. Early repaired local-preview probe returned FAIL because Edge's native UI does not expose Chromium's pdf-viewer element. Synthetic diagnostic screenshot visually confirms the actual single-page local PDF text AICHIVE PDF PROOF TEST with native page toolbar and no error; the test now additionally checks text decoded into the native accessibility tree. This is preview evidence only; reviewer/security/image matrix is still pending at this checkpoint. Diagnostic image is ignored, synthetic and removed after inspection.

```yaml
recorded_at: 2026-10-08T19:17:24.000+09:00
subject_commit: 02c9aceb299bf5f15c68285c3d0b3abc834860df plus final native PDF visual fixture/assertion diff
environment: actual local Supabase Auth/Storage; production Next.js 16.3.8; Edge 154.0.4258.62; disposable profile and native PDF viewer
check: repaired PDF actual browser and PNG/JPEG/security matrix
command: npm run test:auth:local -- proof-browser
result: PASS
exit_code: 0
acceptance_criteria: [AC-2, AC-6, AC-9]
observed: All 8 groups passed: PDF local preview and native reviewer rendering, native multipart upload/pending/queue/detail; applicant/member/ordinary admin/anonymous and nonexistent/object-as-application/malformed ID denial; capability removal after detail load denied a new actual browser request; actual 60-second PDF signed expiry; deleted PDF denied signing/browser access; PNG and JPEG each local preview/upload/full-sandbox decoded reviewer render; MIME spoof/invalid magic/active MIME/oversize rejection before any pending row.
limitations: Synthetic local PDF/images only. Edge's alternate PDF engine exposes neither upstream pdf-viewer load state nor decoded content via CDP accessibility; native PDF-type document plus actual screenshot pixel markers prove its page rendered. The screenshot with readable fixture text was also visually inspected; routine screenshots are processed only in memory. The final extra no-URL/header assertions require the final run below; full/relevant regression and CI remain pending.
```

MAJOR allowed PDF reviewer rendering failure disposition: RESOLVED by actual production browser native rendering; overall candidate still requires full checks and fresh-context re-review. No sandbox flag relaxation, public bucket, direct Storage grant, persistent URL or privileged app document execution introduced.

```yaml
recorded_at: 2026-10-08T10:26:50Z
subject_commit: 02c9aceb299bf5f15c68285c3d0b3abc834860df plus final proof-fixture/pixel/assertion diff and reviewer expiry-message clarification
environment: Windows; Node 24.11.1; npm 11.6.2; explicit PGlite memory notice DB; TEST_CONCURRENCY=1; no scraping/production access
check: full required local regression after PDF repair
command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run verify (check:harness, typecheck, npm test, build); npm run check:harness -- --fixtures; git diff --check origin/main...HEAD and working diff
result: PASS
exit_code: 0
acceptance_criteria: [AC-8, AC-9]
observed: Clean locked install added 80 packages; full and production audits each report 0 vulnerabilities. All 60 tests in 19 files passed, 0 failed/skipped; typecheck and production Next.js 16.3.8 build passed. Harness passed 6 contracts and all 52 fixtures. Complete currently committed branch range and final working diff passed whitespace checks. Two new meaningful unit cases cover MIME/bytes and trusted MIME/current identity/capability without path leakage. Frozen migration/config/dependency/SPEC/notice paths have no diff against reviewed dbdbd8a.
limitations: Local evidence applies to the explicit pending code/test diff; exact new code/final metadata HEAD CI and final remote cleanliness are still required below. Git range check is repeated after final pushes.
```

```yaml
recorded_at: 2026-10-08T10:26:50Z
subject_commit: 02c9aceb299bf5f15c68285c3d0b3abc834860df plus final proof-fixture/pixel/assertion diff and reviewer expiry-message clarification; runtime auth/Storage/retention implementation unchanged from 02c9ace
environment: dedicated loopback Supabase 2.120.0; Docker Linux 29.8.2; PostgreSQL 17.11/Auth/PostgREST/private Storage; production Next.js 16.3.8; disposable Edge 154.0.4258.62
check: relevant actual Supabase regression and final repaired PDF/image browser matrix
command: npm run test:verification:local; npm run test:auth:local -- http; rebuild production safely; npm run test:auth:local -- serve; npm run test:auth:local -- proof-browser
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-9]
observed: Verification 13 groups and Auth HTTP 4 groups passed. Actual private Storage/applicant/cross-account/anonymous/ordinary admin/reviewer SDK direct read/sign/overwrite/delete/public bypass denied; trusted reviewer access, competing approval/rejection, expiry/reapply/revoke/withdrawal, actual deletion/retry/idempotence and fair fenced claims passed. Final proof-browser 8 groups passed on the freshly rebuilt production app: native PDF local preview and reviewer decoded page, PNG/JPEG preview/upload/full-sandbox decode, denied identities/manipulated IDs, capability removal after page load, elapsed >=62-second signed denial, deleted-object denial and invalid MIME/magic/active MIME/size rejection. Stable PDF route HTML contains no signed token/Storage URL/service-role credential; successful redirect and denied responses are private/no-store/nosniff, with no signed Location on denial; new tabs have null opener. Source MIME matches actual Storage application/pdf. Test runners exited 0 and removed their synthetic fixtures/profiles.
limitations: Synthetic local fixtures only; no production access. Long 30/90-day thresholds use aged DB fixtures and transient deletion failure is injected before the real provider call. PDF validation remains existing MIME/magic/size validation, not a new full PDF parser or arbitrary embedded-content classifier. The rendered-pixel assertion decodes an in-memory browser screenshot, not proof bytes; readable synthetic PDF text was visually inspected during preview diagnosis. Fresh-context re-review and hosted scheduling/deployment remain NOT_RUN.
```

Executor complete repair-range inspection: only the four auth/viewer/preview/response production files, focused tests/fixtures/runner, scoped Supabase runbook and Task/Evidence/ExecPlan changed. Existing migrations 001-013, Storage/config policies, dependency files, SPEC, PROJECT_STATE, state/retention/revoke model and notice behavior are unchanged against the independent-review target. MAJOR disposition remains RESOLVED; exact-head CI and final remote checkpoint are next.

```yaml
recorded_at: 2026-10-08T10:32:33Z
subject_commit: 7295b2526f40a7d77d3de6639c8a9938a0ff3fbb
environment: Linux GitHub Actions; .node-version runtime; explicit memory notice DB; no production secrets or scraping
check: exact repaired code-head CI and remote checkpoint
command: existing Harness quality workflow_dispatch; GitHub run/jobs REST; git fetch origin --prune; rev-parse HEAD/upstream; ls-remote branch/main; rev-list --left-right --count; status --porcelain; diff --cached --quiet; git diff --check origin/main...HEAD
result: PASS
exit_code: 0
acceptance_criteria: [AC-8, AC-9]
observed: Run 37763803522 completed success with head_sha exactly equal to subject. Checkout/runtime/npm ci/harness/typecheck/test/build steps each completed success. Local/tracking/actual remote all equal subject; ahead/behind 0/0; clean worktree, empty index and no untracked; complete-range whitespace check passed. Actual main remains immutable afa896ad81ea1d5a2fe9af5e7e892a7f25618467.
evidence: https://github.com/lgm645/aichive/actions/runs/37763803522
limitations: The following Task/Evidence-only commit changes no runtime/tests. Its own resulting SHA and CI cannot be written into itself; exact final HEAD CI/remote results are confirmed externally in Issue #11 and branch Actions after push. Fresh-context re-review remains required; CI is not that review.
```

Cleanup PASS on the repaired code: guarded local read found verification applications/proofs/events/Storage proof objects all 0. Owned port-3100 production server stopped; dedicated pinned CLI stop itself exited 0 with no no-backup/reset option. Initial wrapper reported FAIL solely because it expected the literal words 'backed up', absent in this CLI output. Separate Docker metadata inspection exited 0, found no dedicated project containers and preserved project DB/Storage/runtime volumes; CLI help confirms no-backup is the option that deletes those volumes. No cleanup failure or data-volume deletion occurred.

Final repair disposition: MAJOR allowed PDF reviewer rendering failure RESOLVED. Actual production PDF viewing and image regressions, authorization/privacy, full local checks and actual relevant Supabase checks all PASS. The exact new code-head CI succeeded; final metadata-only CI/remote confirmation is required before stopping and belongs to the external Issue checkpoint. Next exact action: fresh-context re-review of Issue #11. No PR, merge or deploy; other independent-review PASS areas stay frozen. Re-review and production hosting/scheduling remain NOT_RUN by explicit scope.
