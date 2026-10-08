# Evidence #13: Q&A Knowledge Archive

Authority: [Task](../tasks/13-qna-archive.md). Approach: [ExecPlan](../../docs/exec-plans/13-qna-archive.md). Evidence is observed against a commit or explicitly identified pending diff; no production or real scraping.

## M0 merged baseline

```yaml
recorded_at: 2026-10-08T20:39:50+09:00
subject_commit: 60e5dfbf5143f7485a9e694db704214319904f94
environment: Windows PowerShell; Node 24.11.1; npm 11.6.2; read-only Git/GitHub inspection
check: merged baseline and Issue/branch preflight
command: git fetch origin --prune; git switch main; git pull --ff-only origin main; rev-parse/status/diff --cached/ls-remote; GitHub PR/Issue/ref/actions/open-issues REST
result: PASS
exit_code: 0
acceptance_criteria: [AC-8]
observed: local main/origin main/actual GitHub main all equal subject. Worktree/index/untracked empty before changes. PR 12 merged at subject; Issue 11 closed completed; old remote verification branch absent. Main Harness quality run 37769316866 success with exact subject. No open Issue existed; created Issue 13 then pushed feat/13-qna-archive from subject. Runtime matches pins.
evidence: https://github.com/lgm645/aichive/actions/runs/37769316866
limitations: Connector access returned 404/422; existing Git credential accessed REST without printing credentials. Initial sandbox fetch denied Git metadata; approved escalation succeeded. Main scraper schedule failures predate this task; scraping not run. Implementation/local/provider/browser checks still NOT_RUN.
```

M1-M8 checks remain NOT_RUN until recorded below. Independent review and production deployment are outside this executor's authorized stopping point.

## M1 archive foundation

recorded_at: 2026-10-08T20:46:03+09:00
subject_commit: 388d7631ca46fa5323d330e542126b2e31a5d341 plus pending 014/schema test/hash manifest diff
result: PASS
check: pinned clean install and archive schema/model checks
command: npm ci --no-audit --no-fund; node --import tsx --test tests/qna/schema.test.ts; focused Auth migration/authorization/withdrawal regression
observed: npm ci installed 80 locked packages, exit 0. Three new schema tests passed: stable FK/provider-unlink preservation, zero raw client grants and accidental-grant RLS denial, normalized plain text/control denial, historical nickname reservation. Existing focused regression results recorded after completion. No schema/runtime migration executes in a request; 001-013 unchanged.
limitations: Memory model uses synthetic Auth/Storage; actual Supabase/CLI/browser still NOT_RUN at this milestone.
Focused Auth regression: PASS, 10 tests/3 files, 0 failed/skipped, exit 0; initial harness format failure fixed before M0 checkpoint and 7 contracts/52 fixtures passed.

## M2 public reads

recorded_at: 2026-10-08T20:52:02+09:00
subject_commit: f824fa69c8b287c8b266b87287762285d4a478f5 plus pending 015/read DTO/validation/read tests/hash diff
result: PASS
check: explicit DTO boundary and database search/pagination
command: node --import tsx --test tests/qna/read.test.ts
observed: Two tests passed, exit 0. Actual memory PostgreSQL queries returned 43 Korean fixtures as 20/20/3 disjoint deterministic tied-timestamp pages; category+search page returned the expected one remaining row. Korean composed/decomposed word-prefix/AND search passed; punctuation/injection-like/no-result inputs returned none. Detail answer page bounded 20 of 21, ownership boolean derived, no private IDs/PII returned, withdrawal/revoke preserve creation-time attribution. Public DTO strips extra mocked fields. GIN simple-config search and category/latest/FK indexes exist.
limitations: Prefix matching of PostgreSQL simple tokens, not Korean morphology/arbitrary substring/semantic search. Live provider/browser still NOT_RUN.

## M3 verified question creation

