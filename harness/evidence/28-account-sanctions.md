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

recorded_at: 2026-10-14T11:34:44+09:00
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

## Final code verification and review handoff

recorded_at: 2026-10-14T11:40:06+09:00
subject_commit: 912f97fb75b914df867f7afdd5208aa967d5daf1
environment: Windows / Node24.11.1 / npm11.6.2; dedicated generated loopback Supabase/PostgreSQL17.11, Production Next and disposable Edge; separate ubuntu-latest CI with pinned runtime and memory DB
check: repaired actual regressions, code CI, integrity, cleanup and final acceptance mapping
command: AUTH_TEST_STACK=issue28-226a3e3771e5 node --import tsx tests/auth/integration/sanctions-regression.ts migrations <auth/migrations|notices/migrations|qna/helpfulness-migrations|qna/currentness-migrations>; AUTH_TEST_APP_ORIGIN=http://localhost:33100 node --import tsx tests/auth/integration/sanctions-regression.ts security <qna/vault|qna/partial-conversion-guard|qna/closure-matrix|qna/cross-case-restore|qna/evidence-concurrency-policy-b>; npm run typecheck; npm run check:harness -- --fixtures; exact-ref ci.yml workflow_dispatch; canonical hash/scoped diff checks; isolated fixture-count/trigger/grant queries; pinned CLI stop (data retained)
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10]
observed:
- All four repaired historical migration suites pass at this SHA, including pre-feature restore-forward/repeat, post-feature history restore and strict original-field preservation. Together with the prior Revision, D10, Moderation and new Sanctions suites, all eight migration/recovery suites pass. No SQL001–040 was changed to make a fixture pass.
- All five remaining #25 security suites pass at this SHA. Policy B proves no body after denied post-fetch revalidation, already admitted transfer behavior, abort/fetch fencing, persistent failed-finish denial, verified worker exit and scoped orphan recovery. Combined with the prior cross-case/response-fence/visibility runs, all eight current security suites pass. This does not claim hosted CDN invalidation or client download revocation.
- Final code includes exactly the runtime sources tested in the previous successful sanctions provider/HTTP/Edge, full automatic, build and audit runs; intervening changes repaired historical test assumptions and documented results. The complete provider8/HTTP9/browser9/migrations8/security8 regression set passed, plus the new sanctions provider and HTTP/native UI suites. Earlier partial batches remain FAIL history above.
- Exact code CI [Harness quality #38501797344](https://github.com/lgm645/aichive/actions/runs/38501797344): completed/success, head_sha exactly 912f97fb75b914df867f7afdd5208aa967d5daf1. It runs pinned npm ci, Harness, typecheck, full automatic tests and Production build with no production secrets. Separate final local typecheck and Harness52 pass at the same SHA.
- Final integrity PASS: 40 baseline Git blobs/current Git blobs/CRLF-normalized worktree hashes and original hash entries equal; only041/042/043 added. Dependencies/lock/runtime/workflows diff empty. Scoped added-line secret-pattern and tracked artifact checks pass; this bounded scan is not an independent security audit. Branch remote matches code SHA, remote main remains78bf0c589be065482b1e260c872d132a96a3b2f9, local main remains7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c.
- Cleanup query PASS: zero generated Auth users/accounts/capabilities, sanction actions/appeals/events, Q&A questions/answers/report cases and serving permits. All three immutable history triggers enabled; original service_role finish(uuid,uuid) execute grant restored. A read-only cleanup helper first failed before connecting due to CJS top-level-await syntax, then queried a wrong one-argument function signature (42883); corrected actual signature passed without any DB mutation.
- Owned test server and dedicated new Supabase stopped; no listeners remain on3100/33100/33101/54321/54322. Original three development volumes and new two isolated volumes retained. No .recon record or previous backup deleted. New before/after archive pair25ece971aad4a3bb retained: SHA256 fbe8cafda021b04898d3f3410e873b14ce936cf72c1f13c4378ddab1ae7c2d2c / 9bd183cad0b99248e0ac1e82f58f3c1f261a670ae5f2be59253679c12fd34574.
evidence: concise local rerun receipts issue28-regression-migrations-1791945270039.json, -1791945285157.json, -1791945334206.json, -1791945374199.json; issue28-regression-security-1791945268846.json, -1791945274658.json, -1791945281747.json, -1791945292500.json, -1791945301810.json. Files contain summaries only and remain ignored; committed observations and CI link provide the durable receipt.
limitations: This is implementation self-verification, not independent review or merge approval. Hosted CDN, initial real capability grant, administrator-target sanctions, Stage B bootstrap, Production/notice_all and PR/merge/deploy are NOT_RUN. No automatic sanctions were added. Final evidence-only HEAD cannot be self-recorded here; inspect its exact successful workflow run on [the assigned branch](https://github.com/lgm645/aichive/actions/workflows/ci.yml?query=branch%3Afeat%2F28-account-sanctions) and the final handoff report. Final HEAD CI must pass before the implementation session reports STOP.

| Acceptance | Observed verification / disposition |
| --- | --- |
| AC-1 | SQL/RPC/Next inventory, actor/action/resource matrix and concrete locks/DTOs in ExecPlan; public/self-service exceptions exercised. |
| AC-2/3/6 | Dedicated capability, ordinary trusted targets, warning neutrality/retraction, explicit release, live revoke/ABA/replay/withdrawal, two-manager races and private DTO tests pass. No grants or sanctions on real privileged users. |
| AC-4 | Actual restricted Q&A/report/evaluation/source-request/admin denial plus Auth/profile/subscription/verification/public read/content recourse regression pass. |
| AC-5 | First appeal per restriction, immutable exact retry, concurrent review/closure without automatic release and owner outcomes; keyboard/390/320 checks pass. |
| AC-7 | Forward041–043, least privileges/RLS/immutable history, populated failure/retry/repeat/pre-post restore and protected40 hashes pass. |
| AC-8 | Actual provider, HTTP, Edge and existing Auth/Verification/Notices/Q&A/Revision/D09-D11/#25 suites pass; no PGlite-only race claim. |
| AC-9 | Pinned install/Harness52/tests189/types/build/audits/scans/code CI pass; final document-head CI checked after commit; independent Reviewer deliberately deferred. |
| AC-10 | All approval boundaries respected. Ready-for-review only; no PR, merge, Issue closure, branch deletion or production action. |

## R0 — accepted independent REVIEW FAIL and pre-repair reproduction

recorded_at: 2026-10-15T09:59:54+09:00
subject_commit: f35fc9691da715a2bb5df3c3e6328800f5863714
environment: Windows/Node24.11.1/npm11.6.2, new generated loopback Supabase/PostgreSQL and Production Next33100; synthetic fixtures only
check: P2 F-01 independently reported administrator authority ABA, before any runtime/SQL repair
command: git status/refs/fetch; npm ci; safe-memory npm run build; AUTH_TEST_STACK=issue28-c6716f6d6a9f AUTH_TEST_APP_ORIGIN=http://localhost:33100 node --import tsx .recon/issue28-aba-repair-20261015/role-matrix.ts; same environment http-adversarial.ts
result: FAIL (confirmed security defect; reproduction completed)
exit_code: 1 for each attack script; 0 for clean preflight, install, baseline build and new stack start
acceptance_criteria: [AC-11, AC-14]
observed: GitHub #28 top CURRENT HUMAN APPROVAL read; exact local/origin feature HEAD f35fc9691da715a2bb5df3c3e6328800f5863714, main78bf0c589be065482b1e260c872d132a96a3b2f9, clean worktree/index. Original REVIEW.md/RESULTS.json and 51 independent probe/receipt files hashed without mutation; copied role-matrix/http-adversarial changed only their output directory. RPC39 PASS/6 FAIL and HTTP38 PASS/6 FAIL reproduce both grant revoke/regrant and restrict/lift ABA on all three legacy capabilities. Old verification form changes pending→rejected, notice request reviewing→rejected, Q&A case escalated→reviewing; 303 success plus DB mutation observed. account_sanction_manager denies both saved forms with no action row. Current revoked/restricted authority and private reads correctly deny. Fixtures cleaned by owned helpers. npm ci installed80 packages; baseline build passes. These quality results do not negate F-01.
evidence: Original .recon/issue28-independent-20261014/REVIEW.md remains REVIEW FAIL; repair copies and concise receipts role-matrix-1792025890195.json, http-adversarial-1792025916560.json and reviewer-original-sha256.json under .recon/issue28-aba-repair-20261015. No original review file/log/result or prior backup was overwritten.
limitations: Repair and all post-repair checks are NOT_RUN at this receipt. Prior self-verification and CI successes remain historical; they did not cover this legacy administrator ABA matrix. New independent re-review is mandatory before REVIEW FAIL may be superseded. No production, real role grant, new privileged API or PR occurred.

## R1 — implementation WIP, not security acceptance

recorded_at: 2026-10-15T14:16:00+09:00
subject_commit: deb3210357df50d5e2619c57091cad6e37f69128 plus scoped R1 working-tree changes (checkpoint commit follows)
check: memory canonical migration/restore and TypeScript compilation
command: node --import tsx --test tests/auth/migration.test.ts; npm run typecheck; git diff --check
result: PASS
exit_code: 0
acceptance_criteria: [AC-11, AC-14]
observed: Three memory migration tests passed, including complete 001–044 apply, hashes, atomic failure/rollback and memory backup/restore. Typecheck passed after form/service changes. No real044 migration or repaired security behavior is claimed at this checkpoint.
limitations: Full unit run and fixture adaptation ongoing; remaining actual RPC/HTTP/browser/concurrency/recovery/regression/audits/codeCI/finalCI NOT_RUN for repaired code. Original independent REVIEW FAIL and R0 reproduced FAIL remain preserved.

## R2 — Executor repair security verification

recorded_at: 2026-10-15T14:52:00+09:00
subject_commit: 2e8c2cfb1ed91500e536b707a95841dd97248c1f plus R2 scoped working tree (checkpoint follows)
environment: dedicated loopback stack issue28-c6716f6d6a9f, actual PostgreSQL/Supabase/PostgREST and rebuilt Production Next localhost33100
check: direct legacy mutation bypass, grant/restriction ABA, native form replay and multi-connection ordering
command: AUTH_TEST_STACK=issue28-c6716f6d6a9f AUTH_TEST_APP_ORIGIN=http://localhost:33100 node --import tsx tests/auth/integration/admin-freshness.ts; admin-freshness-http.ts; admin-freshness-races.ts (same directory/environment)
result: PASS
exit_code: 0
acceptance_criteria: [AC-11, AC-12, AC-13]
observed: RPC115, HTTP104 and actual lock-race19 assertions pass. All8 exposed mutation overloads are singular and authenticated-only; tokenless/null/forged/mixed-actor requests fail. Both ABA cycles deny old requests on all3 legacy roles, new requests succeed, account_sanction_manager remains protected. Private read/proof denials and no-store remain. Both revoke/restrict orderings, two distinct administrators, withdrawal-first ordering and notice source/default stale overwrite were checked with observed lock waits and persisted state/audit assertions. Memory ABA4 and targeted regression42 also pass; corrected Production build passes. Full Provider run:7/8 pass; Q&A provider fixture lacked proof metadata for its synthetic approved application and is adapted for rerun.
evidence: .recon/issue28-admin-freshness-rpc-1792042680090.json; .recon/issue28-admin-freshness-http-1792043178006.json; .recon/issue28-admin-freshness-races-1792043428391.json. Original reviewer53-file manifest and R0 FAIL remain preserved. New tracked scripts reproduce repair checks without relying on the original reviewer checkout.
limitations: These are Executor checks on a working tree, not independent review or final exact-SHA acceptance. Final full regressions, populated043 recovery, complete quality/audits/integrity and code/final CI still pending. Hosted CDN NOT_RUN. Initial fixture/build/HTTP-start failures are retained and described in ExecPlan R2; no unsuccessful run is counted as PASS.

## R3 — complete regression and populated044 recovery

recorded_at: 2026-10-15T17:11:00+09:00
subject_commit: d3ba596a29cda43b2b761a71cc3475201808bf76 plus R3 scoped working tree (checkpoint follows)
environment: pinned Node24.11.1/npm11.6.2; safe-memory quality; isolated issue28-c6716f6d6a9f PostgreSQL/Supabase, Production Next33100 and disposable Edge155
check: required existing regressions, native mobile ABA, private image authority, populated043 failure/retry/backup restore, quality/audits/integrity
command: npm test; npm run typecheck; npm run check:harness -- --fixtures; npm run build; npm audit --json; npm audit --omit=dev --json; sanctions-regression.ts provider/http/browser/security/migrations and focused failed-suite reruns; admin-freshness-migrations.ts; admin-freshness-browser.ts; admin-freshness-images.ts; sanctions.ts; sanctions-http-browser.ts (tests/auth/integration, guarded local env)
result: PASS (listed observed checks; pending items explicitly below)
exit_code: 0 for successful executions, with earlier failed attempts retained below
acceptance_criteria: [AC-8, AC-9, AC-11, AC-12, AC-13, AC-14]
observed: Full automatic193/193, Harness52, typecheck, final Production build and full/production audits (0 vulnerabilities) passed. Existing provider8/8, HTTP9/9, browser9/9, security8/8 and migration8/8 suites pass after focused reruns. Actual mobile3roles x2ABA x2widths=12 native old-form denials/fresh keyboard submissions/no-overflow checks pass. Image9 checks pass for hidden current/history, unrelated role, revoked/restricted moderator, already-admitted permit and Storage-blocked actual HTTP post-fetch restriction (no original bytes returned). Issue28 sanctions RPC7 groups and HTTP2/Edge1 pass, including390/320, appeals, concurrent restrictions/releases, withdrawal and immutable history. Protected43 bytes/hash entries and original reviewer53 raw file hashes match; dependencies/runtime/workflows unchanged; scoped filename/secret-pattern scan passes.
observed_recovery: New generated scratch DB starts at043 with real restriction/appeal/review audit, verification application/proof metadata, notice request/audit, Q&A/revisions/votes/subscriptions. Injected044 failure preserves every existing table row, function definition/ACL/volatility and migration ledger; retry/repeat succeeds with8 sole mutation signatures. Pre044 dump→restore→forward044 and post044 dump→restore→repeat preserve all rows including capabilities and UUID versions. Both new archives retained; generated scratch DBs removed. Archive tag5111cf9c9ca4af8a, before SHA256e32caaf46355bfd54396f111c767a61d8f8467867097ecaeac5f160399bd9fae, afterdf4d84b12db1a83bfb24b108d88a9c3e40fd0ede11931186986e0dcf306b01b4.
evidence: concise receipts issue28-regression-provider-1792050839984.json (prior7 successes retained in1792043371634); issue28-regression-http-1792050716194.json (prior8 in1792043722787); browser-1792051272028; security-1792051464419 plus closure rerun1792051521428; migrations-1792051666067; issue28-admin-freshness-browser-1792051364200.json; ignored repair build/test/audit/recovery logs. Tracked scripts are reproducible independently of the immutable reviewer checkout.
failed_attempts: Q&A provider synthetic proof metadata first lacked a valid delete_by deadline; copied clock_timestamp was milliseconds later than decided_at+7days (22023). Fixture now derives exact approved deadline, provider9/browser9 pass. HTTP pending-conversion fixture lacked new authority tokens; fresh setup now passes8 groups. Closure matrix expected a pre-regrant finalize request to work: new assertion verifies40001 denial, then fresh-token concurrent/idempotent finalization passes. No production policy was weakened. Screenshot inspection found legacy AuthFrame fallback text nearly white on a light background despite DOM/mobile checks; only reviewer layout now sets its existing foreground variable, final build passes, contrast/browser rerun still pending.
limitations: Original independent REVIEW FAIL remains unchanged; this is Executor self-verification. Final exact code/final-document CI and post-build mobile contrast check pending. Hosted CDN, Production/notice_all, privileged-target sanctions and real role grants NOT_RUN. Earlier owned withdrawal fixtures left18 anonymous synthetic notice audit rows; exact IDs/reasons were verified, a local receipt retained, and only those rows removed. Race helper now captures owned audit IDs before anonymization; its cleanup rerun is pending at this record.

## R4 — exact code verification and re-review handoff

recorded_at: 2026-10-15T17:20:00+09:00
subject_commit: a1eaeb42da6b268724c62452904e152e3977a0c2
environment: pinned local runtime, dedicated loopback Production Next/Supabase/PostgreSQL/Edge; Linux GitHub Harness quality
check: final code SHA, affected mobile/proof UI, raw RPC/HTTP, original evidence/migration integrity and owned cleanup
command: admin-freshness.ts; admin-freshness-http.ts; admin-freshness-browser.ts; sanctions-regression.ts browser auth/proof-browser; npm run typecheck; npm run check:harness -- --fixtures; exact-SHA ci.yml workflow_dispatch; scoped integrity and local fixture/control/volume checks
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14]
observed: Exact pushed code HEAD equals remote. Raw RPC115 and native HTTP104 pass again at this SHA; actual Edge12 passes for3roles/bothABA/390+320 with old-request denial, fresh keyboard action and no horizontal overflow. Reviewer refresh text now has rgb(26,26,26); new320px screenshot visually inspected as readable. Affected proof-browser9 groups pass. Typecheck and Harness52 pass. Code CI's install/Harness/types/full tests/build all SUCCESS. R3 full193 tests/final build and all42 existing regression suites apply to this committed implementation; no uncommitted runtime changes remain. Corrected race cleanup rerun19 passes (receipt records d3ba596 plus the subsequently committed R3 changes).
observed_cleanup: All synthetic Auth users/accounts/capabilities, sanctions/appeals, verification proofs, notice audit/requests, Q&A/questions/cases, Storage objects, active serving permits, incomplete conversions, scratch databases and disabled triggers count0. service_role EXECUTE on existing finish_qna_evidence_delivery(uuid,uuid) restored. Only owned server33100 and stack issue28-c6716f6d6a9f stopped;33100/33101/54321/54322 have no listeners. Actual post-stop Docker volume listing preserves all10 volumes, including original development, previous executor, independent reviewer and repair DBs. Existing backups and independent originals preserved. A post-stop volume-check attempt used the running-DB helper and correctly refused; corrected runtime-only read passed without restarting or changing any DB.
observed_integrity: Protected001–043 bytes and original43 hash entries equal failingf35fc969; canonical044 hash matches. Original reviewer53 file hashes match the pre-repair manifest. Full main and repair scope scans find no changed dependency/lock/runtime/workflow/scraper/bootstrap schema and no suspect tracked artifact/credential pattern. Local main remains7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c; origin/main remains78bf0c589be065482b1e260c872d132a96a3b2f9. No force/reset/clean, real role grant, production/notice_all or PR operation occurred.
evidence: [Exact code CI SUCCESS](https://github.com/lgm645/aichive/actions/runs/38703964662); .recon/issue28-admin-freshness-rpc-1792052167093.json; issue28-admin-freshness-http-1792052198791.json; issue28-admin-freshness-browser-1792052040623.json; issue28-regression-browser-1792052116964.json; issue28-admin-freshness-races-1792051748677.json; generated final-state/integrity receipts. Full repair inventory and reproduction commands are in ExecPlan.
limitations: This is ready-for-review/ready-for-re-review only. Original independent REVIEW FAIL is not superseded by these self-tests; a new independent session is mandatory. Hosted CDN and all production/bootstrap/privileged-target/capability-governance changes remain NOT_RUN. The next commit changes only Task/Evidence/ExecPlan; its resulting SHA cannot be included in itself. Executor must inspect exact final HEAD CI SUCCESS after push and report its SHA/link before stopping. No PR, merge, Issue closure, branch deletion or deploy is authorized.

## 2026-10-16 external independent re-review receipt (reported; source-limited)

```yaml
recorded_at: 2026-10-16
subject_commit: 2fa9168c9c5ae0864b5a89ecd43f9572c29e6c1c
environment: separate Codex Reviewer session, reviewer-generated isolated synthetic PostgreSQL/Supabase/HTTP/Edge stacks as reported; original local review files not remotely mounted
check: independent re-review of original F-01 P2 stale administrator form ABA and full Issue #28 scope after 044 repair
result: NOT_RUN
exit_code: null
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14]
observed: "The independent Codex Reviewer reported REVIEW PASS at exactly 2fa9168c9c5ae0864b5a89ecd43f9572c29e6c1c, with 246 independently authored RPC checks, 42 existing regression suites, 193 automated tests, and AC-1 through AC-14 PASS. Reviewer reported reproducing the earlier P2 at f35fc9691da715a2bb5df3c3e6328800f5863714 and denying saved RPC/native HTTP forms after both grant and restriction ABA cycles at the repaired SHA while accepting fresh forms. Reviewer also reported session/lock/deadlock, migration, image/Policy-B, source integrity and cleanup checks; Hosted CDN NOT_RUN."
evidence: "User-provided final Codex Reviewer transcript; original ignored local .recon/issue28-independent-rereview-20261015/REVIEW.md. GitHub code CI 38703964662 and final reviewed HEAD CI 38739648338 independently confirmed successful at their exact SHAs."
limitations: "This line is an external reviewer outcome receipt, NOT an additional assistant-run independent security test or a submitted GitHub PR approval. The original complete REVIEW.md and scripts were not mounted/accessed during PR preparation, so the 246/42/193 and AC verdicts are recorded as reviewer-reported only. Preserve prior REVIEW FAIL and remediation evidence without replacement. Human should inspect the actual original report before promoting Draft PR to merge-ready if it becomes accessible. No production/hosted CDN validation and no merge/release authorization."
```

The `result: NOT_RUN` above applies specifically to **this assistant's independent rerun**, not to the external Reviewer's reported PASS. Exact same-SHA GitHub CI is corroborated, but the local reviewer artifact remains separate and inaccessible from the GitHub connector. No implicit merge or production readiness is asserted.

## 2026-10-16 original independent review inspection

This later inspection resolves the preceding PR-preparation access limitation. That historical receipt, the original REVIEW FAIL and all earlier reproduction evidence remain unchanged. **Independent review original inspected** means artifact/source verification here; it does not mean another execution of the security tests.

```yaml
recorded_at: 2026-10-16T05:00:00+09:00
subject_commit: f0eb88ec709de7c3ed63080fcee80003abd700d4
environment: Windows; Node 24.11.1/npm 11.6.2; read-only local review artifacts and authenticated GitHub
check: original review provenance, hashes, result reconciliation and current-code correspondence
command: Get-FileHash SHA256; parse RESULTS.json/manifests/individual receipts and logs; compare Git blobs and detached checkout refs; git ls-remote/fetch; authenticated GitHub PR/CI/review reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14]
observed: Original re-review and historical failure reports are accessible locally; 81/81 re-review manifest entries and 53/53 historical artifact hashes match. Report, index, scripts, receipts, logs and reviewed source agree within the stated scope.
limitations: Artifact inspection is not a new runtime security review, a signed reviewer identity attestation, a native GitHub approval or Production verification. No raw logs, local absolute paths, private fixture data or secrets are published.
```

Original sources, relative to the repository root:

| Artifact | SHA-256 |
| --- | --- |
| `.recon/issue28-independent-rereview-20261015/REVIEW.md` | `76ac4f195751bad817fae1ba198e87d146b90f67f8b4700aa36468a4ea20a110` |
| `.recon/issue28-independent-rereview-20261015/RESULTS.json` | `b8ea38cbee8f24f18a50b072f3fa52580a793451cbd8b7e2fe7ab2043eb125a5` |
| `.recon/issue28-independent-20261014/REVIEW.md` | `f4f197f8697e72be7780809d21f9ccde4653afd6de74f13d560587794361d31a` |

The source identifies its author as the independent Security Reviewer (the separately reported Codex Reviewer), reviewing on 2026-10-15–16 KST. Its final detached checkout is at `2fa9168c9c5ae0864b5a89ecd43f9572c29e6c1c`; its separate old checkout is at `f35fc9691da715a2bb5df3c3e6328800f5863714`; both remain clean. The report/runner/receipts describe distinct newly generated loopback synthetic stacks, not the Executor's retained DB. The preserved runner selects guarded local stack settings; ordinary quality checks use in-memory PGlite. These artifacts corroborate the stated independent execution context, without providing a cryptographic author signature.

The reviewed code SHA `a1eaeb42da6b268724c62452904e152e3977a0c2`, reviewed final SHA, historical failing SHA and main baseline all exist in the fetched GitHub history and are ancestors of current HEAD. [GitHub comparison](https://github.com/lgm645/aichive/compare/2fa9168c9c5ae0864b5a89ecd43f9572c29e6c1c...f0eb88ec709de7c3ed63080fcee80003abd700d4) and local Git agree: four later commits affect only Task #28, Evidence #28 and PROJECT_STATE. No intervening source, SQL, test, dependency, runtime or workflow changes.

| Retained execution evidence | Reconciled observation |
| --- | --- |
| `reviewer-matrix-1792071035788.json` and matching console log | 246/246 PASS rows, no FAIL/SKIP/BLOCKED; all 246 rows match the log. Counts by RPC: decide32, revoke32, request32, source33, defaults33, moderate28, finalize28, reconsideration28. These are observations including attacks, valid controls, idempotency and catalog checks, not 246 denied requests. |
| Five `checkout/.recon/issue28-regression-*.json` receipts and corresponding logs | 42 suites: provider8, HTTP9, browser9, migrations8, security8; every suite exit0, every receipt at the reviewed SHA, index summaries identical. No failed/skipped/blocked suite mixed into this total. |
| `test.log` | 193 tests / 193 pass / 0 fail / 0 cancelled / 0 skipped / 0 todo. This is a test count, distinct from the 42 integration suites. |
| `reviewer-replay-old-1792090756348.json` | Six role/ABA combinations each reproduce stale RPC and native HTTP acceptance at failing SHA; FAIL_REPRODUCED, not security PASS. Original failure index separately retains RPC39 PASS/6 FAIL and HTTP38 PASS/6 FAIL. |
| `reviewer-replay-final-1792087118779.json` | 36 PASS observations: all three roles under grant revoke/regrant and restriction/release reject saved RPC (40001) and HTTP forms without target-state changes; six fresh native forms commit after authority restoration. Other-account/resource/session exchanges also deny. |
| `checkout/.recon/reviewer-replay.ts` in final and old checkouts | Identical SHA-256 `056de4e79d64f9c48f61728c0ed0ea45ff93fcb848d18ed68635ab60977426a3`; assertions compare actual pre/post DB state. Final log prints six fresh-control rows; the complete 36 observations are in the script-generated JSON. |
| Reviewer race/migration receipts | Five independent concurrency observations and three migration failure/reapply observations PASS. Raw 044 reapplication intentionally errors with 42723 and rolls back; only the ledger-aware runner is recorded as skipping an already applied migration. |

The report's AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13 and AC-14 are **individually PASS**, matching all 14 `RESULTS.json.acceptanceCriteria` entries. These remain the original review's acceptance judgments, corroborated by this inspection rather than reissued as fresh runtime results.

Source correspondence: Migration 044 compares original expected grant/restriction incarnations against DB-owned `grant_version`/`sanction_version` under live authority and ordered locks, replaces all eight old mutation signatures, rejects null/missing versions, and retains resource/visibility/hide-action checks. Native forms snapshot tokens; handlers/adapters forward submitted values instead of replacing them with current tokens. Receipt catalog assertions cover sole overloads, authenticated-only EXECUTE, definer/search_path and volatility. Existing `account_sanction_manager` protections and normal read/self-remedy flows are supported by the preserved sanctions and 42-suite regression logs. Protected 001–043 Git blobs match the failing baseline and recorded hashes; all 001–044 are unchanged since the independent reviewed SHA. No code/evidence mismatch or new blocking finding was identified.

**Preserved failures/limits:** the initial independent replay fixture collision and interrupted race with incorrect isolation syntax remain recorded as unsuccessful attempts, excluded from final PASS totals. Historical F-01/P2 remains FAIL at its original SHA and is separately FIX_VERIFIED at the repaired SHA. Hash agreement proves retained-artifact consistency, not independent authentication of authorship or a new runtime execution. Hosted CDN/cache invalidation remains NOT_RUN; Production remains NOT_VERIFIED; operational grant/bootstrap, privileged-target sanctions and retention/deletion remain outside this review.

**INDEPENDENT_RUNTIME_RERUN: NOT_RUN** — this task inspected existing PostgreSQL/HTTP/Edge evidence and source; it did not start those services or rerun attacks. At the pre-edit checkpoint PR #30 was OPEN / Ready for Review / NOT MERGED, 17 commits / 96 files, with [CI #38795639631 SUCCESS](https://github.com/lgm645/aichive/actions/runs/38795639631) on exact `f0eb88ec709de7c3ed63080fcee80003abd700d4`. PR history contains the repaired documentation P1 and the subsequent current-head no-major-findings review; no new unresolved security finding was present. Final documentation HEAD CI must be observed after push and recorded in PR/Issue metadata before READY_FOR_HUMAN_MERGE_APPROVAL. Separate explicit human Squash Merge authorization remains required.

## 2026-10-16 documentation verification

```yaml
recorded_at: 2026-10-16T17:41:37+09:00
subject_commit: f0eb88ec709de7c3ed63080fcee80003abd700d4 plus Task/Evidence documentation-only diff
check: pinned installation and V0 document verification
environment: Windows; Node 24.11.1/npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; telemetry disabled
command: npm ci --no-audit --no-fund; npm run check:harness; git diff --check; explicit path and append-only evidence inspection
result: PASS
exit_code: 0
observed: Installation retry added 80 packages; Harness passed 14 task contracts and 52 deterministic fixtures. Only Task/Evidence change; all prior Evidence content is an unchanged prefix. Protected migration hash entries 40/43 match main/failing baselines and all 44 current Git-blob hashes match their inventory.
failed_attempt: Initial restricted-environment npm ci exited 1 with npm internal error "Exit handler never called!"; retry used the same pinned versions and safe DB settings and succeeded. No dependency or lockfile change.
limitations: "Local typecheck/tests/build were not repeated for this documentation-only change; final exact-head PR CI must run those checks after push. This does not change INDEPENDENT_RUNTIME_RERUN: NOT_RUN."
```
