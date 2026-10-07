# Evidence #9: Auth / Account / Profile foundation

Current phase: NORMALIZATION_MAJOR_RESOLVED_VERIFICATION_PASS. New NFKC uniqueness bypass RESOLVED; previous four findings remain RESOLVED. Confirmed code checkpoint 8de0903a1045b9706cd857e0a6bbf0bd357deaee exact-head CI SUCCESS run 37636404811 below. This Task/Evidence-only follow-up still requires its own clean remote/exact final metadata-head CI confirmation; no future result claimed here. Next exact action: fresh-context final re-review of Issue #9. Fresh/human review pending; no PR/merge/deployment/release claim.

## Main security closeout and preparation basis

- recorded_at: 2026-10-06T17:36:23.156Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f
- environment: Windows; Node 24.11.1; existing lock/installation; GitHub/Git and read-only source inspection; no production DB, credentials or scraping
- check: PR #8 merge, Issue #7 automatic completion, main synchronization and dependency branch cleanup
- command: Authenticated GitHub GET /pulls/8, /pulls/8/files, /pulls/8/commits, /commits/<reviewed-head>/check-runs, /issues/7 and main/feature refs; PUT /pulls/8/merge with reviewed SHA and merge_method=squash; post-merge GET; git fetch origin; git switch main; git pull --ff-only origin main; git diff --name-only fix/7-dependency-remediation main; git push origin --delete fix/7-dependency-remediation; git branch -D fix/7-dependency-remediation; local/ref/status guards
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0]
- observed: Pre-merge PR OPEN/ready, expected 0f884af921954ea0904580d6bd95f4d5d42323d9 head, exact four files/two commits, Harness quality SUCCESS, mergeable=true/clean. Squash main is the subject SHA. PR MERGED; Issue #7 automatically CLOSED(completed), no manual close. Local main/origin/main/actual remote main equal subject, ahead/behind 0/0, clean tree, empty index/no untracked. Reviewed feature tree exactly matches main before authorized local/remote branch deletion.
- evidence: [merged PR #8](https://github.com/lgm645/aichive/pull/8), [completed Issue #7](https://github.com/lgm645/aichive/issues/7)
- limitations: Merge is not deployment or Auth implementation. Prior Issue #7 Task/Evidence entries are preserved; no post-merge metadata follow-up or housekeeping Issue.

### Actual main patch versions and production audit

- recorded_at: 2026-10-06T17:36:23.156Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f
- environment: Windows; Node 24.11.1; npm 11.6.2; read-only manifests/installed package metadata and npm registry audit
- check: Main security closeout
- command: Inline Node assertions against package-lock.json and node_modules/<package>/package.json; npm audit --omit=dev --json
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0]
- observed: Locked/installed next 16.3.6, sharp 0.35.5, undici 7.29.1, source-map-js 1.2.2 agree. Production audit vulnerabilities={} and total/info/low/moderate/high/critical all 0.
- evidence: Concise observed versions/counts above; no raw audit log stored.
- limitations: This phase ran production audit only, not a fresh full audit. PR #8's earlier full/prod and application/CI verification remain associated with their recorded head; no exploit test, deployment or complete advisory-feed proof claimed.

## Actual repository preflight

- recorded_at: 2026-10-06T17:36:23.156Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f
- environment: Read-only tracked source/schema/docs/environment-name inspection; no environment values printed or live provider/DB connection
- check: Auth / DB / Supabase / RLS / validation / test starting facts
- command: rg --files src db scripts tests docs/decisions; read canonical SPEC/rules and actual src/app, src/lib/db.ts, queries.ts, db/schema.sql, src/scraper/db-init.ts, package.json, lock, test files, tsconfig.json, next.config.mjs, .node-version, .env.example, .github/workflows/ci.yml and harness checker; rg scoped auth/session/RLS/migration/validation names; presence-only environment/path inspection
- result: PASS
- exit_code: 0 (final focused inspection); initial inventory included absent docs/exec-plans and produced a harmless missing-directory diagnostic, then focused reads established its absence
- acceptance_criteria: [AC-0]
- observed: Next App Router public notice application. DB is PGlite/postgres.js with internal driver and notice exports. Schema only notices/app_meta; bootstrap db:init, no versioned migrations. No src/auth/platform/proxy/middleware, Auth/Supabase SDK, application auth/session, RLS or validation library. Upstream KNU WBBS session redirect is not app authentication. Tests use node:test/assert through tsx; npm test explicitly lists two files and contains seven tests. Runtime Node 24.11.1 matches pin. Only .env.example was present; parsed active names are DB_DRIVER/PGLITE_DATA/PG_POOL_MAX/FEED_REVALIDATE/REFRESH_COOLDOWN_MIN, with no Supabase variable names in local file/process. Supabase appears only in DB examples/comments.
- evidence: Actual source map and consequences in [ExecPlan](../../docs/exec-plans/9-auth-account-profile.md); authoritative scope in [Task](../tasks/9-auth-account-profile.md)
- limitations: Absence inspection is repository/runtime-name scope, not a claim about every external secret store or live infrastructure. No deployed Auth/Supabase project, DB grants/roles/RLS, SMTP or provider config verified. Existing PROJECT_STATE is an older snapshot and remains immutable.

## Issue and local preparation branch

- recorded_at: 2026-10-06T17:36:23.156Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f
- environment: GitHub Issue creation and local Git branch only
- check: Correct Issue number/base and no feature implementation checkpoint
- command: GitHub open Issue duplicate lookup then POST /issues; git switch -c feat/9-auth-account-profile main; git rev-parse HEAD; git ls-remote origin refs/heads/main and refs/heads/feat/9-auth-account-profile; branch/index/status guards
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0]
- observed: Issue #9 OPEN, title feat: implement auth account and profile foundation; created local branch feat/9-auth-account-profile from subject main after confirming main/local/tracking/actual remote equality and clean state. No pre-existing Auth foundation Issue/feature branch; remote feature branch absent. No commit/stage/push or source/schema/test/dependency change.
- evidence: https://github.com/lgm645/aichive/issues/9
- limitations: Current Task/Evidence/ExecPlan are local uncommitted drafts, not remote handoff. A separate authorization is needed before their checkpoint commit/push and before implementation.

## Feature acceptance checks

| Check | Result | Exit | Reason |
| --- | --- | --- | --- |
| Provider signup/confirmation/login/logout/reset/session | NOT_RUN | null | No feature code/provider configured; current request stops before implementation |
| Profile/nickname validation/concurrency/reservation | NOT_RUN | null | No code/schema; user-facing nickname details await approval |
| Withdrawal/provider revocation/private cleanup | NOT_RUN | null | No code/config; no real identities or credentials used |
| Schema/migration retry/recovery | NOT_RUN | null | No migration created/applied |
| Server authorization / actual non-owner DB RLS | NOT_RUN | null | No feature RLS/roles implemented or isolated provider/database provisioned |
| New feature tests/full typecheck/test/build | NOT_RUN | null | Preparation only; earlier PR #8 results are not Auth acceptance |
| Feature final-head CI / independent review / remote checkpoint | NOT_RUN | null | No feature commit/PR/remote branch |
| Deployment / production access / scraping | NOT_RUN | null | Outside current authorization |

## Preparation record verification

NOT_RUN before the initial record write. Append actual V0/fixture/scope outcomes after executing them; do not infer PASS from these file paths or from the earlier dependency review.

Use the [workflow](../../docs/development/WORKFLOW.md). Historical records remain unchanged. Next exact action: implement Milestone 1 of the approved Auth / Account / Profile vertical slice

## Observed preparation verification

- recorded_at: 2026-10-06T17:43:19.960Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f plus exactly the uncommitted Task #9, Evidence #9 and ExecPlan #9 preparation records
- environment: Windows; Node 24.11.1; npm 11.6.2; read-only harness and scoped Git/file inspection, no app/provider/DB execution
- check: New preparation contract, local links, 52 fixtures and no-implementation scope
- command: npm run check:harness; npm run check:harness -- --fixtures; git diff --check; inline Node branch/HEAD/main/index/tracked/untracked/whitespace/absent-feature-path guards
- result: PASS
- exit_code: 0 for all three executed final command groups
- acceptance_criteria: [AC-0]
- observed: Harness recognizes 5 task contracts and local links. Explicit fixtures print exactly 52 PASS fixture: lines with no failed fixture; harness exit 0. Branch is feat/9-auth-account-profile at the subject SHA; local main/origin/main unchanged. Tracked changes 0, index empty, feature commits 0, and only the three allowed preparation records are untracked. New record EOF/trailing-whitespace checks and git diff --check PASS. src/auth/platform/proxy.ts/db/migrations/supabase remain absent.
- evidence: Concise actual output: PASS harness: ... 5 task contract(s) ... 52 deterministic dependency fixtures; exact new-file list in Task scope.
- limitations: These V0 checks validate preparation structure/scope only, not Auth behavior, provider/RLS/migrations or feature acceptance AC-1 through AC-8. No new feature runtime checks or remote checkpoint.