recorded_at: 2026-10-08T20:56:52+09:00
subject_commit: e9c179814518a32e74d0f23a63f8c1a0e867b5a5 plus pending 016/Auth community/question service/request/tests/hash diff
result: PASS
check: actual memory DB writer matrix, strict service/current identity and bounded request validation
command: node --import tsx --test tests/qna/write.test.ts
observed: Three tests passed, exit 0. Guest/unconfirmed/unverified/revoked/restricted/withdrawn and unverified admin denied by DB. Verified normalized create succeeds, wrong/oversized/empty/control/category inputs deny, extra identity overload absent, rate window denied fourth rapid question and allowed after aged local window. Service checked provider getUser and current backend access; client Auth metadata never authorizes; unknown author/cohort/time fields rejected. Bounded decoder rejects duplicates/unknown fields/invalid percent UTF-8/JSON/oversize; composed Korean/emoji safe plain text preserved.
limitations: Service/DB foundation only; actual Next route/UI/provider/browser acceptance remains M6/M7. Technical limits configurable in protected settings; not account restrictions or content count limits.

## M4 typed multi-answer/evidence foundation

recorded_at: 2026-10-08T21:04:09+09:00
subject_commit: 4a412416fd9b71d24c7304a1dadc0f1202e675d3 plus pending 017/answer service/evidence adapter/form/tests/hash diff
result: PASS
check: multi-answer and official evidence model/security boundary
command: node --import tsx --test --test-concurrency=1 tests/qna/answers.test.ts tests/qna/write.test.ts; focused schema/read/migration regression; npm run typecheck
observed: Six answer/question/request tests passed, exit 0. Multiple same-user/self answers and experience period accepted. Wrong parent/type/missing or other-user evidence denied. Unpublished random image slot unreadable; attached official evidence readable as guest, while direct upload/update/delete denied. Attached slot cannot be abandoned/reused. Server validates PNG/JPEG MIME/magic/5 MiB and never accepts client path/author; compensation deletes only a successfully abandoned unpublished slot, preserving a racing attachment. Required source description/experience period enforced in DB and service. Platform adapter depends only on platform policy/config; feature imports flow toward platform.
limitations: Magic/type/size checks are not a full image parser. Actual decoded browser image and live Storage/RPC concurrency remain M7; no arbitrary PDF/SVG/HTML attachments.

## M5 archive regression and early actual provider integration

recorded_at: 2026-10-08T21:15:18+09:00
subject_commit: f985b9551bfcddb215b5f788ad9f326573caf1ac plus pending archive tests/guarded provider fixture/runner/package script diff
result: PASS
environment: dedicated loopback Supabase CLI 2.120.0, Linux Docker, PostgreSQL 17.11/Auth/PostgREST/private Storage; synthetic example.invalid identities only
command: node --import tsx --test tests/qna/archive.test.ts; guarded pinnedCli start/migration up --local twice with ledger comparison; npm run test:qna:provider; npm run typecheck
observed: Two archive memory tests passed; typecheck passed. Actual canonical ledger advanced 13 to 17, four newly applied forwards, repeat applied zero and ledger exactly unchanged. Actual provider suite passed 7 groups, exit 0: confirmed users, guest/unverified/admin and metadata/identity forgery denial; multi/self typed answers and real official PNG/source publication; linked public image read and direct Storage mutation/unlinked read/sign/public denial; actual raw role grants/RLS/RPC paths/no-delete and private DTO checks; Korean composed/decomposed/prefix/AND/no-result/category/disjoint deterministic pages; 12 concurrent answer RPCs yielded 10 distinct rows and exactly 2 rate denials; restriction and real reviewer revoke RPC denied future writes while preserving history; actual withdrawal/stale JWT, provider deletion and repeated service cleanup preserved stable author FK and all published old/new nickname reservations. Fixture cleanup passed, only generated rows/objects/accounts removed.
limitations: Verification-approved application for revoke is a synthetic valid DB fixture; the actual reviewer revoke RPC performs the transition. Provider suite does not establish UI/rendered XSS or scratch rollback/recovery; those remain M6/M7. Initial ignored startup helper had a CJS top-level-await compile failure before any operation; async entrypoint repair then startup/apply/repeat passed. Memory/early live checks apply to the explicitly pending test diff; final exact-head CI remains required.

## M6 UI and production build

