# Evidence #81: Manual notice collection

## Preflight — 2026-10-29 KST

- subject_commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17
- result: PASS
- observed: Local and remote main matched; worktree clean before creating feat/81-manual-notice-refresh. Prior #78 records remain on its pushed branch/PR80. Existing source, DB, Auth and workflow boundaries inspected; no hosted state changed.
- observed: Official PostgreSQL locking and Supabase RLS/function grant documentation read. Supabase changelog.md fetch rejected by web tool due unsupported text/markdown; no breaking change inferred from that failed read.
- limitations: Implementation and new runtime behavior NOT_RUN.

## Foundation milestone — base plus scoped uncommitted diff

- subject_commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17 plus #81 source/host admission, scoped driver, bounded fetch, hourly lifecycle and focused tests.
- check: node --import tsx --test --test-concurrency=1 tests/notices/manual-collection.test.ts tests/notices/collection-health.test.ts
- environment: Windows Node24.11.1; explicit PGlite memory; no DATABASE_URL or live requests.
- result: PASS; exit_code:0; seven tests passed.
- observed: Shared in-flight/recent source denial, old-token write refusal, preserved prior success, inherited notice-only role denial of Auth reads, host10s reservation, role/config/input/URL/body/retry limits passed.
- limitations: Memory SQL model only; actual cross-process PostgreSQL contention, web route/UI and full regression checks remain NOT_RUN.

## Route/UI milestone — 2026-10-29 KST

- subject_commit: 044737dda01305c33cdfdca0cc9becb7d5f255f0 plus scoped route/UI, final forward migration/hash, updated integration assertions and test stubs.
- environment: Windows Node24.11.1/npm11.6.2; explicit memory DB; isolated PostgreSQL on loopback for dedicated checks; synthetic upstream only.
- check: npm run verify with safe environment from WORKFLOW.
- result: PASS; exit_code:0; harness, typecheck,299 tests and Next production build passed.
- observed: Initial full run failed two VM dependency-stub tests after adding the new component; adding the explicit dependencies repaired the harness. No live school requests or hosted changes occurred.
- check: Actual local tests/notices/integration/manual-refresh.ts.
- result: FAIL; fixture cleanup fault (infinite timestamp serialized as Date); connection was explicitly stopped and four owned synthetic accounts recovered. A second attempt observed eight-connection single admission, immediate skip/real fetch after5s, changed-title persistence with preserved first_seen and failure preserving last success, then cleanup failed at the same timestamp binding. Test repair uses text input for timestamp cast and guarantees nested fixture cleanup. Final rerun pending.
- limitations: Final changed-source verify, complete actual SQL/HTTP/browser acceptance and independent review NOT_RUN at this milestone.

## Actual database, HTTP and browser observations

- subject_commit: a1ccde90f3d3ddd7aa61faa81480b87e15049d75 plus corrected new RPC volatility/hash and scoped integration-test repairs.
- environment: Owned fresh issue28 local Supabase,50 forward migrations plus bootstrap; generated accounts only; localhost13100 production build; all external first-list responses replaced with synthetic fixtures.
- check: manual-refresh.ts, provider.ts, manual-refresh-http.ts and existing http.ts using guarded child environments.
- result: PASS; each exit_code:0. Manual SQL4 groups, provider10, manual HTTP6 and legacy HTTP7 groups passed; owned fixture cleanup completed.
- observed: Eight actual PostgreSQL connections admitted exactly one source attempt. Immediate second account skipped without network; after5s collection updated content while preserving first_seen. Auth/subscription reads denied to writer. Account-scoped source RPC worked through real PostgREST after removing STABLE: require_account intentionally performs idempotent account checks and PostgREST correctly rejected its earlier read-only transaction (25006). Memory checks had not exposed that issue.
- observed: HTTP guest/origin/forged URL-owner/malformed/oversize/MIME denials made zero source requests; GET and page reads did not collect; own subscriptions stayed isolated; all11 known URLs/adapters persisted; partial and total failures retained notices and last successful observation. Initial HTTP cleanup double-serialized JSON; forcing text-to-jsonb input repaired it, and rerun passed.
- check: Supported Computer Use on local synthetic account: explicit button, visible saved notice, selected source/search/page retained, failed response with saved row and disabled five-second countdown.
- result: PASS. Screenshots kept outside Git: AICHIVE_5초_공지수집_성공.jpg and AICHIVE_5초_실패시_기존공지유지.jpg.
- check: Pinned CLI db advisors --local --type security --level warn; result: PASS; exit_code:0; observed "No issues found". No hosted project selected.
- limitations: Final subsequent Retry-After recheck and portable-runner source need final-build verification. Independent reviewer and hosted rollout remain NOT_RUN.