### Fixture-count diagnostic

The first orchestration counter counted every PASS line, including the separate harness summary, and rejected 53. All npm/harness/fixture commands themselves returned 0. Counting the actual PASS fixture: prefix on the same observed output confirms 52; no checker or fixture was changed to obtain that count. The final record verification will re-run both modes after this append.

Implementation remains NOT_STARTED. No src/UI/Auth/SQL/RLS/test/dependency change, stage/commit/push, feature PR, infrastructure provisioning or deployment was performed.

## Human approval and continuation

- recorded_at: 2026-10-06T18:07:48.930Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f plus approved three-document updates
- environment: GitHub/Git precondition and human instruction; no app/provider/DB execution
- check: Initial-state match and approved implementation decisions
- command: Git branch/HEAD/main/actual-remote/index/untracked guards; GitHub Issue #9 GET; read human attachment; update only three records
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0]
- observed: Initial state matches Issue #9 OPEN, expected branch/base, empty index/no remote feature branch and exactly three preparation files. Supabase Auth/SSR, Supabase migrations, stable identity/independent states, exact nickname/no cooldown, initial RLS/withdrawal foundation and continuous implementation/checkpoint commits are approved. No PR/deployment.
- limitations: Approval is not behavior verification. Docker/Supabase CLI not found on PATH; actual integration unestablished. Recheck approved documents before commit.

## Approved preparation checkpoint verification

- recorded_at: 2026-10-06T18:09:06.827Z
- subject_commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f plus the three approved preparation records
- environment: Windows; Node 24.11.1; npm 11.6.2; V0 only
- check: First recovery-checkpoint gate
- command: npm run check:harness; npm run check:harness -- --fixtures; git diff --check; exact three-file/index/whitespace guard
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0]
- observed: Both modes PASS with five contracts and exactly 52 PASS fixture lines; empty index, exact three untracked records, no tracked application changes. Approval decisions are recorded without modifying canonical SPEC. Final staged guard repeats V0 before commit.
- limitations: This documentation checkpoint is not feature runtime/integration verification. Its own resulting SHA is unknown within this record; the following actual branch head is authoritative.

## M1 foundation verification and recovery checkpoint candidate

- recorded_at: 2026-10-06T18:28:26.512Z
- subject_commit: 21d80615a67426eae258cbeba9b79519b5a2363b plus the scoped M1 uncommitted candidate
- environment: Windows; Node 24.11.1/npm 11.6.2; ordinary checks use memory PGlite/empty DATABASE_URL/telemetry off; SQL tests synthetic auth/non-owner roles; no production or scraping
- check: SDK/SSR/proxy, additive stable identity schema and initial authorization foundation
- command: npm install --save-exact @supabase/supabase-js@2.117.2 @supabase/ssr@0.12.7 --no-audit --no-fund; semantic old/new lock guard; npm run typecheck; npm test; npm run build; npm run check:harness; npm audit --json
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0, AC-6, AC-7]
- observed: Exactly two direct SDKs plus ten new lock entries; every old non-root lock entry unchanged. Typecheck/build PASS; five baseline routes and scoped Auth proxy compile without Auth credentials/network. Three test files discovered, 13 tests PASS including seven existing regressions, Unicode/normalization/collision rollback and memory non-owner private/withdrawn denial. Full audit all counts 0. M1 table RLS/grants/private privileged axes and stable nullable auth linkage exist; no notice changes/runtime Auth DDL.
- evidence: Aggregate SHA-256 of sorted package/src/supabase file fingerprints: 3aca315a7c68b8defac3cb78481a619b8be0c55a7442c1be3e14bc8351f38f6c; staged blob equality maps the candidate to its later commit. No raw logs stored.
- limitations: PGlite serializes its memory transactions; Promise.all collision demonstrates atomic model uniqueness, not independent real PostgreSQL connection contention. Actual local CLI apply/retry/Auth/email/PostgREST/JWT/RLS/browser checks BLOCKED by missing Docker/podman/WSL stack; no deployed result or complete Auth UI claimed.

### M1 diagnostic note

The first Unicode probe requested unsupported lc_ctype and returned a probe error. Removing that unsupported inspection produced observed normalization/classification output. PostgreSQL POSIX alnum excludes some allowed Unicode numeric characters, so the final migration uses the fixed Unicode 16 L/N class. No application test was weakened. The initial preparation string-replacement assertion also stopped before any write; approved document edits were corrected and verified before the preparation commit.

## M2 identity-flow checkpoint candidate

- recorded_at: 2026-10-06T18:38:59.009Z
- subject_commit: e00358393a2f32311ea473ba156e322a66cbbe8e plus scoped M2 candidate
- environment: Safe memory PGlite; mocked provider (no mail/real Auth); Node 24.11.1
- check: Identity routes/forms, verified sessions, constrained callbacks and owner-bound one-use recovery
- command: npm run typecheck; npm test; npm run build; npm run check:harness -- --fixtures; git diff --check
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-4, AC-7]
- observed: Build compiles signup/login/forgot-password/confirm/actions/reset-password with no credentials; 22 discovered tests PASS (five files). Malformed/expired/replayed mock callbacks, unconfirmed/withdrawn login, normalized errors/no enumeration, member-state separation and memory non-owner recovery ownership/expiry/replay/withdrawal denial covered. 52 actual fixtures PASS. Earlier M1 remote confirmed e00358393a2f32311ea473ba156e322a66cbbe8e, local/tracking/actual equal, 0/0 CLEAN.
- evidence: Selected flow/route/recovery SQL fingerprint 565759a16a9a9bc3f3a5fb5037270f9540ef902114a72ec3ac1edfbbe781d0e7; staged blob equality maps candidate to checkpoint.
- limitations: Actual Supabase PKCE/mail/session/global signout/HTTP/browser and real non-owner PostgREST checks BLOCKED by absent local stack. Recovery grants are additional app guards; provider owns authentication and password state. Full live acceptance remains pending.

## M3 profile/nickname checkpoint candidate

- recorded_at: 2026-10-06T18:42:48.898Z
- subject_commit: 5244815e417517f47592dd3acf9fd04d331eb896 plus M3 scoped candidate (staged equality checked)
- environment: Safe memory SQL roles/mocked data services; no live provider
- check: Required owner nickname UI, atomic uniqueness/no cooldown, safe identity projection
- command: npm run typecheck; npm test; npm run build; final scoped V0 checkpoint
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-4, AC-7]
- observed: 25 tests across six files PASS; build includes account/profile. Services derive stable owner ID from verified mapping, reject nickname objects/blank/mass assignment, strip provider extra private fields and reject another profile's response. Public DTO includes nickname/trusted cohort/withdrawn only. Memory DB NFKC/case collision, including Greek and supplementary Unicode, preserves old claim on failure; no cooldown. M2 remote 5244815e417517f47592dd3acf9fd04d331eb896 confirmed local/tracking/actual equal, clean 0/0.
- limitations: Browser/Supabase concurrent multi-connection/real RLS integration BLOCKED; no public directory, member verification or Q&A. Profile nickname cannot be saved blank; future protected content must use approved feature gates.

## M4 lifecycle/cleanup checkpoint candidate

- recorded_at: 2026-10-06T18:46:22.234Z
- subject_commit: 0622263ddbd4aefde8cf4315a79b3a1e0969e4ec plus scoped M4 candidate (staged equality checked)
- environment: Safe memory SQL/synthetic non-owner roles and mocked provider cleanup
- check: Current-state-first self withdrawal, revocation failure, retry and attribution-dependent release
- command: npm run typecheck; npm test; npm run build; scoped V0 checkpoint
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-4, AC-5, AC-6, AC-7]
- observed: 29 tests/seven files PASS; withdrawal page builds. Database denial/job precedes global signout, cookie removal follows; failures retain denial/stable ID and retry state. SQL revokes outstanding app recovery grants at withdrawal. Old subject cannot read profile or rename; provider deletion SET NULL retains account; cleanup refuses a present provider or unknown archive truth. Fixture owner supplies none/retained truth: completed none permits release; retained remains reserved; repeated completion is safe. No user-facing privileged cleanup endpoint or automatic worker. M3 remote 0622263ddbd4aefde8cf4315a79b3a1e0969e4ec confirmed local/tracking/actual equal, clean 0/0.
- limitations: Actual Supabase session revocation/admin deletion/RLS/browser integration BLOCKED. Synthetic owner supplies future attribution only in tests; no new verification/Q&A/retention or full private-data cleanup system. Optional narrow server secret is not provisioned or used.

## M5 authorization/security/migration checkpoint candidate

