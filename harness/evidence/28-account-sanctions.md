# Issue #28 observed evidence

## Planning-only receipt — 2026-10-13 KST

recorded_at: 2026-10-13
subject_commit: 78bf0c589be065482b1e260c872d132a96a3b2f9 (verified main starting basis, not new feature)
environment: GitHub source inspection, no application runtime or production environment
check: user-approved Stage A policy and task scope setup
result: PASS (documentation/policy receipt only)
exit_code: 0
acceptance_criteria: []
observed: User approved initial warning/manual restriction and appeal policy; umbrella Issue #27 and scoped #28/#29 opened; branch starts at protected 001–040 baseline.
limitations: No Stage A application or SQL implementation, provider tests, 041+ migrations, exact branch CI or independent security review observed. Branch documentation commits need SHA confirmation.

## Safe transition and M0 source inventory

recorded_at: 2026-10-13T16:51:01+09:00
subject_commit: 30981e24c6c633a37b216013460bffe286e9e76b
environment: Windows / Node 24.11.1 / npm 11.6.2; read-only GitHub and source inspection, no DB connection
check: approved branch transition, exact refs, clean tree, contract identity and authorization source inventory
command: git remote -v; git status --porcelain=v1 --untracked-files=all; git diff --quiet; git diff --cached --quiet; git ls-remote --heads origin main feat/28-account-sanctions; git fetch origin; git switch --create feat/28-account-sanctions --track origin/feat/28-account-sanctions; git rev-parse HEAD; git diff --exit-code origin/feat/28-account-sanctions -- <eight required document paths>; rg restriction/capability/RPC definitions and inspect effective migration bodies/Next routes
result: PASS (preflight and source inventory only)
exit_code: 0
acceptance_criteria: [AC-1]
observed: Actual remote and switched HEAD exactly match expected 30981e24c6c633a37b216013460bffe286e9e76b; origin/main matches 78bf0c589be065482b1e260c872d132a96a3b2f9; local main remains 7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c. No tracked/index/untracked changes at switch. Existing ignored .recon preserved. Eight contract documents have no diff from fetched target. Issues 27/28/29 read; GitHub open-PR search returned empty. SQL/Next matrix recorded in ExecPlan, including missing restricted administrator checks and existing owner-remedy exceptions.
evidence: GitHub Issue 28 setup receipt and source at subject_commit; local command observations above.
limitations: Initial sandboxed switch failed with .git/index.lock permission denied before mutation; the explicitly authorized ordinary switch succeeded with filesystem permission elevation. No feature/runtime/concurrency/security verification yet. Source inspection is not proof of runtime behavior.

## NOT_RUN work

### Initial verification attempts (before implementation acceptance)

recorded_at: 2026-10-13T20:43:13+09:00
subject_commit: 30981e24c6c633a37b216013460bffe286e9e76b plus uncommitted M0 documentation and unfinished 041 guards
environment: Windows / Node 24.11.1 / npm 11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL removed, telemetry disabled
check: dependency install, protected baseline and initial Harness
command: npm ci; npm run check:harness -- --fixtures; node canonical Git-blob and CRLF-normalized SHA-256 comparison using tests/auth/migration-hashes.json; git diff 78bf0c589be065482b1e260c872d132a96a3b2f9 HEAD -- supabase/migrations tests/auth/migration-hashes.json
result: FAIL (initial Harness contract schema; other outcomes separated below)
exit_code: 1
acceptance_criteria: [AC-1, AC-7, AC-9]
observed: npm ci PASS exit 0, 80 packages installed and install-time audit reported 0 vulnerabilities (not a substitute for separate final full/production audits). All 40 protected Git blobs and normalized working-tree contents match existing hashes; baseline-to-HEAD protected diff empty. Initial raw-byte hash check failed because existing core.autocrlf=true checkout uses CRLF for many migrations; repository migration.test.ts explicitly normalizes CRLF. No protected file/hash was changed. Harness printed PASS for all 52 fixtures but failed because the initial #28 contract used Product decisions instead of required Product requirement/decision. Corrected that field name without changing policy; rerun still required.
limitations: No feature acceptance, complete quality run, provider or concurrency result established. Raw-byte check failure is retained and explained, not represented as runtime security evidence.

Follow-up: `node scripts/check-harness.mjs --fixtures` under the same safe environment and uncommitted subject returned PASS, exit 0: 14 task contracts, structure/links/tracked names/import boundaries and all 52 deterministic fixtures. This repairs the contract field failure only; it does not validate unfinished 041 behavior.

