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