- recorded_at: 2026-10-06T19:01:14.233Z
- subject_commit: 7d92340750084c8942da14bf2ef9950766d48876 plus scoped M5 candidate (staged blob equality checked)
- environment: Memory PostgreSQL synthetic non-owner roles; mocked Auth; no production/scraping
- check: Expanded denial matrix, safe request/cookie boundaries and forward migration/recovery
- command: npm run typecheck; npm test; npm run build; node --import tsx tests/auth/integration/run.ts; scoped V0 checkpoint
- result: PASS
- exit_code: 0 for ordinary checks; integration separately BLOCKED below
- acceptance_criteria: [AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
- observed: 39 tests/11 files PASS; all eight private tables reject runtime roles and remain RLS-denied with accidental SELECT grants. Public profile direct writes stay RLS-denied with accidental write grants. Verified membership never confers another owner's access. Forged IDs/privileges/cookies, cross-site/oversized/duplicate requests and stale lifecycle deny; repeated SDK cookie writes preserve chunks and cache headers. Additive forward guards recheck email state/Unicode edge trim. Unicode 16 full default case-folding handles sigma/sharp-s/case collisions independent of locale, preserving UNIQUE/atomic failure. Migration checksums, injected transaction failure/retry, raw repeat refusal, memory backup/restore and populated-key collision refusal preserve stable users/notices. M4 remote 7d92340750084c8942da14bf2ef9950766d48876 equal local/tracking/actual, clean 0/0.
- limitations: Synthetic memory roles are not Supabase; serial memory collision is not independent real PostgreSQL contention. Runtime rate limits remain provider-owned; local email interval is 1s solely for synthetic local tests, hosted config untouched.

### Actual isolated integration gate

- recorded_at: 2026-10-06T19:01:14.234Z
- subject_commit: 7d92340750084c8942da14bf2ef9950766d48876 plus opt-in local runner candidate
- environment: No Docker/podman/WSL distribution/local Supabase CLI or privately provisioned test configuration
- check: Actual provider/mail/PKCE/PostgREST/non-owner PostgreSQL checks
- command: npm run test:auth:integration; direct Node runner and spawnSync exit inspection
- result: BLOCKED
- exit_code: 2 (Node runner); native/npm shell tool reports nonzero as 1
- acceptance_criteria: [AC-1, AC-2, AC-4, AC-5, AC-6, AC-7]
- observed: BLOCKED message before connection; actual child status 2 verified. Target guard rejects remote/notice_all/unconfirmed opt-in in unit tests. Runnable suite added, typechecked; no live PASS inferred.
- limitations: Real CLI apply/retry/restore, live concurrent DB/Auth/mail/session/RLS and provider-backed browser acceptance remain unestablished. A future isolated stack can run the suite; remote keys are not currently necessary/requested.

## M6 final implementation-review candidate

- recorded_at: 2026-10-06T19:10:03.465Z
- subject_commit: 56227fbd7f5d06f54e9a517516eaacd698095e10 (full code suite/audits/code CI), plus scoped final static account-entry and placeholder/record candidate
- environment: Windows Node 24.11.1/npm 11.6.2; DB_DRIVER=pglite/PGLITE_DATA=memory://, DATABASE_URL empty, telemetry off. Loopback production HTTP process without Auth credentials; no production/scraping/refresh POST
- check: Clean install/full verification/security gate, credential-free runtime and complete Issue-range scope
- command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run verify; final entry npm run typecheck/build; loopback Next start/fetch assertions; complete base-to-candidate Git/lock/AST/credential guards; final V0/52 fixtures/staged guard
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
- observed: Clean install 71 packages; full and production audit all severity counts 0. Verify passes Harness/types/all 39 discovered tests (11 files, seven existing regressions, no skips)/production build. Final static entry type/build and nine loopback HTTP checks PASS: six Auth pages 200/unconfigured fail-closed/private-no-store; public root 200 with static account link; unavailable callback 303/loopback-only ignores external next/no-referrer; unavailable mutation 303 denies use. No user session read is introduced into public notice query/cache. Full range currently contains 59 scoped paths, with canonical SPEC/PROJECT_STATE/prior histories/notice schema/query/feed/scrapers/workflows unchanged. Every old non-root lock entry preserved; six targeted installed versions agree. No feature->route/platform->feature dependency or detected credential literal. M5 checkpoint 56227fbd7f5d06f54e9a517516eaacd698095e10 confirmed local/tracking/actual equal, clean 0/0 before this record.
- evidence: [code CI Harness quality success](https://github.com/lgm645/aichive/actions/runs/37516024479) at 56227fbd7f5d06f54e9a517516eaacd698095e10; entry/layout candidate SHA-256 ca82daef3322afa08831fe64965588eaf977e6071f249f00a5c803f7a23991c6. A final-head quality dispatch/remote equality is checked after this checkpoint; its own future SHA/result cannot be embedded here.
- limitations: Static entry is the only root-layout composition change; ordinary runtime has no provider and does not validate actual signup/mail/RLS/withdrawal. Static credential guard is not complete secret/exploit assurance. No PR/deployment or live credentials.

### Runtime diagnostic preserved

The first credential-free callback smoke assertion expected the literal 127.0.0.1 hostname, but Next normalized its unavailable-config fallback to localhost at the same port. That assertion failed; the final repeat checks only the two explicit loopback aliases plus exact scheme/port/login path and exclusion of the untrusted next. Configured Auth callbacks always use validated APP_ORIGIN. No Auth policy was loosened.

### Acceptance disposition at review candidate

| Criteria | Current observed disposition |
| --- | --- |
| AC-0 preparation/checkpoints | PASS; authorized records and scoped remote milestones |
| AC-1 signup/email ownership | Code/mock PASS; real local Auth/mail BLOCKED |
| AC-2 sessions/recovery | Model/negative/runtime fallback PASS; real provider/browser BLOCKED |
| AC-3 required nickname/privacy/atomic uniqueness | Model/memory PASS; independent real DB concurrency BLOCKED |
| AC-4 owner/privilege/RLS | Synthetic non-owner grants/RLS PASS; actual Supabase roles/JWT BLOCKED |
| AC-5 withdrawal/retry/reservation/stable identity | Model/memory PASS; real provider revocation/cleanup BLOCKED |
| AC-6 migration/restore/notice invariants | Memory failure/retry/checksum/restore PASS; real CLI/PostgreSQL recovery BLOCKED |
| AC-7 complete discovery | 39 executed tests PASS; actual provider integration BLOCKED (runner exit 2 before connection) |
| AC-8 verification/review | Ordinary checks/code CI PASS; final-head CI follows checkpoint; independent/human review pending; not merge-ready |

Implementation-complete candidate is a stop for independent review, not feature acceptance, merge or release. No PR created. All historical observations above remain associated with their original subject.

## Confirmed implementation remote and final-head CI

- recorded_at: 2026-10-06T19:14:57.933Z
- subject_commit: 9063ed6fa5157883967cc7a38eb9a0186088be3a
- environment: GitHub Harness quality on Linux/Node 24.11.1/memory PGlite; Git remote confirmation; no real provider/production
- check: Final implementation head quality/remote recovery checkpoint
- command: GitHub workflow_dispatch ci.yml at feat/9-auth-account-profile; GET actions/runs with exact head SHA; local/tracking/ls-remote/status guards
- result: PASS
- exit_code: 0; GitHub conclusion success
- acceptance_criteria: [AC-7, AC-8]
- observed: Workflow run 37517165750 completed SUCCESS at exact subject. Its job runs npm ci, Harness, typecheck, all discovered tests and build in memory. Implementation commit local/tracking/actual remote match subject, ahead/behind 0/0, clean tree. Only Task/Evidence current checkpoint fields plus this dated record are changed afterwards; no source/SQL/dependency/env/SPEC/history rewrite. Final follow-up ref/SHA confirmation is reported externally; its own future SHA cannot be written into itself.
- evidence: [final implementation CI](https://github.com/lgm645/aichive/actions/runs/37517165750)
- limitations: CI is memory-only and does not resolve actual Supabase integration BLOCKED. Independent/human review remains pending; no PR, merge or deployment.

## Independent review fixes and fresh preflight

- recorded_at: 2026-10-07T10:52:02.934Z
- subject_commit: 697562202b8a8d6f346cf6cb90ac150b8b9873c5 plus the explicit uncommitted review-fix diff: fair cleanup migration 006, coordinator claim contract, cleanup regressions, notice restore, live validation runners/scripts/runbook and Task/Evidence metadata
- environment: Windows; Node 24.11.1/npm 11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, NEXT_TELEMETRY_DISABLED=1; no production or scraping
- check: Review-target guard, scoped fixes and ordinary complete verification
- command: git fetch origin; branch/local/upstream/ls-remote/status guards; npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; git diff --check; git diff --check origin/main...HEAD; focused Node diff/immutability/scope assertions
- result: PASS
- exit_code: 0 (all listed ordinary commands)
- acceptance_criteria: [AC-2, AC-3, AC-6, AC-7]
- observed: Preflight feat/9-auth-account-profile local/tracking/actual remote all review target; ahead/behind 0/0 and clean/empty index. Actual main remains 02d7d38ad02bfb75ada6743d7c2152b4cbea609f. npm ci installed 71 packages. Both audits total/info/low/moderate/high/critical 0. 42/42 tests across 12 files PASS, existing seven notice tests retained; typecheck/build PASS; each of 52 fixture lines actually PASS. Forward 006 has a checksum; prior five pushed SQL versions, SPEC, PROJECT_STATE, notice schema/code and package-lock are unchanged by fixes. Package change adds only explicit integration commands, no dependency changes. Historical Evidence below/above this appended record remains preserved.
- evidence: [cleanup regression](../../tests/auth/cleanup-queue.test.ts), [notice restore regression](../../tests/auth/migration.test.ts), [forward migration](../../supabase/migrations/202610070006_fair_cleanup_claims.sql)
- limitations: Ordinary memory-model checks are not actual Supabase/provider/browser/CLI evidence. CI for this new checkpoint is PENDING until exact-head success is observed. A local build does not establish live acceptance.

### MAJOR-1 and MINOR-1 regression observations

- recorded_at: 2026-10-07T10:52:02.934Z
- subject_commit: Same base plus uncommitted review-fix diff
- environment: Isolated in-memory PGlite synthetic auth/roles; mock provider port; no live Supabase
- check: Cleanup starvation/retry/concurrency model and full notice backup/restore preservation
- command: node --import tsx --test tests/auth/cleanup-queue.test.ts tests/auth/migration.test.ts tests/auth/withdrawal.test.ts; npm test
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-6, AC-7]
- observed: Focused 10/10 PASS. With 101 pending jobs, first 100 unknown attribution and one provider failure, retry 1 attempted 100 and allowed the other 99 provider deletions; retry 2 selected/completed job 101. Stable 101 accounts and 100 unknown reservations remained. Active leases were not reclaimed; simulated lease expiry retried all waiting jobs; fixture-only confirmed none allowed completion, repeat completion preserved completed_at. With 205 pending jobs, overlapping uncompleted claims returned disjoint 100/100/5 and rotated least-recently attempted work after expiry. Injected 006 failure rolled back and forward retry preserved pending reservation. A notice containing all 16 baseline fields predates Auth migration/backup; whole-row equality holds after apply and loaded backup, including id/source/external id/first_seen_at, publication fields, URL and attachment/fixed metadata. No notice schema/runtime behavior changed.
- evidence: MAJOR-1 RESOLVED; MINOR-1 RESOLVED in the review-fix diff
- limitations: Model checks cannot prove real PostgreSQL multi-connection locking or provider deletion. Claims use at-least-once delivery with a five-minute worker lease; crashed/long-running workers can overlap a later retry, and existing provider/completion operations remain idempotent. No new attribution or nickname release policy.

### MAJOR-2 actual environment recheck and executable validation preparation

- recorded_at: 2026-10-07T10:52:02.934Z
- subject_commit: Same base plus uncommitted review-fix diff
- environment: Read-only tool/process/service/WSL and repository/process variable-name inspection; no values printed or provider/DB connection
- check: Actual isolated Supabase availability and missing-target runner guard
- command: Get-Command docker,podman,wsl,supabase; known Docker executable presence; filtered container process/service counts; wsl --list --quiet; .env file/variable-name and Supabase state presence checks; direct node --import tsx tests/auth/integration/{run,http,migrations}.ts
- result: BLOCKED
- exit_code: 2 (each direct Node runner; availability inspection exit 0)
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
- observed: Docker/Podman/Supabase CLI absent on PATH; known Docker Desktop executable absent; matching container processes/services 0. WSL command exists, list exit 0/distro count 0. Only .env.example found, no process Supabase/Auth integration/origin variables, no Supabase local state/configured keys. All three actual runners independently emitted BLOCKED and exited 2 before connection. The provider runner now includes explicit logout, recovery callback replay and aged synthetic DB-grant expiry plus fresh-mail retry. New HTTP runner covers actual Next cookies/SSR/proxy refresh/private caching/forged owner/stale withdrawal; new real migration runner covers CLI tracking/failure/retry/repeat, generated-scratch pg_dump/restore/forward recovery with meaningful notice data and multi-connection queue claims. Typecheck covers all runners; live bodies are unexecuted. Runbook lists prerequisites/variables/local redirects/Mailpit and manual browser/provider expiry checks.
- evidence: [live runbook](../../supabase/README.md), [provider runner](../../tests/auth/integration/run.ts), [HTTP runner](../../tests/auth/integration/http.ts), [migration runner](../../tests/auth/integration/migrations.ts)
- limitations: MAJOR-2 BLOCKED. Still unobserved: real signup/mail confirmation/login/logout/recovery/expiry/replay; browser cookie propagation; actual HTTP/SSR/proxy refresh; PostgREST/non-owner PostgreSQL grants/RLS/privilege and forged-identity denial; real nickname concurrency; withdrawn/stale JWT denial; full local Supabase migration apply/repeat/failure-retry/restore. The scratch runner's auth schema is synthetic on real PostgreSQL, not provider evidence. Provider email expiry needs an actual elapsed-expiry browser case; DB-grant aging cannot substitute. Need human-provisioned container runtime, CLI, PostgreSQL client tools and generated local test keys/DB URL with the exact loopback callbacks/Mailpit. No credentials requested in chat; no system installation/remote development/production fallback performed.

### Finding disposition before remote checkpoint

| Finding | Disposition | Remaining condition |
| --- | --- | --- |
| MAJOR-1 cleanup starvation | RESOLVED | Forward fix/model regression PASS; actual contention follows MAJOR-2 |
| MAJOR-2 actual integration | BLOCKED | Safe local runtime/CLI/keys and observed live suites/browser cases |
| MINOR-1 notice restore | RESOLVED | Meaningful pre-migration notice whole-row restore assertion PASS |
| NOTE-1 final HEAD CI | PENDING | Must dispatch and observe exact new code/metadata head SUCCESS; older 9063 CI is insufficient |

## Confirmed review-fix checkpoint and exact-head CI

- recorded_at: 2026-10-07T10:57:01.147Z
- subject_commit: 50fe5696e9679dcde389bb8eed420bbd94a79982
- environment: GitHub Harness quality Linux/Node pin, safe memory PGlite/no production secrets or scraping; Windows Git remote confirmation
- check: Exact review-fix code/metadata HEAD CI and remote recoverability
- command: git push origin feat/9-auth-account-profile; local/upstream/ls-remote/status guards; POST actions/workflows/ci.yml/dispatches for assigned branch; GET actions/runs/37610390549 and jobs with full head_sha comparison
- result: PASS
- exit_code: 0 (Git guards/push); HTTP 204 dispatch and successful read responses
- acceptance_criteria: [AC-2, AC-3, AC-6, AC-7]
- observed: Scoped checkpoint contains exactly the 12 reviewed fix/validation/Task/Evidence files. Local/tracking/actual remote all subject SHA; ahead/behind 0/0 CLEAN. Workflow_dispatch run 37610390549 head_sha exactly subject SHA, status completed/conclusion success; npm ci, harness, typecheck, npm test and build steps all success. No older 9063 result substituted. Only Task/Evidence current metadata and this appended record change in the follow-up; all code/SQL/scripts/runbook remain identical. This follow-up's own resulting HEAD still requires separate dispatch/head comparison/SUCCESS after push; the final actual GitHub check-run is authoritative and reported by the executor without creating another follow-up.
- evidence: [exact review-fix checkpoint CI](https://github.com/lgm645/aichive/actions/runs/37610390549)
- limitations: This observed PASS covers the subject code/metadata commit only, not this record's future SHA. Ordinary CI is memory-only and does not resolve MAJOR-2 actual integration. Historical failed/blocked/pending records above remain time-specific and unchanged.

### Disposition after observed checkpoint CI

| Finding | Disposition | Evidence / boundary |
| --- | --- | --- |
| MAJOR-1 cleanup starvation | RESOLVED | Forward 006 + 101/205-job and failure/retry/idempotency regressions PASS locally and in subject CI |
| MAJOR-2 actual Supabase integration | BLOCKED | Fresh environment absence; all actual suites/browser/provider expiry still unobserved |
| MINOR-1 notice restore | RESOLVED | Meaningful pre-migration notice, all 16 fields equal after restore; subject CI SUCCESS |
| NOTE-1 final HEAD CI | RESOLVED at subject checkpoint | Actual exact code/metadata run SUCCESS; metadata follow-up must also pass its own head-specific run before closeout |

STOP after final metadata remote/CI confirmation. Human preparation and guarded live validation in [runbook](../../supabase/README.md) are next; no PR/merge/deployment. After live acceptance succeeds, next review is fresh-context re-review of Issue #9.

## MAJOR-2 actual isolated environment and canonical schema

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: 2974e477c8016ec39d2c6b117caf124652e93672 plus explicit uncommitted MAJOR-2 validation-tooling/config/runbook/Task/Evidence diff; application source and all six canonical migrations unchanged
- environment: Windows Node 24.11.1/npm 11.6.2; human-provisioned Docker Desktop, observed Engine 29.8.2/desktop-linux/linux-amd64; dedicated aichive-auth-development project only
- check: Incoming checkpoint, pinned CLI, healthy isolated stack and actual canonical migration ledger
- command: git fetch origin; local/upstream/ls-remote/status/index guards; npm install --save-dev --save-exact supabase@2.120.0 --no-audit --no-fund; npx --no-install supabase --version; npx --no-install supabase start --exclude realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor; npx --no-install supabase migration up --local (twice); guarded status/SQL and selected container inspection
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-6, AC-7]
- observed: Assigned branch incoming local/tracking/actual remote all subject SHA, ahead/behind 0/0 CLEAN/empty index; actual main remains 02d7d38ad02bfb75ada6743d7c2152b4cbea609f. Exact project CLI 2.120.0; every existing non-root lock entry unchanged, only CLI/transitive additions. PostgreSQL 17.11, Auth v2.197.0, PostgREST v16.4, Kong 2.8.1 and Mailpit v1.31.3 healthy. Initial stack startup applied canonical 001-006; two later migration-up commands skipped already-applied versions successfully; actual ledger exactly 202610070001 through 202610070006. Only loopback API/DB/mail and example.invalid fixtures; generated values remain in process memory, no env file/log/secret recorded. Observed local Auth site/callbacks match localhost:3100 and exact confirmation/recovery paths; email OTP expiry 60 seconds.
- limitations: No hosted provider, production/notice_all infrastructure, deployment, real scraping or system software/settings installation. Five excluded feature families/services are unnecessary for this slice. Startup apply and later skips are distinguished; scratch recovery tests below separately observe a fresh transition.

### Actual Auth, PostgREST and non-owner PostgreSQL matrix

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: Same incoming SHA plus explicit live-validation diff
- environment: Actual local Supabase Auth/Mailpit/PostgREST and PostgreSQL 17.11; independent generated users A/B and anon/authenticated non-owner roles
- check: Provider lifecycle, own/other-user authorization, privilege mutation denial, atomic nickname contention and stale JWT denial
- command: npm run test:auth:local -- provider
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-7]
- observed: Non-school signup, actual captured email and PKCE confirmation/replay denial; verified login/logout; membership stays unverified. Independent A/B PostgREST transactions contend on case-insensitive nickname UNIQUE: exactly one succeeds and one rejects. A-to-B and B-to-A profile reads return no rows; guest access, forged owner mutation, foreign withdrawal and privileged cleanup RPC deny. User-editable provider metadata forging verification/cohort/admin cannot change the authoritative account DTO. A trusted synthetic verified/cohort fixture still cannot read another owner. Actual SET LOCAL anon/authenticated roles reject reads on all eight private tables and privileged verification/cohort, restriction, lifecycle/archive and capability mutation plus cleanup RPC with 42501. Actual recovery mail/PKCE, callback replay, aged DB-grant expiry, fresh reset, global signout and grant reuse denial; new password login succeeds. Captured prior genuine JWT after withdrawal cannot ensure an account or read private profile; withdrawn login denies.
- evidence: [provider and role runner](../../tests/auth/integration/run.ts)
- limitations: No user-facing verification/admin/cleanup worker added. Trusted verification fixture is setup-only, not a member-verification workflow. Recovery-grant time is aged only for generated fixture state; it does not claim an elapsed 15-minute interval. Fresh provider email/reset and genuine JWT/RLS operations are actual.

### Actual production Next HTTP, cookies, SSR and proxy refresh

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: Same incoming SHA plus explicit live-validation diff
- environment: Local Next 16.3.6 production build/start, actual Supabase provider, safe separate notice DB memory://; independent cookie jars
- check: Server session/cookie propagation, cache isolation and actual refresh/withdrawal/logout
- command: Safe npm run build; npm run test:auth:local -- serve; npm run test:auth:local -- http
- result: PASS
- exit_code: 0 (build and HTTP runner; owned long-running server stopped after checks)
- acceptance_criteria: [AC-2, AC-3, AC-4, AC-5, AC-7]
- observed: Real Next login/profile POSTs return cookies carried into owner-specific SSR; A/B pages contain only their own profile. Per-user pages/routes emit private/no-store. Age only cached expires_at, retaining genuine provider tokens: actual proxy obtains a rotated refresh token/new expiry and propagates Set-Cookie into subsequent SSR/client requests. Forged account_id form field rejects invalid_input. Captured stale cookie jar loses private profile form after withdrawal; logout clears user identity.
- evidence: [HTTP runner](../../tests/auth/integration/http.ts), [local production wrapper](../../tests/auth/integration/local.ts)
- limitations: Cookie jars are actual HTTP evidence, separately supplemented by the installed browser below. Cached expiry manipulation forces the actual refresh mechanism without claiming a full elapsed access-token lifetime. Existing public notice cache/feed/scraper code is unchanged.

### Actual PostgreSQL migration recovery, notices and cleanup concurrency

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: Same incoming SHA plus explicit live-validation diff; canonical SQL and migration checksum manifest immutable
- environment: PostgreSQL 17.11 container pg_dump/pg_restore, pinned Supabase CLI; two generated scratch DBs; synthetic auth schema on real PostgreSQL (separate from actual provider suite)
- check: Fresh apply/repeat/failure-retry/backup-restore/forward recovery and real multi-connection cleanup
- command: npm run test:auth:local -- migrations
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-5, AC-6, AC-7]
- observed: Fresh 001-005 apply through real CLI tracking. Injected division-by-zero into temporary copy of 006 fails as expected, leaves ledger/column transition/notice/reservation unchanged; canonical corrected 006 retry succeeds and repeat skips with identical ledger. Container pg_dump custom archive restores into a separate fresh DB; forward 006 applies after restore. All 16 pre-migration notice fields match, including source/external id/first_seen_at; stable account/nickname reservation and RLS survive. 205 queued fixtures plus one existing withdrawal yield disjoint concurrent 100/100 batches then six, selecting all 206 despite unknown attribution. Active leases prevent reclaim; aged fixture leases permit retry. A held row lock in connection one is skipped by another within a two-second statement timeout; released row becomes eligible. Provider unlink keeps stable account; unknown cleanup waits/reserves; trusted retained-attribution completion succeeds twice without releasing its reserved name. Both generated scratch DBs and temporary archive directory are removed.
- evidence: [real CLI/PostgreSQL recovery runner](../../tests/auth/integration/migrations.ts)
- limitations: Scratch auth/users and future attribution are synthetic fixtures on actual PostgreSQL, not live provider/Q&A behavior. Actual provider operations are evidenced separately. Only generated scratch DBs are restored/dropped; the populated local stack is never reset or restored over.