- Scoped preflight/actor-action-resource inventory: recorded above; runtime enforcement remains NOT_RUN.
- Schema/RLS/GRANT/audit/warnings/restrictions/appeals: NOT_RUN.
- Actual Supabase/PostgreSQL/HTTP/Edge and race/ABA/revocation/appeal: NOT_RUN.
- Auth/Verification/Notices/Q&A/#25 regression: NOT_RUN.
- Populated forward/retry/rollback/restore and protected migration hashes: NOT_RUN.
- npm ci, Harness52, tests, typecheck, build, audits: NOT_RUN for Issue #28 implementation.
- Exact code/final HEAD CI, fresh Reviewer, PR/merge/deploy: NOT_RUN.

Use actual observed commands, exact commit SHAs, exits and limitations for each future record. Preserve historical FAIL evidence. Never present the planning receipt as a feature PASS.

## M1 SQL memory checks (partial implementation)

recorded_at: 2026-10-13T21:05:17+09:00
subject_commit: ae76c2eb0332cb50d244a072c789c0bf3de62f40 plus 041/042 and tests in the following M1 checkpoint
check: memory guards, lifecycle/authority, warnings/retraction/restriction/release, appeals, replay/ABA, private DTOs, immutable records and populated migration failure/retry
command: node --import tsx --test tests/auth/sanctions.test.ts tests/auth/sanction-guards.test.ts tests/auth/migration.test.ts
result: PASS (memory only; 10 tests, exit 0 after repair)
acceptance_criteria: [AC-2, AC-3, AC-5, AC-6, AC-7]
observed: Initial added actor-restriction ABA test FAILED with missing expected rejection. Added actor restriction incarnation precondition and target capability transition versioning; repaired run passed. Exact warning/restriction/release retries, changed payload rejection, per-restriction appeals and immutable/owner-safe history passed. Protected migration hash checks and memory rollback/restore passed. Added action-ID correction detail tests await the checkpoint rerun.
limitations: PGlite does not establish multi-connection race safety or real provider behavior. UI, HTTP, migration CLI/dump restore, complete regression/quality/audit and CI remain NOT_RUN. Existing legacy states are observed with unknown original actor/time/reason; no production/bootstrap/privileged-target action occurred.

## M2/M3 observed checks — partial, not ready for review

recorded_at: 2026-10-14T01:43:24+09:00
subject_commit: f85ddc065a8752cd182e5beff3081640d55432aa plus native UI/tests and 043 in the following checkpoint
check: focused tests/typecheck/build and actual generated isolated Supabase 17.11/PostgREST security
result: PASS for the explicitly listed repaired checks only; historical failures below retained
acceptance_criteria: [AC-2, AC-3, AC-4, AC-5, AC-6, AC-8]
observed:
- f85ddc0 focused sanctions/guards: 7 tests PASS exit 0. New request/DTO and adjusted verification-review tests: 4 tests PASS exit 0. Typecheck initially failed on an untyped test row; typed row fix passed.
- First full npm test: FAIL exit 1, 186/187 pass; old verification fixture restricted its reviewer then expected a decision. Added explicit denial followed by reviewer-only synthetic lift; focused regression passes, full rerun pending.
- Production build first FAIL: sandbox denied Turbopack junction creation (OS error 5). Same npm run build in safe memory environment with filesystem elevation PASS exit 0, all new dynamic routes listed.
- Generated fresh isolated stack starts successfully; no existing development volumes reused/reset. Actual confirmed synthetic provider fixture, 43 tracked migrations at that point including test-only notice baseline, PostgreSQL 17.11, clean fixture cleanup PASS.
- node --import tsx tests/auth/integration/sanctions.ts: first FAIL from missing required existing moderate_qna_report arguments in the test fixture; corrected arguments then PASS exit 0, six actual provider groups (including real PostgreSQL lock wait observation, competing managers and appeal uniqueness), owned fixture cleanup PASS.
- First sanctions HTTP run: first group PASS, second group FAIL on has_verification_reviewer RPC. Reproduced actual error 25006 (FOR SHARE in read-only transaction); forward-only 043 applies PASS via pinned CLI. HTTP rerun now passes both HTTP groups; Edge still in progress at this receipt.
limitations: Production browser mobile results, full rerun, all existing regressions, populated migration/recovery, audits, exact code/final-head CI and independent security review remain outstanding. No production/capability bootstrap/privileged-subject sanction occurred.

## M3/M4 actual verification and regression repairs

