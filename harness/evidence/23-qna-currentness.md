# Issue #23 evidence

Observed results only; [Task](../tasks/23-qna-currentness.md) and [plan](../../docs/exec-plans/23-qna-currentness.md) own scope and approach.

```yaml
recorded_at: 2026-10-10T19:57:35+09:00
subject_commit: d8306ccb609614212acee66edbb424d240ebfd0a
environment: Windows; Node 24.11.1; npm 11.6.2; read-only repository/GitHub preflight; no database access
check: assigned baseline, Issue and remote state
command: git status --porcelain=v2 --untracked-files=all; git diff --stat; git diff --cached --stat; git branch --show-current; git rev-parse HEAD main origin/main; git branch --list --all; git ls-remote origin refs/heads/main refs/heads/feat/23-qna-currentness; authenticated GET issues/23, issues/23/comments, git/ref/heads/main, actions/runs filtered by main/full SHA, pulls filtered by assigned branch; node --version; npm --version
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: Local branch main; HEAD/local main/tracking main/actual remote main/GitHub main all equal assigned base. Worktree/index/untracked set clean. Issue OPEN with AC-1–AC-9; no policy comments; assigned branch absent locally/remotely and zero matching PRs. Exact main Harness quality push run completed SUCCESS. Runtime matches the pin.
evidence: https://github.com/lgm645/aichive/actions/runs/38045830130
limitations: Initial sandbox git network attempt failed; authorized read-only retry succeeded. gh unavailable, existing authenticated API helper used without printing credentials. Baseline CI is not D-09 feature evidence. No installs, feature tests or production access performed.
```

```yaml
recorded_at: 2026-10-10T19:57:35+09:00
subject_commit: d8306ccb609614212acee66edbb424d240ebfd0a plus Task/Evidence/ExecPlan documentation only
environment: Windows; canonical documents and prior D-11 implementation inspected; no database access
check: AC-4 public timestamp design gate
command: read AGENTS/WORKFLOW/SPEC/database/security/architecture/PROJECT_STATE/PLANS; read Issue #23 and prior Issue #21 Task/Evidence; inspect helpfulness service/events/state/read RPCs/native controls
result: BLOCKED
exit_code: null
acceptance_criteria: [AC-4]
observed: SPEC defines evaluation/change/cancel, exact private event times, public recent-per-status and first/recent change-report dates; neither SPEC nor Issue comments resolves whether recent-per-status dates include subsequently changed/cancelled evaluations. Two concrete alternatives and a T1/T2/T3 example are recorded in Task. Explicit human approval requested before implementing this behavior, as required by Issue AC-4 and the user's timestamp instruction.
evidence: https://github.com/lgm645/aichive/issues/23
limitations: Approval pending. Application/schema/test changes NOT_RUN. Executor completion, independent review, PR creation, merge, Issue closure and deployment NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T20:00:34+09:00
subject_commit: d8306ccb609614212acee66edbb424d240ebfd0a plus the three uncommitted Issue #23 Task/Evidence/ExecPlan files
environment: Windows; Node 24.11.1/npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; telemetry disabled
check: documentation-only checkpoint validation
command: npm run check:harness -- --fixtures; git diff --check; scoped rg filename-only private-key/GitHub/Supabase-secret pattern scan
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: Harness passed 12 task contracts, local links, filename and dependency boundaries; all 52 deterministic fixtures passed. Whitespace check clean; corrected scoped secret scan had no matches. Only the three requested Issue #23 documents are added.
limitations: Initial rg invocation treated a leading-dash pattern as an option; corrected explicit -e scan passed. No feature implementation, install/audit/full tests/types/build, live Supabase/HTTP/Edge or feature CI represented by this record. AC-4 approval remains pending.
```