### Actual installed browser and elapsed provider-email expiry

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: Same incoming SHA plus explicit live-validation diff
- environment: Installed Edge 154.0.4258.53, headless fresh disposable profile and independent contexts; actual local Next/Auth/Mailpit; no personal browser profile, download, tracing or screenshots
- check: Real DOM forms, email/cookie/SSR isolation, recovery/replay/expiry and stale withdrawal
- command: npm run test:auth:local -- browser (owned production local server running)
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-7]
- observed: DOM signup -> same-browser-context captured email -> PKCE confirmation -> required nickname onboarding; member remains unverified. Nickname save and SSR reload use browser cookies. Replayed/malformed confirmation and external next fail safely at the local login origin. Logout removes private form; login restores only the owner. Independent B context never receives A profile. Recovery nonce cookie is HTTP-only/SameSite=Lax; expiring only that generated cookie causes real browser omission and denies password mutation. Fresh recovery mail/reset rejects old password, accepts new and denies replay. After capturing another genuine reset email, wait at least 62 seconds with observed local OTP lifetime 60 seconds: actual provider link expiry redirects safely to invalid_recovery. A copied genuine cookie context initially accesses A, then loses private access after A withdraws; B remains independent. Fixture provider users/accounts and browser temp profile are cleaned.
- evidence: [actual browser runner](../../tests/auth/integration/browser.ts)
- limitations: The elapsed interval proves isolated provider email expiry. Forced cookie expiry and aged DB grants prove app expiry mechanisms, not an elapsed 15-minute app interval. Browser control uses existing browser test protocol; no native desktop UI success is claimed. Hosted provider behavior is outside this local task.

