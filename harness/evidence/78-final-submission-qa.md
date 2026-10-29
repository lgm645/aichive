# Evidence #78: Final-submission QA preparation

## Preflight — 2026-10-29 KST

- subject_commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17
- result: PASS for read-only preflight
- observed: GitHub main confirmed; separate managed worktree and chore/78-final-submission-qa branch created. Primary dirty checkout preserved. Node24.11.1/npm11.6.2 observed. Cloud project inventory has no disposable staging project.
- observed: Docker was stopped, then approved host startup succeeded; Docker29.8.2 responds. No running containers or relevant occupied TCP ports were observed after startup. Existing volumes were not reused or deleted.
- limitations: Environment startup, full automated checks and browser test execution are not established by preflight.
- retained failures: Sandbox Git access reported not-a-worktree; approved host execution succeeded. Sandbox Docker pipe access denied; approved host inventory succeeded. Initial CLI help without DO_NOT_TRACK encountered a telemetry-file permission error; later commands must disable telemetry. No hosted writes or real mail sends.

## Execution results

All runtime checks below target source commit 9b334c897ca1a22151c3c14489d8b26f41a64c17 plus the explicitly listed documentation-only uncommitted additions. Runtime/test/migration sources are unchanged.

### Safe quality gate — 2026-10-29 KST

- environment: Windows; Node24.11.1/npm11.6.2; PGlite memory only; DATABASE_URL absent; telemetry disabled.
- command: npm ci --no-audit --no-fund; npm run verify
- result: PASS; exit_code: 0
- observed: Locked install completed. Harness passed 36 contracts/52 dependency fixtures; typecheck passed; 295 tests passed with zero failures/skips; production build passed.
- acceptance_criteria: AC-2, AC-4
- limitations: No live scraping or hosted connectivity; local Windows evidence does not establish Linux CI.

### Fresh local environment — 2026-10-29 KST

- command: node .recon/qa78/start-stack.mjs; node --import tsx .recon/qa78/run.mjs preflight
- result: PASS; exit_code: 0
- observed: New generated stack issue28-9221b11d20ad started; 49 unchanged forward migrations plus notice baseline bootstrap applied. Before fixtures, auth.users=0 and account_profiles=0; migration ledger=50. Loopback target guard passed; hashes of copied/current migrations matched.
- retained_failure: App listener localhost3100 failed EACCES. Windows exclusions include TCP3052-3151. Only generated local callback config was moved to localhost13100; owned stack stop/start both exited0. Built app became Ready at localhost13100.
- acceptance_criteria: AC-1, AC-2
- limitations: Local captured mail proves only local flow. No cloud DB/credentials or existing volumes used.

### Existing local integration suites — in progress

- command: node --import tsx .recon/qa78/run.mjs suites; wrapper loads existing guarded localStackEnvironment and executes existing tests serially with --import tsx and --conditions=react-server where required.
- result: FAIL for notice suites; other suite results recorded at next checkpoint.
- observed: auth provider (7 PASS lines including summary) and auth HTTP (4) exited0. Notice provider exited1 at provider.ts:149: expected11 tables, actual12 including collection_health; all12 have RLS. Notice HTTP exited1 at http.ts:215: old status200/canRefresh expectation conflicts with deliberate 403/REFRESH_DISABLED route. Both cleaned owned fixtures. Provider failure reproduced once before continuing independent suites.
- follow_up: https://github.com/lgm645/aichive/issues/79 tracks the outdated assertions; no test/application changes in this task.
- limitations: PASS line counts include fixture cleanup and summary, and are not independent test-case counts. Neither notice suite is a full PASS.

### Browser observations — 2026-10-29 KST

- result: PASS for limited public observation; authenticated flows NOT_RUN.
- observed: CUA in-app browser displayed hosted /notices/all (11 registered sources, 50 items) and /qna (public question and answer count). Local /notices/all displayed generated fixture rows through the built app.
- limitations: Hosted deployment SHA is not established by these observations. No hosted mutation, login, signup, real proof review or browser feature-suite PASS is claimed.