```yaml
recorded_at: 2026-10-10T22:35:16+09:00
subject_commit: 1e50842b377ff6c60018751139a89625304fd92e plus approved SPEC/Task/ExecPlan/Evidence policy clarification
environment: Windows; existing assigned branch; scoped GitHub Issue API; no DB access
check: explicit B approval and canonical publication
command: git status --short --branch; git rev-parse HEAD main origin/main; git ls-remote origin refs/heads/main refs/heads/feat/23-qna-currentness; authenticated Issue #23 GET/PATCH/GET with exact body comparison
result: PASS
exit_code: 0
acceptance_criteria: [AC-4, AC-9]
observed: Human explicitly approved B and requested publication in all five authority/record surfaces. SPEC/Task/ExecPlan record active counts/max active-selection timestamps with zero-status NULL, independent historical min/max changed reports surviving switch/cancel, no new time for cancellation/no-op/replay, revision isolation and withdrawal preservation. Issue exact readback matches the approved replacement and remains OPEN. Existing local/remote checkpoint SHA and assigned base confirmed; no duplicate branch/Issue/PR created.
evidence: https://github.com/lgm645/aichive/issues/23
limitations: This resolves the earlier BLOCKED policy gate, not feature verification. Executor implementation/checks and independent review remain NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T22:53:20+09:00
subject_commit: 1ba9239d5f27fa3486239218ff4fc5affdcf86c3 plus scoped uncommitted SQL/service/DTO/native UI/test/runbook diff
environment: Windows; Node 24.11.1/npm 11.6.2; safe pglite memory:// and removed DATABASE_URL; TEST_CONCURRENCY=2; separately guarded loopback Supabase CLI 2.120.0/PostgreSQL 17.11
check: implementation milestone verification
command: npm ci --no-audit --no-fund; focused currentness/helpfulness/read/revision tests; npm run typecheck; npm run check:harness; npm run verify; npm audit --json; npm audit --omit=dev --json; node --import tsx guarded local startup/apply helper; npm run test:qna:currentness
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: Locked install added 80 packages. Seven D-09 memory tests passed; complete safe verify passed types/harness/fixtures/full tests/build. Both fresh audits reported zero vulnerabilities. Dedicated local ledger forward/repeat advanced 32→34 without reset. Actual provider suite passed ten groups: RPC/server eligibility and privacy, replay/ABA/concurrent transitions, all three states and exact B date/fallback/zero semantics, D-11 independence, no-op/typo/type/evidence revisions, both held edit/revoke/restriction/withdrawal orders, first-answer lock, exact PNG/JPEG retention and global 0/1/20/21/41/62 paging/navigation. Synthetic fixtures cleaned.
limitations: Initial focused run passed 24/25; new timestamp helper used reserved alias AT, corrected to selected_at before all seven D-09 tests and full verify passed. Provider helper subsequently tightened unexpected personal-state errors and authoritative comparison of all three counts; final rerun remains required. Scratch recovery, HTTP/Edge/mobile, adjacent live regressions, final scope/cleanup and exact code/final metadata CI remain pending. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:04:18+09:00
subject_commit: 13edf96e82de6ba1572c2b3662c2ac82587d1e52 plus integration-runner fixes; application and canonical SQL unchanged
environment: guarded loopback Supabase/PostgreSQL; production localhost:3100; installed disposable Edge 155.0.4283.45; pinned Node/npm
check: stricter runner failures and repairs
command: npm run test:qna:currentness:migrations; npm run test:qna:currentness:http; npm run test:qna:currentness:browser; npm run test:qna:currentness
result: FAIL
exit_code: 1
acceptance_criteria: [AC-3, AC-8, AC-9]
observed: Initial new runners incorrectly supplied D-09 value valid as legacy sort; application rejected it as invalid. Corrected to helpful. HTTP/Edge then retained the old 41-answer page-2 assumption when 62 answers place the oldest regular answer on page 4; corrected to page 4 and added D-09 unchanged-sort assertions. The stricter Lock observation initially saw no wait because SDK builders had not been awaited/dispatched; explicit then starts both actual requests before observation.
limitations: These were fixture/input/assertion failures, not accepted feature behavior. Subsequent complete successful reruns are recorded below. Scratch and generated fixtures/profile cleanup ran on failure too; no user DB reset.
```