### Failed attempts and narrow validation repairs (preserved)

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: Same incoming SHA plus explicit live-validation diff
- environment: Same isolated local host/stack; no production access
- check: Meaningful initial failures before successful final suites
- command: Initial npm test during Docker startup; port-3000 Next start/bind probe; first migrations/http/browser runner attempts
- result: FAIL
- exit_code: 1 for initial test/migration/http/browser attempts; Next bind EACCES (startup nonzero); browser-helper infrastructure exited unexpectedly
- acceptance_criteria: [AC-2, AC-6, AC-7]
- observed: Parallel PGlite plus Docker startup exhausted V8 memory: initial 33 reported tests, 27 pass/six worker failures. Optional validated TEST_CONCURRENCY=1-32 now bounds workers without excluding tests; final serial run executes all 42. Windows Docker/WSL reserved range 2997-3096 includes 3000; loopback 3100 bind succeeds, isolated configuration moved consistently without changing system settings. pg_restore failed after the runner dropped builtin empty public; retaining that schema fixes actual restore. Next dev overrode cache headers, so actual HTTP evidence now uses production next start. Browser fixture nickname exceeded approved 20-code-point limit and was correctly rejected; shorter synthetic names and load-event synchronization fix the runner. Native browser helper crashed; the existing installed Edge test protocol with disposable profile supplied actual browser evidence. All final live suites exit 0; no app source/product policy/canonical migration repair was needed.
- limitations: Failed attempts are not rewritten as PASS. No system install, global CLI/PostgreSQL client, unrelated upgrade or security/policy exception was introduced.