recorded_at: 2026-10-08T21:32:25+09:00
subject_commit: 4cedf272f8dda4ab9d55b1f31c199174c9c15e4d plus pending Q&A UI/actions/image route/static nav/proxy and browser/HTTP runner diff
result: PASS
command: npm run typecheck; npm run check:harness; safe npm run build
observed: Typecheck and harness passed (7 contracts/52 fixtures). Production Next.js 16.3.8 build passed, five new Q&A routes dynamic. List/search/category/page, verified new question, typed answer/preview, detail/public image and explicit login/verification/revoke/restriction/withdrawal UX are connected to real services. Plain text React output, required/length validation, same-origin/current backend writes and private/no-store scoped proxy use existing Auth conventions. Public notice/RSS/refresh behavior is untouched except a static Q&A navigation link.
limitations: First sandboxed build failed due Windows Turbopack junction ACL (os error 5); the same safe memory DB build under approved escalation passed. Actual browser/HTTP runner results and final full verification recorded in M7/M8, not implied by build.

## M7 production browser, HTTP and recovery

recorded_at: 2026-10-08T21:47:45+09:00
subject_commit: b5e91c6057dd4553df66231afd587c6f6969bb88 plus pending exact Q&A login return-path/redirect test, browser diagnostics, HTTP redirect assertion, scratch recovery runner and runbook diff
environment: Node 24.11.1/npm 11.6.2; production Next.js 16.3.8 on localhost:3100; actual installed Edg/154.0.4258.62 with generated profiles; dedicated local Supabase/PostgreSQL 17.11
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7]
command: safe npm run build; npm run test:qna:browser; npm run test:qna:http; npm run test:auth:local -- migrations; npm run test:verification:local; npm run test:auth:local -- provider/http/browser; npm run typecheck; node --import tsx --test tests/qna/redirect.test.ts
observed: Q&A browser passed six groups: guest/unverified read and verification CTA; A's question/self-answer/own marker/logout; B's experience and official answers with decoded local preview, real multipart PNG and public decoded evidence; three answers retained; actual Korean prefix+category native search with 20/3 pagination and no results; real reviewer revoke then actual browser POST denial; native withdrawal with stale-cookie context preserving public attribution/content; 390px viewport without horizontal overflow. Stored script/event/malformed HTML/javascript-like/Markdown/Unicode fixtures remained literal inert text, with no fixture account/Auth IDs/emails in rendered HTML. Q&A HTTP passed four groups, including real login return path, private/no-store, forged/duplicate/unknown/cross-origin/invalid UTF-8/oversize/JSON denial, binary PNG/nosniff, proxy refresh rotation and stale withdrawal POST denial. New redirect test passed one case covering exact allowed Q&A paths and open-redirect denial; typecheck and rebuilt production passed.
observed_recovery: Expanded actual scratch runner passed nine groups, including deliberate 014 transaction failure (schema/version/reservation trigger rolled back), canonical retry/repeat and 013 pg_dump/pg_restore then all 014-017. Every pre-existing notice, stable account/profile/nickname/archive/membership/restriction/cleanup/application/audit/proof deadline/retry field and effective grant/RLS snapshot was preserved. Both migrated/recovered DBs had 17 ledger entries, six new RLS tables with zero anon/auth raw CRUD grants and a private evidence bucket. All generated scratch DBs/temp files were removed; populated local stack was never reset/restored.
observed_regressions: Existing Auth provider seven groups, HTTP four groups, Auth/verification browser eight groups and Member Verification thirteen groups passed. These include signup/mail/PKCE/replay/recovery/actual email expiry, nickname collision and stale withdrawal; real proof Storage policy/signed expiry, reviewer decisions/revoke, retention/worker concurrency. Q&A fixture cleanup passed after each suite; no production or scraping.
repair_history: First Q&A browser attempt timed out; safe diagnostics on second identified that existing login allowlist discarded /qna and returned to /account/profile. Narrow exact /qna, /qna/new and UUID detail allowlist plus meaningful open-redirect regression fixed it; rebuilt browser and HTTP passed. First two expanded scratch recovery attempts failed on a test comparison that included different generated database table_catalog names; actual data/rollback matched. Comparing explicit effective grant fields repaired the harness; complete recovery then passed. No canonical/applied migration was rewritten.
limitations: Browser uses synthetic fixtures, not human review. Korean search is simple-token prefix/AND, not morphology/substring. The Q&A lifecycle fixture's approved application is synthetic but revoke/withdrawal use real authorized operations. HTTP runner inspects/ages only cached test token expiry to force actual provider refresh; application authorization uses trusted getUser/current DB state. Unlinked private evidence after a process crash needs later operational cleanup, documented in runbook. Independent review and exact final-head CI remain NOT_RUN until M8 records them.

## M8 complete code candidate