```yaml
recorded_at: 2026-10-10T23:04:18+09:00
subject_commit: 13edf96e82de6ba1572c2b3662c2ac82587d1e52 plus four focused integration-runner fixes and Task/Evidence updates
environment: guarded loopback Supabase/PostgreSQL; production localhost:3100; disposable Edge 155.0.4283.45; pinned Node/npm
check: complete D-09 actual verification and visual inspection
command: npm run test:qna:currentness (final stricter run); npm run test:qna:currentness:migrations; npm run test:qna:currentness:http; npm run test:qna:currentness:browser; npm run typecheck; npm run check:harness -- --fixtures; node scoped boundary/hash checker; inspect six issue23 screenshots
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: Actual provider eleven groups passed, including all three authoritative counts, same/different selections/actors, observed pg_stat_activity Lock wait for held identical replay/rival choice, reviewer capability and service-role denial, current-only mutation and both edit/eligibility/withdrawal orders. Both 033/034 populated failure rollback/canonical retry/ledger repeat preserved 26 prior table snapshots and RPC definitions; pre/post-feature pg_dump/restore-forward preserved full D-09 events/state, B dates, D-11 and accepted original revision/evidence. HTTP five and Edge six groups passed exact options, native keyboard/pressed-state/stale feedback, B zero-date/report history, current/historical revisions and 62-answer pin/global D-11 sort/direct navigation including D-09 staying on page 4. Six mobile member/guest/history screenshots inspected with no clipping/overflow; readable current counts and separate preserved reports. Typecheck/harness and all 52 fixtures passed. Full 31-file range stayed within allowed scope; all 001–032 Git blobs/hash entries identical to assigned base and all 34 canonical hashes match; no secret-pattern/whitespace findings or dependency/runtime/CI/Auth/Verification/Notice implementation changes.
limitations: Adjacent regressions still running; final exact-code safe verification/cleanup/CI and final metadata-head CI remain pending. Live evidence is Windows/Edge/loopback; Linux CI is separate. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:16:56+09:00
subject_commit: 0626c75d9c2bdabda4d64234e4ebba926661a1fd
environment: GitHub Actions Linux runner; pinned Node/npm; workflow's explicit PGlite memory target
check: exact intermediate code CI
command: authenticated actions/runs/38058251156 and jobs reads with strict full-SHA comparison
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: Harness quality workflow_dispatch completed SUCCESS on exactly the subject SHA. Locked install, harness, types, all tests and production build steps each completed SUCCESS.
evidence: https://github.com/lgm645/aichive/actions/runs/38058251156
limitations: Three later focused answer-edit/test changes still need their own exact-code CI. Final metadata-head CI and remaining adjacent regressions/cleanup are pending. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:16:56+09:00
subject_commit: 0626c75d9c2bdabda4d64234e4ebba926661a1fd
environment: production localhost:3100; disposable Edge 155.0.4283.45; guarded synthetic Q&A fixtures
check: legacy Edge evidence wait failures and diagnosis
command: npm run test:qna:revisions:browser; npm run test:qna:browser; focused ignored diagnostic runner
result: FAIL
exit_code: 1
acceptance_criteria: [AC-8, AC-9]
observed: Each legacy suite timed out waiting for every lazy evidence image to load without visiting it. Revision diagnostic confirmed exactly three retained images with loading=lazy, zero initial widths and top positions 1247/2001/2755px. Actual scrolling made all three decode and the six revision groups pass. The basic Q&A guest image wait had the same off-screen assumption.
limitations: These failed attempts do not establish accepted behavior; corrected exact suite reruns are recorded below. All owned fixtures/profiles were cleaned on failure. Production lazy loading, historical bytes and SQL were unchanged.
```