### Final ordinary regression and local cleanup

- recorded_at: 2026-10-07T12:36:52Z
- subject_commit: Same incoming SHA plus explicit live-validation diff
- environment: Windows Node 24.11.1/npm 11.6.2; ordinary DB_DRIVER=pglite/PGLITE_DATA=memory://, DATABASE_URL empty, NEXT_TELEMETRY_DISABLED=1; local stack stopped after actual tests
- check: Clean install, locked dependency gate and complete ordinary regression
- command: npm ci --no-audit --no-fund; npx --no-install supabase --version; npm audit --json; npm audit --omit=dev --json; npm run typecheck; TEST_CONCURRENCY=1 npm test; npm run build; selected fixture SQL counts; npx --no-install supabase stop
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-6, AC-7, AC-8]
- observed: Clean npm ci installed 79 packages; CLI 2.120.0. Both audits total/info/low/moderate/high/critical 0. Every prior non-root lock entry identical; CLI is the sole added direct dependency. Typecheck/production build PASS. All 12 discovered test files run, 42/42 PASS, fail/skipped/cancelled 0; existing seven notice regressions remain. After final live runs actual synthetic provider users/accounts/scratch DBs remaining 0; canonical 001-006 ledger intact. Only owned Next process and dedicated local stack stopped, data preserved. Next-generated AGENTS appendix is removed to preserve the contributor guide. Final harness/scope/remote/new-head CI follows; no future result implied.
- limitations: Windows bounded-worker result and Linux default-worker CI are distinct. Ordinary memory regression/CI does not substitute for the four separately observed actual suites. Fresh-context re-review/human acceptance remain pending; no PR/merge/deployment.

### MAJOR-2 disposition after actual local observations

| Finding | Current disposition | Evidence boundary |
| --- | --- | --- |
| MAJOR-1 cleanup starvation | RESOLVED | Prior model plus real PostgreSQL concurrent selection, held-row SKIP LOCKED, fairness/lease/idempotency PASS |
| MAJOR-2 actual Supabase/Auth/RLS integration | RESOLVED | Provider, production HTTP/SSR/proxy, PostgreSQL/CLI recovery and actual Edge browser suites all observed exit 0 |
| MINOR-1 notice restore | RESOLVED | Meaningful 16-field notice preserved in actual migration/backup/restore/forward recovery |
| NOTE-1 final HEAD CI | PENDING for this new checkpoint | Incoming metadata exact-head SUCCESS run 37610887765 is historical; new code/metadata and final follow-up head require their own SUCCESS |

Next exact action after confirmed clean remote/final-head CI: fresh-context re-review of Issue #9. Historical dated PASS/FAIL/BLOCKED/PENDING entries above retain their original subjects and outcomes.

### Pre-commit Harness and preservation guard

- recorded_at: 2026-10-07T12:41:30.666Z
- subject_commit: 2974e477c8016ec39d2c6b117caf124652e93672 plus the explicit 16-file uncommitted MAJOR-2 validation diff
- environment: Same isolated/safe Windows verification environment; stack stopped
- check: Mandatory V0, exact scope, canonical policy/history/migration/source and dependency preservation
- command: npm run check:harness; npm run check:harness -- --fixtures; git diff --check; git diff --check origin/main...HEAD; focused Node Git/manifest/history/credential-literal assertions
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0, AC-6, AC-7, AC-8]
- observed: Harness PASS and exactly 52 actual fixture PASS lines. Empty index before staging; local/tracking/actual remote still incoming subject, 0/0. Exactly 16 scoped modified/new paths. AGENTS, SPEC/14 approved/three deferred/zero undecided, PROJECT_STATE, prior Issue records, all application/notice source, baseline schema, workflows, all six canonical SQL versions and checksum manifest unchanged. Every historical Evidence entry remains byte-equivalent after newline normalization except the current-phase line; ExecPlan historical prefix unchanged. No detected generated JWT/key/private-key literal, no env/database/raw-log artifact. CLI is the sole added direct dependency and all prior lock entries identical. Explicit staging and staged-source equality are checked next; final remote/CI still pending.
- limitations: Static literal scan is not complete secret/exploit assurance. Reviewer/human acceptance and final-head GitHub CI cannot be inferred from these guards.

## Confirmed actual-integration checkpoint and exact-head CI

- recorded_at: 2026-10-07T12:46:02.893Z
- subject_commit: 656ebf0b5ac9543a1e04ac9f90a3460bb0d3f2ff
- environment: GitHub Harness quality Linux/Node 24.11.1/safe memory PGlite; Windows Git/Docker/process checks; no production secrets or scraping
- check: Scoped live-validation remote recovery, complete Issue range and exact code-head CI
- command: git push origin feat/9-auth-account-profile; local/upstream/ls-remote/status/index guards; POST actions/workflows/ci.yml/dispatches; GET actions/runs/37622981259 and jobs; complete origin/main...HEAD allowed-area assertions; selected Docker/process counts
- result: PASS
- exit_code: 0; GitHub dispatch HTTP 204 and run completed/success
- acceptance_criteria: [AC-0, AC-6, AC-7, AC-8]
- observed: Exactly 16 scoped tooling/config/runbook/records files committed; staged blobs equal the verified source candidate (aggregate SHA-256 5313e30abf1f4036a2cc0b5e821e7d43c275b543cba54a8e93f579160c4dc61d). Local/tracking/actual remote all subject SHA, ahead/behind 0/0 CLEAN. Complete Issue range is 67 allowed paths with no outside-scope change; all app source, notice/schema, canonical product policy/main state/earlier histories and six migration/checksum files remain unchanged from incoming 2974. Exact run head_sha matches subject; npm ci, harness, typecheck, default npm test and build all SUCCESS. Local Docker healthy 29.8.2/linux-amd64, running containers 0, owned Next/fixture browser processes 0; dedicated stack data preserved. GitHub Issue #9 OPEN and open PRs for this branch 0. Only Task/Evidence checkpoint/current phase and this appended observed record change after the subject; next own metadata HEAD requires separate CI confirmation.
- evidence: [actual-integration checkpoint CI](https://github.com/lgm645/aichive/actions/runs/37622981259)
- limitations: CI is ordinary memory regression, independently supplemental to the four actual live suites above. A first full-range guard used an incorrect ADR filename (0001 instead of the existing approved 0002); corrected read-only guard PASS, repository source unchanged. This record cannot contain its own future SHA/CI result. Final metadata-head equality/SUCCESS is verified and reported externally without another follow-up. Independent/human review remains pending; no PR/merge/deployment.

### Disposition at the confirmed actual-integration checkpoint

| Finding | Disposition | Observed basis |
| --- | --- | --- |
| MAJOR-1 | RESOLVED | Model regression and actual PostgreSQL fairness/concurrency/SKIP LOCKED/leases/idempotency PASS |
| MAJOR-2 | RESOLVED | Actual isolated provider, HTTP/SSR/proxy, PostgreSQL migration/RLS and Edge browser suites exit 0 |
| MINOR-1 | RESOLVED | Actual full-row notice preservation after migrate/restore/forward recovery PASS |
| NOTE-1 | RESOLVED at subject checkpoint | Exact new code-head CI SUCCESS; final Task/Evidence metadata HEAD still must pass its own exact-head run before closeout |

Next exact action after final clean remote/CI confirmation: fresh-context re-review of Issue #9. STOP; no PR/merge/deployment. Historical records remain intact.

## New NFKC re-review preflight and actual exploit before fix

- recorded_at: 2026-10-07T13:57:36.649Z
- subject_commit: 51e50bac8df618f0ce33486532dbe7a86885e81d before source/schema changes
- environment: Windows Node 24.11.1/Unicode 16.0/ICU 77.1, dedicated Docker local Supabase/PostgreSQL 17.11; two generated ordinary authenticated users
- check: Assigned review target/clean remote truth and exact reviewer exploit reproduction
- command: git fetch origin; branch/local/upstream/ls-remote/0-0/worktree/index/untracked guards; guarded pinned CLI start; actual ordinary-JWT PostgREST set_my_nickname for 00 and U+1CCF0 twice, selected private claim inspection and fixture cleanup
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-4, AC-9]
- observed: Expected assigned branch, local/tracking/actual remote all subject SHA, 0/0 CLEAN, index empty/untracked zero. Fresh review FAIL has only the new NFKC MAJOR; prior four findings remain resolved. Actual ordinary user A registers 00, B registers the two outlined zeroes; both requests succeed and database stores distinct keys, while Node NFKC returns 00 for both. This PASS confirms reproduction of a vulnerability, not acceptance of the vulnerable implementation. Generated fixture users/rows removed.
- limitations: No production data/credentials accessed; raw JWT values/passwords/status output not printed or recorded. Historical evidence remains unchanged.