## Final source checkpoint eedc849

- subject_commit: eedc849ba9bd9e013726d95cd0dfac2317721583
- check: Safe npm run verify; npm run test:notices:local -- manual-refresh; separate manual-serve then manual-refresh-http, with AUTH_TEST_STACK=issue28-bdedc1f38d30 and AUTH_TEST_APP_ORIGIN=http://localhost:13100.
- result: PASS; exit_code:0 for full verify and both test suites;300 tests/build passed. Tracked server started successfully with a bounded synthetic preload. Actual SQL admission4 groups and manual HTTP6 groups passed with cleanup.
- observed: Late shared Retry-After recheck covered in memory; server-scoped queries and approved routes retained actual persistence. No hosted mutations or live scraping.
- check: Final full-range self-review versus origin/main, acceptance and forbidden boundaries.
- result: PASS for inspected boundaries; found and repaired ambiguous UI when a skipped shared attempt failed or health was missing. Six new focused UI tests observed PASS; final changed-source verify/browser still pending. No independent review is claimed.

## Final implementation verification — 2026-10-29 17:45 KST

- subject_commit: d2a8addc70a41890798ac138a8addcc5999dd6fa; subsequent diff is test-only cleanup (reset local runtime role to NOLOGIN/password NULL) and evidence/checkpoint documentation.
- environment: Windows Node24.11.1/npm11.6.2, safe PGlite memory; separate owned loopback Supabase and synthetic upstream app. No school request or hosted mutation.
- check: npm run verify in safe environment; result: PASS; exit_code:0. Harness/typecheck,306 tests and production build passed.
- check: Linux Harness quality CI on d2a8add; result: PASS. [Run40843350404](https://github.com/lgm645/aichive/actions/runs/40843350404) completed successfully, including npm ci/harness/typecheck/tests/build. Hosting's automatic Preview check passed; this does not activate the gated collector.
- check: Tracked manual-serve plus manual-refresh-http on final build; result: PASS;6 actual HTTP groups, successful cleanup. Actual manual-refresh SQL suite rerun after test cleanup change: PASS;4 groups, owned accounts removed.
- check: Final repeat Computer Use smoke; result: BLOCKED; tool explicitly returned "Local browser use is disabled in Work settings". No alternate local browser mechanism was used. Earlier local browser success/failure/countdown/filter evidence remains valid for its recorded source; final shared-failure/unknown UI changes passed six focused tests. Final-build visual repeat is NOT_RUN and not claimed.
- observed: The ignored long-running UI fixture helper exited with Windows process code3221226505 twice after preparing accounts; replacing its watcher did not resolve the process failure. Stopped retrying that helper, recovered only its four generated accounts, and confirmed zero remaining Auth users/profiles/notices. Owned synthetic app stopped; runtime role NOLOGIN, synthetic password absent; migration ledger51 preserved. No production accounts/data were involved.
- check: Full PR range and immutable migration manifest review; result: PASS. Existing49 migration bytes/hash entries, source configuration/adapters, Auth/Q&A code, dependency manifests, hosting/workflow settings unchanged. Only the new forward migration has a new hash.
- limitations: Independent fresh-context review NOT_RUN; PR stays Draft. Final PR-head CI is represented by GitHub checks after this evidence-only/test-cleanup checkpoint, not by the preceding source SHA. Human merge, hosted migration, separate secret/role provisioning, synchronized collector pin, manual enable/deployment and live school verification remain NOT_RUN and require their separate approval.
- check: Evidence-only checkpoint43985da harness validation; result: FAIL (unsupported checkpoint State wording). Replaced it with the canonical ready-for-review enum; this was a task-record formatting error, with no runtime source change.

## Acceptance evidence map

| Criterion | Observed evidence | Disposition |
| --- | --- | --- |
| AC-1 | Actual HTTP guest/origin/type/forged-owner/URL/oversize denial and scoped PostgREST selection | PASS |
| AC-2 | Eight PostgreSQL connections/one claim, five-second repeat, stale-write refusal, failure preserving prior success | PASS |
| AC-3 | Notice-only grants, exact URL/retry/body/deadline guards, shared host/Retry-After tests, local advisors | PASS |
| AC-4 | Earlier browser success/failure/countdown/filters, final shared failure/unavailable UI tests | PASS with final visual-repeat limitation above |
| AC-5 | Provider10 groups, legacy HTTP7 groups, manual HTTP6 groups; unchanged IDs/first_seen/hash manifest | PASS |
| AC-6 | Documented gated role/migration/pin/enable/recovery sequence; no operational changes | PASS for implementation; activation NOT_RUN |

## Approved rollout preflight and PR review — 2026-10-29

- authorization: User explicitly approved PR review followed by operating-site DB change, dedicated collector account and deployment in this conversation. The task addendum records the bounded scope.
- subject_commit: origin/main9b334c897ca1a22151c3c14489d8b26f41a64c17 to PR82 head66c23deec0c4f393b57c554106191502833f2bf8; later diff consists of scoped release documentation.
- check: Full-range review of route Auth/origin/body guards, server-derived selection, scoped driver/identity, exact fetch URLs/budgets/host backoff, SQL grants/RLS/lease claims/write fences, UI outcome states and relevant actual-test evidence.
- result: PASS for this executor's review; no unresolved release-blocking finding in inspected source. This is not an independent-review claim. User's requested review/merge authorization is explicit; any repository-required external review remains enforced by GitHub rather than bypassed.
- check: Hosted read-only preflight on exact AICHIVE project hxxlyxcgkioadpqzdgnj (aichive-demo, Seoul, ACTIVE_HEALTHY); result: PASS. Existing49 migrations through admin_operator,206 notices,11 active sources, no manual role/host table yet, zero active legacy collector sessions. notice_all not accessed.
- check: Repository collection settings/read-only status; result: PASS. Hourly enabled/policy-approved; old reviewed pin73cd9361da69c1f1c707b6d5053952279734967c; latest listed scheduled run40825297449 SUCCESS, no active run observed. Current PR head's required CI and Vercel Preview checks SUCCESS.
- limitations: No operational mutations at this preflight. Hosting access absent locally; Vercel plugin suggestion awaiting actual connection. Baseline security advisors include existing intentional public DTO SECURITY DEFINER and private deny-all RLS notices; compare post-change rather than altering unrelated authorization policies.

## Production activation receipt — 2026-10-29 KST

- reviewed_head: a409165138ecc8e2240aa5537fff44e520114ff9; final PR CI [40846053097](https://github.com/lgm645/aichive/actions/runs/40846053097) PASS. User explicitly authorized review/merge/DB/role/deploy. PR82 squash-merged to b58b94e71c144c07be74d83ade7fdb89220af289 at09:06:15UTC; [main CI40847016259](https://github.com/lgm645/aichive/actions/runs/40847016259) PASS. No protection bypass used.
- result: PASS for schema/configuration activation; authenticated live source acceptance is pending below, not inferred.
- database: Exact aichive-demo/hxxlyxcgkioadpqzdgnj. Paused hourly enable flag, confirmed zero collector sessions, retained affected function preimages/health observation and non-identifying before fingerprints. Applied reviewed new SQL hash d581e5cac7b3776cf77d88bc63078472a087c520709cd53dadcb62ee07174639. Provider generated ledger20261029090819; aligned only that newly created manual_notice_refresh row to canonical20261029072911. Old49 ledger entries/migrations untouched; total50, seven private host rows and lease column present.
- preservation: PASS. Existing206 notices and complete notice/account/profile/subscription/Q&A question/answer fingerprints matched immediately after migration. No raw private rows exported, proof/user data modified, source URL changed or notice_all project accessed.
- credential: Separate aichive_notice_manual LOGIN, SCRAM-SHA-256, INHERIT, connection limit12, one parent aichive_notice_collect_haksa, no superuser/BYPASSRLS/Auth SELECT/subscription SELECT. Server-side cryptographic random generation delivered directly to a production-only Vercel Sensitive variable; no plaintext file/command-line/Git/chat output. An initial client-runtime URL-construction error occurred before delivery; the undelivered role password was discarded and securely rotated before successful secret storage. Both environment writes confirmed, zero failures.
- rollout: Existing hourly pin changed to b58b94e, [read-only diagnostic40847568986](https://github.com/lgm645/aichive/actions/runs/40847568986) PASS (DB_READY/HOURLY_READONLY_DIAGNOSTIC_READY, no source requests). Re-enabled the existing approved hourly policy with the compatible pin. Manual flag true in Production only; original Auth URL/origin confirmed via individual environment lookup, unchanged. Bulk decrypt lookup returned encrypted content; not treated as a target mismatch or modified.
- deployment: dpl_HqaYwLTx1gu8r5VBZXxdi7u35ppk READY, reviewed SHA b58b94e, icn1. Existing aichive-eight.vercel.app/other project aliases assigned. Prior production dpl_3oF7zfEaS3W5YzFQJtLVUBR4RvNi retained for recovery; rollback first disables the manual flag and retains compatible collection/schema gates.
- live HTTP: PASS. https://aichive-eight.vercel.app/api/refresh returns200/canRefresh:true/private-no-store; guest valid POST401/unauthenticated; cross-origin POST403/forbidden; source feed200 with login CTA and valid source; health GET200 with expected source. These negative/read probes did not request authenticated collection.
- security advisors: Existing intentional public anonymous DTO warnings remain18, private deny-all RLS informational records53 and existing leaked-password warning unchanged. The new authenticated-only gated scope RPC increases the authenticated SECURITY DEFINER advisory77→78 as designed; no new anonymous manual endpoint finding. No unrelated policies were weakened to silence advisors.
- browser limitation: User confirmed enabled, but inventory, browser lookup and one runtime refresh all returned "Local browser use is disabled in Work settings". No native-browser/hidden-session workaround attempted. User was asked to click the existing authenticated source refresh once so its actual server-side result can be verified. No fake success/hosted synthetic user is claimed.

## First actual collection on compatible production code

- subject_commit: b58b94e71c144c07be74d83ade7fdb89220af289; Actions pin and web production both use this reviewed source.
- authorization/scope: One deliberate manual execution of the existing approved hourly workflow, diagnostics_only=false; same11 registered first-list pages, existing host spacing/retry limits. No automatic retry or source expansion.
- check: [Run40849185292](https://github.com/lgm645/aichive/actions/runs/40849185292); result: PASS; completed successfully. Summary09:24:57UTC: success,11/11 sources,11 new notices. All11 persisted health records have new success timestamps; this was actual school data, not fixtures.
- preservation: PASS. Notices grew206→217. Every original206 ID still exists with its exact first_seen_at. Account/profile/subscription/Q&A question/answer fingerprints remained unchanged. No synthetic account, private-row export or data reset.
- limitation: This proves real source access and shared collector persistence through the Actions role. It does not claim an authenticated web POST or real pooler connection using the separate Vercel runtime role; that remains awaiting the user's requested existing-session button click because the browser tool is still disabled. The anonymous/cross-origin denial and public web deployment checks remain PASS.
- recovery/checkpoint: Existing hourly enabled/policy-approved, pin b58b94e; web flag true on dpl_HqaYwLTx1gu8r5VBZXxdi7u35ppk. Credential remains only in Vercel Sensitive Production storage. PR83 preserves rollout documentation; do not mark the pending authenticated web observation complete without a real result.

## Authenticated production button acceptance — 2026-10-29 18:39 KST

- subject_commit: deployed runtime b58b94e71c144c07be74d83ade7fdb89220af289, dpl_HqaYwLTx1gu8r5VBZXxdi7u35ppk. Prior documentation head3f1f28d2a136902539695c5f869b5be93c090e0b CI [40849831502](https://github.com/lgm645/aichive/actions/runs/40849831502) PASS.
- trigger: User replied "눌렀음" to the requested real existing-session web refresh. No test identity or synthetic hosted account created.
- result: PASS for authenticated runtime/pooler → collection → persistence boundary. All11 source attempts started09:39:10.529–09:39:10.634UTC and completed successfully by09:39:25.949UTC. Actual aichive_notice_manual backend observed; no Actions run overlapped this event (last manual collector completed09:24). The deployed route's active-Auth/origin guards and exact runtime-role checks precede these owned/fenced writes.
- observed: see notice rows saved09:39:11.288UTC and success finalized09:39:11.359UTC. app_meta.last_refresh persisted09:39:25.959UTC after the final source. Eleven recent success records, zero failed/running records, all completed leases NULL. Current217 notices retained; the refreshed first pages introduced no further IDs.
- preservation: PASS. All original206 notice IDs and exact first_seen timestamps survived. Account/profile/subscription/Q&A question/answer fingerprints still match the pre-rollout baseline.
- public regression: PASS after the user's request: GET capability200/canRefresh:true/private-no-store, source feed/health200, guest POST401, cross-origin POST403.
- limitation: Actual authenticated HTTP status/visual response was not directly captured; the user performed the click and the live role/owned persistence/attempt-marker evidence establishes completion. Runtime-log query returned no entries and is not used as success evidence. Automated screenshots remain unavailable. No second production request was triggered to stress cooldown: the five-second function is present with the reviewed SQL, and actual eight-connection contention/after5s behavior already passed on the isolated PostgreSQL instance.
- disposition: The earlier authenticated-live blocker is resolved by this observed user-triggered production collection. No further account setup, deployment approval or code repair is required. Final follow-up PR83 contains documentation only; keep runtime collector pin b58b94e.