recorded_at: 2026-10-08T21:55:34+09:00
subject_commit: ce0021a1c3253145ae4c01a61129234df1266250
environment: Windows PowerShell; Node 24.11.1/npm 11.6.2; explicit PGlite memory, notice DATABASE_URL removed, telemetry disabled, TEST_CONCURRENCY=1; owned Next/Supabase stopped
check: clean install, current audits and every required ordinary check
command: npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; git diff --check origin/main...HEAD; git diff --check
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: Clean locked install added 80 packages; no dependency/lockfile change. Full and production audits each returned zero info/low/moderate/high/critical vulnerabilities (exit 0). All 74 tests in 25 discovered files passed, zero failed/cancelled/skipped/todo; 14 are new Q&A cases. Typecheck and production Next.js 16.3.8 build passed. Harness passed seven contracts and all 52 dependency fixtures. Both complete base-to-head and working whitespace checks passed. This rerun includes existing notices/feed/date/cooldown/Auth/verification memory regressions, without real scraping. Q&A content/answer/slot/historical reservation/image and generated scratch database counts were all zero after actual integration cleanup. Owned production server stopped; pinned Supabase stop succeeded with backups preserved, without reset.

check: complete-range executor security inspection
result: PASS
observed: Inspected the entire origin/main...subject range, contract acceptance/forbidden areas, all new schema/RPC/Storage/request/service/DTO/UI boundaries and narrow Auth/nav/proxy composition. Six new private tables use RLS with zero anon/auth raw CRUD grants; internal functions are not client entry points, public reads have explicit EXECUTE, writes require authenticated current DB gate. Every new SECURITY DEFINER pins empty search_path and qualified objects; no caller-supplied identity/role/path/timestamp or dynamic SQL resource name. Trusted getUser/current confirmed lifecycle/member/restriction/profile checks and account locks cover direct RPC and server requests; admin alone cannot elevate. Plain React text, strict bounded/normalized input and DTO whitelists expose no provider/account/PII fields; actual browser/HTTP negatives corroborate inspection. Official evidence is restricted PNG/JPEG, immutable random object identity, private until linked, with direct client mutation denied and private/no-store/nosniff app delivery. Stable RESTRICT author FKs, snapshot attribution and historical nickname guard preserve revoke/withdrawal/provider cleanup; clients have no update/delete grant or edit/delete RPC. Search/order/FK indexes, bounded deterministic pages and one grouped list-count query meet performance bounds. Immutable SPEC, notice paths, old migrations 001-013, verification policy/config and dependency lockfile have no diff. Added-diff secret-content scan checked six credential patterns with zero findings; manually inspected tracked changes and harness filenames, with no generated environment/credentials/profile/image/full logs committed. This is executor inspection, not fresh-context independent review.
limitations: The bounded public create/read slice implements all Task criteria; editing/revisions/deletion UX/other interactions remain separate work. Korean prefix-token semantics, partial MIME/magic validation and possible private orphan evidence after process failure are documented, not hidden claims. Independent review/PR/merge/Issue closure/deployment are NOT_RUN by explicit user stopping rule; there is no environment/product blocker.

check: exact implementation code HEAD CI
command: existing Harness quality ci.yml workflow_dispatch for feat/13-qna-archive; GitHub run and job/step results read via authenticated REST without printing credentials
result: PASS
exit_code: 0
observed: Run 37780065873 completed SUCCESS on exact subject_commit. Checkout/setup/clean install/harness/typecheck/all tests/build job and every step succeeded on ubuntu-latest with safe memory DB, no provider services, production secrets or scraping. Local/tracking/actual remote matched subject after M7 push, ahead/behind 0/0 and worktree/index/untracked empty before this metadata update.
evidence: https://github.com/lgm645/aichive/actions/runs/37780065873

Finalization: This record is a Task/Evidence/ExecPlan-only metadata checkpoint after the tested code SHA. Its own resulting SHA cannot be recorded inside itself. Exact final metadata HEAD CI, local/tracking/actual GitHub remote equality, ahead/behind 0/0 and final clean state must be confirmed before stopping and recorded in the Issue #13 final checkpoint comment and branch Actions. No code/migration/dependency changes are permitted between this verified subject and that final metadata HEAD without re-verifying affected criteria. Next exact action after those confirmations: **fresh-context independent review of Q&A Knowledge Archive Issue**.