### Root cause, alternatives and deterministic authority

- recorded_at: 2026-10-07T13:57:36.649Z
- subject_commit: Same incoming SHA plus explicit uncommitted nickname-only canonicalization/migration/tests/ADR/runbook/records diff
- environment: Read-only current server/RPC/grants/schema/runtime investigation and hash-verified official Unicode 16 UCD generation
- check: Systemic correction and source/artifact provenance
- command: Inspect nickname.ts, account/server mutation, RPC 005, private claims/reservations/grants, lifecycle adapter, Node pin; fetch four official versioned UCD sources; node tests/auth/unicode/generate.mjs <generated temporary source directory>; focused conformance/unit/type checks
- result: PASS
- exit_code: 0 for generation/initial four unit tests/final initial typecheck; initial new-test typecheck failed on an unknown result type, corrected before actual suite
- acceptance_criteria: [AC-3, AC-4, AC-6, AC-9]
- observed: Root cause is runtime-versus-DB NFKC version drift; existing 1557 C/F folding mappings are valid. Option B preserves ordinary JWT/RLS/atomic owner RPC and provides deterministic existing-data rekey in the same authority; Option A would introduce a new privileged profile-identity adapter plus separate trusted migration rekey. Complete UCD sources verify pinned SHA-256; generated Unicode 16 dataset contains 5913 fully expanded decompositions, 934 combining classes, 961 canonical compositions with complete exclusions, algorithmic Hangul, 1557 full default C/F folds and 770 L/N ranges. Dataset SHA-256 e2b53b5f84b7c0c737f91b608e5ca34a1a446ef55dd4a803c7f77a66c53fca05. Official conformance corpus 19965 vectors; app checks all five columns against normative NFKC plus pinned Node oracle; complete 0..10FFFF L/N classification matches. SQL/template/data equality and runtime-pin guard PASS. New 007 locks claims/profiles, detects active/reserved collisions before row updates, safely aborts transaction and recomputes DB keys with no client key. No manual 36-codepoint denylist, Unicode-range narrowing, app pre-check uniqueness, new product policy or privileged profile CRUD.
- evidence: [authority/generator/license](../../tests/auth/unicode/README.md), [readable SQL algorithm](../../tests/auth/unicode/migration-007.template.sql)
- limitations: Prior pushed migrations 001-006/checksums stay immutable; generated artifacts and tests are nickname-scoped. Final actual full conformance/corpus/SSR/browser/general regression and new final-head CI pending at this record.

### Preserved intermediate actual observations and fixture failure

- recorded_at: 2026-10-07T13:57:36.649Z
- subject_commit: Same incoming SHA plus the evolving explicit nickname-fix diff
- environment: Same actual dedicated Supabase/PostgreSQL plus separate generated scratch DB, no production
- check: First actual 007 conflict/apply/rejection and broad fixed-key mutation run
- command: npm run test:auth:local -- normalization; npm run test:auth:local -- provider; npm run test:auth:local -- migrations
- result: PASS
- exit_code: 0 on second normalization run and provider/migrations; first normalization attempt exit 1 on an overlength generated fixture, preserved below
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-9]
- observed: Actual CLI scratch 007 conflict abort preserves active/reserved claims, profiles, stable account rows, previous RPC/function and six-version ledger; local canonical 007 initial apply and repeat PASS. Genuine ordinary JWT outlined exploit rejects 23505, previous B profile/claims unchanged; supplied key parameter/private helper/direct write deny. Initial expanded compatibility/conformance corpus 33167 actual authenticated-role raw-RPC mutations PASS; 5271 accepted compatibility candidates reproduce exactly 36 legacy builtin mismatches and zero new app/DB display-key mismatches. Independent genuine-JWT normalization-equivalent race exactly one winner/one duplicate; losing old name, no orphan and retained withdrawn reservation/stale RLS denial PASS. Existing actual provider Auth/recovery/privilege/PostgREST/withdrawn JWT and scratch migration failure/retry/backup/restore/full notice/cleanup checks re-run PASS; runner only orders later canonical versions after prior 006 exercise.
- limitations: A first fixture named CorpusStart plus a random suffix exceeded the approved 20-character limit and was correctly rejected (invalid_input, exit 1); shortened fixture fixes the runner, no policy loosened. App raw input guard was aligned to PostgreSQL's 256 code-point budget (display policy still 2-20), covering trimmed supplementary-plane inputs. Final run expands all accepted C/F sources and full actual PostgreSQL official conformance; no final result implied by the intermediate run.

### Final actual Unicode authority, mutation and data-safety verification

- recorded_at: 2026-10-07T14:08:27.050Z
- subject_commit: 51e50bac8df618f0ce33486532dbe7a86885e81d plus explicit uncommitted pinned nickname algorithm/data, forward 007 and scoped tests/docs/records diff
- environment: Dedicated actual Supabase/PostgREST/PostgreSQL 17.11; ordinary genuine user JWTs; independently connected authenticated non-owner DB role and generated scratch DB
- check: Complete NFKC conformance/equivalence, direct exploit/key bypass, concurrent/reserved claim preservation, migration collision rollback
- command: npm run test:auth:local -- normalization; deterministic second node tests/auth/unicode/generate.mjs <generated temporary source directory> and artifact hash equality
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-4, AC-5, AC-6, AC-9]
- observed: Final actual official NFKC conformance: 19965 vectors, 37505 distinct inputs, zero DB mismatches. Broad allowed-domain corpus includes all accepted decompositions/compatibility forms, all accepted full-fold source/output forms and normative composition/decomposition cases plus Latin/Hangul/Greek/supplementary/outlined/trimmed supplementary boundaries. 5271 accepted compatibility candidates still reveal exactly 36 legacy builtin-version differences; 35020 accepted corpus inputs each executed through real authenticated-role set_my_nickname; every DB normalized display/key agrees with the pinned app, mismatch zero. Stored last claim per batch agrees with the key comparison and enforced DB CHECK/UNIQUE. Actual ordinary JWT B raw outlined-zero claim after A's 00 returns 23505; all prior claims and B profile unchanged. Client key parameter, direct profile write/private PostgREST helper deny; actual anon/authenticated SQL EXECUTE of all four new/private canonical helpers denies 42501. Concurrent equivalent ordinary-JWT claims yield exactly one success/one 23505; full losing claim snapshot/profile preserved, one canonical key and no orphan. Retained withdrawn nickname rejects its normalized alias, B's full claim snapshot unchanged, A's genuine stale access/read/write denies. Scratch CLI 007 conflict with active/reserved legacy duplicate aborts preserving all claims/profiles/accounts/RPC definition/EXECUTE ACL/ledger; no automatic deletion/rename or collision resolution. Canonical 007 actual initial apply/repeat observed earlier; final repeat/ledger seven versions PASS. All prior six SQL bytes/checksums unchanged. Repeated generator yields identical app dataset, complete corpus, SQL 007 and checksum artifacts.
- evidence: [actual normalization runner](../../tests/auth/integration/normalization.ts), [official conformance/runtime/artifact guard](../../tests/auth/nickname-canonicalization.test.ts), [source hashes/algorithm/trade-off/license](../../tests/auth/unicode/README.md)
- limitations: Corpus-based observations supplement the full pinned algorithm/data/shared template and constraints, not enumeration of every possible 2-20-character string. Key-function comparisons cover every corpus input; actual mutation display is recorded for every input and stored claim checked per batch, while exact exploit/concurrency/reservation checks compare full stored rows. Scratch auth is synthetic on real PostgreSQL; direct JWT/owner/SSR/browser cases separately use actual provider accounts. No hosted provider/production data or new policy.

### Affected actual production HTTP/browser regression and cleanup