```yaml
recorded_at: 2026-10-10T23:16:56+09:00
subject_commit: 0626c75d9c2bdabda4d64234e4ebba926661a1fd plus three focused answer-edit/legacy browser changes and checkpoint records
environment: guarded loopback Supabase/PostgreSQL; production localhost:3100; disposable Edge 155.0.4283.45
check: repaired exact legacy browser suites and scoped integrity
command: npm run test:qna:revisions:browser; npm run test:qna:provider; npm run test:qna:http; npm run test:qna:browser; node .recon/23-boundaries.mjs; npm run typecheck
result: PASS
exit_code: 0
acceptance_criteria: [AC-5, AC-6, AC-8, AC-9]
observed: Revision Edge six groups and basic Q&A Edge seven groups passed after native scrolling before image dimensions/decode checks. Basic provider seven and HTTP five groups passed, including unchanged first-answer lock, retained exact evidence, typed/self/multiple answers, RLS, refresh and withdrawal archive. Full 34-file range has allowed scope, unchanged dependencies/runtime/CI/Auth/Verification/Notice implementation, identical protected migration Git blobs/hash entries, canonical 34 hashes and no secret/whitespace findings. Typecheck passed.
limitations: Live app uses the earlier identical application tree except the new answer-edit explanatory text; rebuild and affected browser reruns remain required for the final code tree. Remaining Auth/Verification/Notice regressions and final verification/cleanup/CI pending. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:27:40+09:00
subject_commit: 0626c75d9c2bdabda4d64234e4ebba926661a1fd application tree plus the focused legacy Edge test fixes committed in b799be34983de8bcb16fcd9faa91e1d56472569a
environment: guarded loopback Supabase/PostgreSQL; production localhost:3100; disposable Edge 155.0.4283.45
check: complete requested adjacent live regressions
command: npm run test:qna:helpfulness; npm run test:qna:helpfulness:migrations; npm run test:qna:helpfulness:http; npm run test:qna:helpfulness:browser; npm run test:qna:acceptance; npm run test:qna:acceptance:http; npm run test:qna:acceptance:browser; npm run test:qna:acceptance:migrations; npm run test:qna:revisions; npm run test:qna:revisions:http; npm run test:qna:revisions:browser; npm run test:qna:provider; npm run test:qna:http; npm run test:qna:browser; npm run test:auth:local -- provider; npm run test:auth:local -- http; npm run test:auth:local -- browser; npm run test:verification:local; npm run test:auth:local -- proof-browser; npm run test:notices:local -- provider; npm run test:notices:local -- http; npm run test:notices:local -- browser
result: PASS
exit_code: 0
acceptance_criteria: [AC-5, AC-6, AC-7, AC-8, AC-9]
observed: All 22 distinct sequential entries passed after the two documented legacy browser repairs. D-10/D-11 counts, accepted original revision/evidence, first-answer lock, global helpful sorting, Q&A creation/edits/history, Auth email/PKCE/recovery/refresh/withdrawal, verification/reviewer/Storage expiry and Notices identifiers/links/first_seen/feed/defaults/390px/320px remained correct. Verification thirteen and proof-browser eight checks passed; Notice provider/HTTP/Edge ten/seven/eleven groups passed with fixture-only ingestion and zero external candidate fetches. Generated fixtures and existing Notice metadata were restored.
limitations: Adjacent runs used the previously built application, whose only later application diff is explanatory answer-edit text; final rebuilt affected HTTP/Edge suites are recorded separately below. SDK getSession advisory appeared during pre-existing refresh tests; application identity checks and actual forged/stale-cookie denial passed. No Auth/Verification/Notice implementation was modified; independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:27:40+09:00
subject_commit: b799be34983de8bcb16fcd9faa91e1d56472569a
environment: Windows; Node 24.11.1/npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; telemetry disabled; TEST_CONCURRENCY=2; owned app stopped before build
check: final exact-code complete safe verification
command: npm run verify; npm run check:harness -- --fixtures
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: Harness twelve task contracts and fifty-two deterministic fixtures passed. Typecheck passed; forty test files produced 147 PASS, zero FAIL/cancelled/skipped/todo. Production build compiled and generated every expected Q&A/Auth/Notice route. This is the final code tree, including all three focused answer-edit/legacy browser changes.
limitations: Memory tests are not actual PostgreSQL concurrency/provider evidence; those separate checks are recorded above. Locked npm ci and both fresh zero-vulnerability audits ran earlier with identical dependencies/lockfile; no dependency/runtime changes intervened. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:27:40+09:00
subject_commit: b799be34983de8bcb16fcd9faa91e1d56472569a
environment: final rebuilt production localhost:3100; guarded loopback Supabase; disposable Edge 155.0.4283.45
check: final exact-code affected production HTTP/Edge and visual QA
command: npm run test:qna:currentness:http; npm run test:qna:currentness:browser; npm run test:qna:revisions:browser; npm run test:qna:browser; inspect all six regenerated issue23 member/guest/history 390px/320px screenshots
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9]
observed: D-09 HTTP five/Edge six, revision Edge six and basic Q&A Edge seven groups passed on the final production build. Keyboard/native transitions, stale feedback, B active latest/zero-date/history distinction, fresh/no-op/old revisions, exact retained PNG/JPEG decode, acceptance and D-11 independence, 62-answer pin/global sort/direct navigation, revoked/restricted/withdrawn denial and public identity privacy passed. All six final screenshots were visually inspected: readable controls/text, zero-status recent dates absent, preserved changed-report dates separately labeled, inert stored script text and no horizontal overflow at both widths.
limitations: Actual browser coverage is installed disposable Edge on Windows, not every browser/device. Actual provider eleven-group and scratch recovery evidence uses identical canonical SQL/service code; only later explanatory UI text and legacy test mechanics changed. No production/upstream scraping or independent review.
```