recorded_at: 2026-10-14T02:22:00+09:00
subject_commit: fe111cf055e322c12cbb7f9ce7e63a0d63525668 plus test/recovery fixtures and sanctions contrast repair in the following checkpoint
environment: Windows, Node 24.11.1/npm 11.6.2; ordinary checks in memory; dedicated generated loopback Supabase/PostgreSQL 17.11 and Production Next/Edge for actual checks
check: full quality, new security/UI/recovery and existing behavior regressions
command: npm test; npm run typecheck; npm run check:harness -- --fixtures; npm run build; npm audit; npm audit --omit=dev; node --import tsx tests/auth/integration/sanctions.ts; node --import tsx tests/auth/integration/sanctions-http-browser.ts; node --import tsx tests/auth/integration/sanctions-regression.ts <provider|http|browser|migrations|security> [suite]
result: PASS for the completed checks below; historical FAIL and outstanding reruns explicitly separated
exit_code: 0 for listed PASS; 1 for partial historical migration/security batches
acceptance_criteria: [AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed:
- Full automatic suite: 49 files, 189 tests, 0 failures/skips, exit 0. Harness 14 task contracts/all 52 fixtures and typecheck PASS. Safe Production build PASS after CSS repair. Full and production npm audit both report zero vulnerabilities, exit 0.
- Actual sanctions SQL/PostgREST: seven groups PASS, including both capability-revocation orderings, observed PostgreSQL lock wait, two-manager restrictions/releases, first-appeal races, actor/subject ABA, stale/replayed payloads, withdrawal, privileged-target rejection, immutable audits and all restricted administrator gates. Cleanup PASS.
- Actual sanctions HTTP/Edge: PASS for same-origin, payload/authority forgery, private DTO/XSS, warning/retraction, stale native forms, capability removal, restricted owner appeal/review/closure/manual release, self-service exceptions, keyboard and 390/320 geometry. Initial geometry-only pass missed white-on-light text during screenshot inspection: FAIL visual contrast. Fixed CSS to existing text/card tokens; rebuilt and reran with >=4.5 text contrast assertions; inspected new 320px screenshot and confirmed readable text. No claim that geometry alone proves accessibility.
- Existing provider regressions: all eight suites PASS after Q&A/Notices ledger tests recognized the exact test-only notice bootstrap version in the strictly selected new stack. Initial assertions rejected this additional known ledger row; production migration lists were unchanged.
- Existing HTTP nine suites and Edge nine suites all PASS, including Auth/session/recovery/withdrawal, verification/proof controls, notice subscription/request/admin, Q&A/images/revisions, D09/D10/D11, #25 moderation and owner recourse. Local concise receipts: issue28-regression-http-1791910873107.json and issue28-regression-browser-1791911629411.json; private keys/raw full logs are not committed.
- New populated 040-to-043 migration suite PASS: each 041/042/043 forced transaction failure rolls back, canonical retry/repeat succeeds; pre-feature restore-forward and post-feature full-row dump/restore preserve existing data and new state/audits. Legacy restriction remains restricted with unknown original provenance, permits first appeal and explicit manual release. New backup archives retained; generated scratch DBs cleaned.
- Existing Revision, D10 acceptance and #25 moderation migration/recovery suites PASS. Initial old snapshot comparisons failed on new sanction_version; compare the exact old fields while the new suite separately compares full new rows. Auth/Notices/D09/D11 still need rerun: old hardcoded Q&A table count, revision backfill columns, and a pre-Vault unconverted official-image fixture caused second failures. Added explicit expected 42501 for that unusable legacy image and an opinion revision to preserve historical-image/acceptance/vote restoration coverage.
- #25 cross-case races, response fencing races and evidence-visibility HTTP PASS. Vault/partial-conversion/closure/cross-case restoration require rerun after fixing hardcoded old migration ledger expectations. Policy-B receiver initially failed its loopback origin guard (default 3100 versus required 33100); rerun on its approved local test port pending, not a transport-security PASS.
- All 40 protected canonical Git blobs, normalized worktree migrations and baseline hash entries matched; protected diff empty. Scoped secret scan found no changes containing secrets. Dependencies, lockfile, runtime and workflows unchanged.
limitations: Remaining historical migration/security reruns, exact code/final-head CI and independent fresh security review are NOT_RUN at this checkpoint. Session resume found Docker stopped; first rerun attempt BLOCKED before DB connections (healthy Linux Docker guard). Restarting the same generated isolated stack preserves all prior volumes. Hosted CDN, Production/notice_all, bootstrap, privileged-subject sanctions, PR/merge remain untested and unauthorized.