- recorded_at: 2026-10-07T14:16:26.155Z
- subject_commit: 51e50bac8df618f0ce33486532dbe7a86885e81d plus explicit pinned nickname/007/scoped regression diff
- environment: Production Next 16.3.6 on loopback, actual Supabase/PostgreSQL, existing Edge 154.0.4258.53 with disposable independent contexts; no production infrastructure
- check: Owner mutation/cookie/SSR/proxy/browser regression and synthetic-only cleanup
- command: Safe npm run build; npm run test:auth:local -- serve; npm run test:auth:local -- http; npm run test:auth:local -- browser; selected actual fixture/ledger SQL counts; stop only owned Next and npx --no-install supabase stop
- result: PASS
- exit_code: 0 for build/http/final browser/fixture inspection/local stop
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-9]
- observed: Production HTTP real login/Set-Cookie/owner SSR/no-store PASS; Next profile POST rejects outlined alias collision with nickname_taken, preserves losing old SSR name and stores authoritative expected key. Real proxy refresh rotates provider token/response cookies; forged-owner form, stale withdrawal and logout deny. Final actual browser native DOM signup/mail-confirm/nickname/onboarding/logout/login/private contexts PASS; outlined alias form denial/previous owner name PASS. Recovery nonce-cookie expiry denies update; fresh reset rejects old password/accepts new, replay and actual 62-second provider-email expiry deny; copied stale cookies after withdrawal lose private profile, other owner remains independent. Final actual fixture provider users/accounts/scratch DBs all zero; exact canonical ledger 001-007. Only owned Next/browser processes and dedicated Docker stack stopped, preserving local data.
- limitations: First browser attempt failed on DOM evaluation/action at browser.ts:63 (exit 1); no raw browser description, passwords, URLs or cookies printed. Pre-action form presence and submission-specific load events now synchronize the driver, including repeated saves sharing a message URL; final rerun PASS. Added diagnostics expose only fixed path/message/operation/readiness and boolean error classification, never raw sensitive details. Forced app-cookie/DB-grant expiry differs from actual elapsed provider-email expiry; neither claims elapsed 15-minute app policy. No unrelated Auth/cleanup/notice rewrite or feature expansion.

### Final sequential clean-install/general verification and finding disposition

- recorded_at: 2026-10-07T14:20:37.071Z
- subject_commit: 51e50bac8df618f0ce33486532dbe7a86885e81d plus explicit uncommitted pinned nickname/007/targeted tests/docs/records diff
- environment: Windows Node 24.11.1/npm 11.6.2, safe DB_DRIVER=pglite/PGLITE_DATA=memory://, DATABASE_URL empty, NEXT_TELEMETRY_DISABLED=1; owned server/isolated stack stopped
- check: Required complete ordinary regression/security gate after actual integration
- command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; TEST_CONCURRENCY=1 npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures
- result: PASS
- exit_code: 0 for every final listed command
- acceptance_criteria: [AC-0, AC-3, AC-6, AC-7, AC-8, AC-9]
- observed: Confirmed clean npm ci installs 79 packages with unchanged dependency manifests/lock. Fresh full/production audit total/info/low/moderate/high/critical all 0. Final sequential typecheck/all 13 discovered files/46 tests/production build PASS, fail/skipped/cancelled zero. New four meaningful tests cover all five columns of 19965 official vectors, complete scalar L/N classification, runtime pin/data/template checks, exact outlined duplicate/loser preservation and full 007 populated collision rollback; prior 42 tests/seven notice regressions remain. Harness PASS and exactly 52 observed fixture PASS lines. An initial ordinary pass overlapped the clean install; after observing install exit 0, audit/types/all tests/build were re-run sequentially and these final results are the acceptance evidence. No test omission or dependency upgrade. Final staged scope/preservation and exact new-head CI follow independently.
- limitations: Local Windows bounded-worker and later Linux default-worker CI are separate results; ordinary checks do not replace actual local provider/PG evidence. No new remote-head SUCCESS is claimed before dispatch/observation.

### Current finding disposition

| Review finding | Disposition | Observed basis |
| --- | --- | --- |
| Previous cleanup starvation | RESOLVED | Historical forward 006/model/actual concurrency retained; existing critical regression PASS |
| Previous actual Supabase integration | RESOLVED | Historical actual evidence preserved and affected current provider/HTTP/browser/RLS/withdrawal regression PASS |
| Previous notice restore | RESOLVED | Historical 16-field preservation and current real recovery runner PASS |
| Previous final-head CI | RESOLVED | Incoming target 51e50bac8df618f0ce33486532dbe7a86885e81d exact-head SUCCESS run 37623497316; new checkpoint still needs its own CI |
| New Unicode NFKC uniqueness bypass | RESOLVED | Actual pre-fix exploit reproduced; pinned app/DB algorithm/data, actual post-fix direct JWT rejection, zero broad/conformance mismatch, exact concurrent/reserved claim preservation and CLI collision rollback PASS |

Next exact action after new clean remote/final-head CI confirmation: fresh-context final re-review of Issue #9. No PR/merge/deployment.

### Final pre-commit preservation guard

- recorded_at: 2026-10-07T14:21:57.606Z
- subject_commit: 51e50bac8df618f0ce33486532dbe7a86885e81d plus explicit 20-file uncommitted normalization fix
- environment: Read-only Git/source assertions, safe Harness, stopped isolated stack
- check: Exact allowed scope, immutable migration/history/policy/dependency baseline and staged prerequisites
- command: local/upstream/ls-remote/status/index guards; focused Node preservation/manifest/history/literal assertions; npm run check:harness -- --fixtures; git diff --check; git diff --check origin/main...HEAD
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-0, AC-3, AC-6, AC-8, AC-9]
- observed: Exactly 20 scoped source/forward-migration/generated-data/test/ADR/runbook/records files; no external artifact. Incoming local/tracking/actual remote all subject, 0/0, empty index. Prior 001-006 SQL/checksums immutable; manifest adds 007 only. Package/lock/runtime pin/config/env/workflows/notice/schema/platform/other Auth/main state/SPEC and earlier Issue records unchanged. 14 approved/three deferred/zero undecided policy preserved. Every historical Evidence entry exact after newline normalization except current-phase line; plan old prefix exact. Static generated-key/JWT/private-key literal findings zero; no env/database/raw-log artifact. Harness and all 52 actual fixture lines PASS; current/full prior range whitespace guards PASS. Explicit staging/source equality and new remote/CI follow separately.
- limitations: Static literal guard is not complete secret/exploit assurance; independent/human review and final-head CI still required.

The first staged whitespace guard caught an extra blank EOF line in the new Unicode license README (exit 2); commit/push did not run. Removed only that EOF whitespace, retained the license, and repeated staged scope/content/Harness guards. No algorithm, data, migration or runtime source changed.

## Confirmed normalization-fix remote checkpoint and exact code-head CI

- recorded_at: 2026-10-07T14:28:14.314Z
- subject_commit: 8de0903a1045b9706cd857e0a6bbf0bd357deaee
- environment: GitHub Harness quality Linux/Node pin/safe memory PGlite, Windows scoped Git/owned-process confirmation; actual isolated integration separately evidenced above
- check: Exact tested source checkpoint, full Issue range and code-head CI SUCCESS
- command: scoped git add/commit/push; staged-source hash/content and local/upstream/ls-remote/status guards; POST actions/workflows/ci.yml/dispatches; GET actions/runs/37636404811/jobs and exact head comparison; complete origin/main...HEAD scope/diff and owned-process guards
- result: PASS
- exit_code: 0; workflow dispatch HTTP 204, completed/success
- acceptance_criteria: [AC-0, AC-3, AC-6, AC-7, AC-8, AC-9]
- observed: Code checkpoint contains exactly 20 approved nickname source/generated data/007/targeted tests/ADR/runbook/Task/Evidence paths. Every staged blob equals the checked working source; final aggregate SHA-256 92fa9655b5722ae46807da574e09515906342100533dd84f6e017b9a84c09f89. Local/tracking/actual remote equal subject SHA, ahead/behind 0/0 CLEAN/empty index/untracked zero. Complete Issue range 76 allowed files, outside scope zero/full-range whitespace PASS. Canonical 001-006/prior checksums, dependencies/runtime pin/config/env/notice/schema/platform/other Auth/SPEC/main-state/earlier Issue histories unchanged from incoming review target; historical Issue #9 Evidence preserved. Exact run head_sha equals subject, all required npm ci/Harness/typecheck/default npm test/build steps SUCCESS. Owned Next and generated fixture browser processes zero; local stack stopped preserving data.
- evidence: [exact normalization code checkpoint CI](https://github.com/lgm645/aichive/actions/runs/37636404811)
- limitations: This observed CI proves ordinary Linux regression at this code SHA, supplementing actual local suites. Only Task/Evidence checkpoint/current phase and this append change in the follow-up; its own future SHA cannot be written here and must separately receive final-head CI SUCCESS. Final equality/SUCCESS is verified/reported externally without a further follow-up. Independent/human review still pending; no PR/merge/deployment.

New Unicode NFKC canonicalization uniqueness bypass: RESOLVED at the confirmed code checkpoint. Previous cleanup starvation/actual integration/notice restore/final-head CI findings remain RESOLVED. Next exact action after final metadata remote/CI confirmation: fresh-context final re-review of Issue #9. STOP.