```yaml
recorded_at: 2026-10-10T23:27:40+09:00
subject_commit: b799be34983de8bcb16fcd9faa91e1d56472569a
environment: GitHub Actions Linux; pinned runtime; safe workflow PGlite memory target
check: exact final code remote checkpoint and CI
command: scoped git commit/push; git rev-parse HEAD; git ls-remote origin refs/heads/feat/23-qna-currentness; strict SHA-checked actions run/jobs API reads
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: Actual local/remote branch SHA matched the complete subject SHA. Harness quality workflow_dispatch run 38059180581 completed SUCCESS on exactly that SHA; install, harness, typecheck, all tests and production build steps each completed SUCCESS. Full assigned-base range contains thirty-four allowed files and five remotely confirmed commits at this code checkpoint; protected migration bytes/hashes, secrets, whitespace, dependencies/runtime/CI and forbidden implementation scope checks passed.
evidence: https://github.com/lgm645/aichive/actions/runs/38059180581
limitations: A separate final record-only Task/Evidence/ExecPlan commit still needs its own exact HEAD CI after push. The code SHA remains the commit-specific executor verification subject. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:27:40+09:00
subject_commit: b799be34983de8bcb16fcd9faa91e1d56472569a
environment: dedicated loopback Supabase/PostgreSQL; generated fixtures only
check: final local ledger, immutable guards and safe shutdown
command: owned PID/command/3100 listener ownership confirmation and app stop; guarded read-only local ledger/fixture/trigger check; pinned Supabase CLI stop with default backups
result: PASS
exit_code: 0
acceptance_criteria: [AC-3, AC-5, AC-7, AC-9]
observed: Dedicated ledger exactly matches all thirty-four canonical migration versions. Generated Q&A/currentness/helpfulness/revision/provider/scratch fixtures are zero; all acceptance/helpfulness/currentness/question/answer history guards enabled. Owned app stopped; dedicated Supabase stop succeeded with default backups preserved. No database reset, restore-over-user-DB or broad cleanup mutation performed. Worktree was clean after code verification.
limitations: Existing development data/backups retained; generated ignored synthetic screenshots/helper logs are not committed. Final record-only metadata push/CI/remote clean snapshot follows this record. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T23:27:40+09:00
subject_commit: b799be34983de8bcb16fcd9faa91e1d56472569a plus final Task/Evidence/ExecPlan records only
environment: executor completion boundary
check: independent review and publication/release actions
command: none; explicit human STOP boundary
result: NOT_RUN
exit_code: null
acceptance_criteria: [AC-9]
observed: Task is ready-for-review with repository/Issue/base/verified-code/evidence/runbook inputs prepared. Independent review, PR creation, merge, Issue closure, branch deletion and deployment/production migration were not authorized and were not performed. No unresolved implementation failure or approval gate remains.
limitations: Before executor STOP, the forthcoming record-only commit must be pushed, its actual full SHA confirmed, its own exact CI observed SUCCESS and final clean/OPEN Issue/no-PR state checked. A commit cannot record its own resulting SHA; inspect actual branch HEAD and the separate full-SHA GitHub Actions run. Fresh-context independent review remains the next separately authorized stage.
```

```yaml
recorded_at: 2026-10-10T23:30:57+09:00
subject_commit: b799be34983de8bcb16fcd9faa91e1d56472569a plus final Task/Evidence/ExecPlan records only
environment: Windows; pinned runtime; safe memory target; owned local services stopped
check: final record-only checkpoint validation
command: npm run check:harness -- --fixtures; scoped full-range boundary/hash/secret checker; git diff --check; git diff --stat; git diff --name-only; git status --short --branch
result: PASS
exit_code: 0
acceptance_criteria: [AC-9]
observed: All twelve task contracts/local links and fifty-two fixtures passed. Full base range remains thirty-four allowed files; 001–032 Git bytes/hash entries and all thirty-four canonical checksums match, dependencies/runtime/CI and forbidden implementations unchanged, no secret/whitespace finding. Only the three final record files differ from the verified code SHA. No implementation or SQL changes follow the exact code CI.
limitations: This record cannot describe its own future Git SHA/CI as already observed. Final push/full-SHA CI and clean/OPEN Issue/no-PR snapshot are required after commit and before executor STOP; their authoritative results are attached to the actual remote HEAD in GitHub Actions. Independent review NOT_RUN.
```
