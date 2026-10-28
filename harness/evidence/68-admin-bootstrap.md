# Evidence — Task #68

- Subject: base 08b388a85c48a967e1564ca63bc5a2b61bd804e4, before implementation.
- PASS: clean main preflight, actual origin/main SHA confirmed, dedicated branch created; pinned Node 24.11.1/npm 11.6.2 present.
- PASS: read-only, exactly two user-designated hosted accounts; both email-confirmed, active, profiled, unrestricted, zero current capabilities. No emails/IDs/proofs retained here.
- NOT_RUN: implementation checks, exact-head CI, independent review, hosted migration/grants, browser behavior and real proof handling.
- Limitation: initial sandboxed git fetch could not write the worktree's shared metadata; approved Git execution succeeded. Supabase CLI initially could not write its external telemetry file; retry must use the permitted runtime invocation or approved CLI execution.

## Implementation working-tree verification

- Subject: 1e80dbf7c00a73f6774a7b20801cb353f8389078 plus scoped administrator implementation diff (not yet committed when checked).
- PASS: focused memory/CLI/profile tests, 13 checks; registration rollback, state/expiry/role denial, fixed roster, replay cannot restore revoked grants, live denial, new grant versions, independent member verification, 180-day purge/90-day unlink, profile menu visibility and optional-rollout failure.
- PASS: actual isolated PostgreSQL 17 in a dedicated ephemeral synthetic container; forward schema failure/rollback/retry, concurrent initialization exactly one success, eight grants/two events, replay after revoke leaves zero grants, live denial, restore, anon/authenticated/service-role denial and concurrent withdrawal/restore refusal. Generated scratch database removed; no hosted mutation or scraping.
- FAIL (retained history): first full quality run passed harness/typecheck and 281/282 tests but old profile fixture lacked the new capability RPC. Fixed fixture plus graceful optional-admin rollout handling; focused regression PASS. Full rerun pending.
- FAIL (retained history): initial CLI integration used unsupported CJS top-level await; wrapped async entry points. Initial local connection was sandbox-denied. PostgreSQL test needed a reserved migration connection, cleanup of canonical notice roles' cluster CONNECT privileges and explicit PostgreSQL 17 SET ROLE permission for the synthetic operator; corrected before observed PASS.
- NOT_RUN: final full verify/exact-head CI, fresh-context independent review, hosted schema/grants, hosted/browser privileged behavior, daily retention activation and provider backup/restore verification.

## Code checkpoint 4af383da37b7c228566fd9b6802237d9cc2fd684

- PASS: pinned npm ci after sandbox installer failure; safe harness/typecheck; all **283 tests** passed on Windows with TEST_CONCURRENCY=1. First parallel rerun had an isolated test-file execution failure; serial reproduction passed without code changes. Raw output remains ignored, not tracked.
- PASS: Windows production build under approved normal execution. Initial sandbox build was denied Windows junction creation; the same safe memory configuration compiled/generated every route including /account/admin successfully.
- PASS: [GitHub Harness quality #195](https://github.com/lgm645/aichive/actions/runs/40658839072), exact code SHA: locked install, harness, types, all tests and build. Vercel preview status SUCCESS.
- PASS: full-range scope review: all 48 existing SQL/hash entries unchanged, one new forward migration, no dependency/lockfile/collector changes; tracked source contains neither designated email nor real account UUID.
- PASS: temporary synthetic PostgreSQL container label checked and container stopped/removed after scratch cleanup; hosted preflight has 48 existing migrations and no operator installation. Real account authority is unchanged.
- AUTHORIZED: human approved separate agent review, then fixes/merge/deployment/hosted SQL and exact two-account four-capability registration. No further release approval is outstanding for that scope.
- NOT_RUN: independent review outcome, actual release/grant, authenticated hosted browser flow, cleanup scheduler/backup configuration and real proof decisions. No production write is counted as a test.

## Independent review repair

- REVIEW_FAIL on initial code 4af383d: a revoke/restore receipt for the other roster slot retained a hash containing both account IDs after one account's 90-day withdrawal unlink. Original tests did not cover cross-slot hash linkage.
- Repair: before unlinking a roster slot, expire all outstanding identifying request hashes/receipts; permanent random used-operation markers remain. Add regression for a backup-target operation before primary withdrawal and require its hash/receipt removal and replay refusal.
- PASS on repair diff: six focused operator/migration tests, harness and typecheck. New SQL changes only the unshipped forward migration/hash; all 48 shipped predecessors remain unchanged.
- Independent reviewer separately found no additional actionable authorization/CLI/UI defect, confirmed only the four intended private operator procedures executable by the operator role, and reproduced 19 freshness/sanction/profile/migration checks; final exact repair SHA review remains pending.
- PASS: actual isolated PostgreSQL repair regression also clears the other-slot identifying hash; initial restarted-container attempt encountered 57P03 during the temporary Unix-socket init server, then TCP readiness and clean ephemeral rerun passed.
- REVIEW_FAIL on c3f5eab (same P2 retention boundary): a 90-day deadline crossed during a slow purge could unlink a roster slot using a later clock than the earlier hash decision. Repair captures one cutoff after the installation lock and uses it for every age predicate. A delayed-update crossing-boundary regression plus operator/canonical migration checks passes 7/7. Final reviewer disposition pending.

## Reviewed release and hosted schema

- REVIEW_PASS: independent fresh-context agent on **60bfede0901eb7badf533e2a03de2a2d0a493976** against original base. Both reproduced P2 findings resolved, independent deadline-crossing reproduction and 23 focused tests pass; no remaining actionable findings in authorization, CLI/UI, replay, lifecycle or scoped retention. Hosted/provider/browser and scheduled cleanup were outside the independent review.
- PASS: [exact repair CI #197](https://github.com/lgm645/aichive/actions/runs/40661986917) and Vercel preview. Actual isolated PostgreSQL rerun on final repaired SQL passes and its temporary container was removed.
- RELEASE_PASS: explicitly authorized hosted migration applied under version **20261028095203_admin_operator**, 49 total migrations. CLI draft filename was 20261028082426; the new repository filename/hash key is aligned to the actual ledger. SQL bytes are identical, SHA256 **2d7ea2e3220f2116e03c74e902936658f7ad77a5cf9f72cca1665477bf77c4d3**, independently read back from the hosted migration statement.
- PASS: hosted private tables all have RLS and deny anon SELECT and authenticated/service writes; all four operator procedures deny anon/authenticated/service execution and allow the NOLOGIN operator role. No account grants or audits exist yet; initialized=false. Role has no LOGIN, superuser, createrole or bypassrls.
- TOOL_FAILURE history: two apply requests expired with invalid requestState and a later orchestration context was reset. State reconciliation confirmed no schema/role/history changes before the successful migration call; no duplicate application or manual migration-ledger write occurred.
- Baseline security advisor warnings predate this task: intentionally gated SECURITY DEFINER RPCs, private RLS without direct policies, and [leaked-password protection disabled](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). No unrelated provider settings were changed. No claim of a globally clean advisor report.
- Pending: final filename/metadata checkpoint CI, merge/deployment, exact-account initialization/read-back, public guest route check. Daily audit cleanup/backup configuration and authenticated browser proof handling remain unverified.

## Activated release — main 9398253a3d59b00e379aa129cdf5eb1bbef092a5

- REVIEW_PASS continued at final PR head **f72a229536d34d96fda0b889111ab1772cb8c65b**: independent agent confirmed 100% SQL rename, hash key, all 48 predecessors and metadata only; canonical migration tests 3/3 PASS.
- PASS: [final PR CI #198](https://github.com/lgm645/aichive/actions/runs/40668006149) and Vercel preview; user-authorized PR #69 merged at **9398253a3d59b00e379aa129cdf5eb1bbef092a5**, actual Vercel production status SUCCESS. GitHub connector merge argument binding failed; CLI merge with exact-head guard succeeded and was confirmed through the connector.
- RELEASE_PASS: fresh exact-account eligibility/state preview then `apply_admin_operator` initialization, operation **c659fdaa-456a-4aca-86ce-f49751f189e3**. Nonpersonal receipt: primary changed_count=4, backup changed_count=4, replayed=false. The operator's subsequent separate hosted read-back confirmed initialized=true, both active, exactly four intended capabilities each and two initialization audit events. Student verification remains unverified for both; no verification/proof/subscription/Q&A data was used as a test fixture.
- PASS: schema cache reload sent. Anonymous HTTP GET `https://aichive-eight.vercel.app/account/admin` returns 200, administrator title and designated-account login prompt, without private role names. Web fetch could not access this URL; direct unauthenticated HTTP observed the response. This is not a signed-in browser claim.
- PASS: post-application security advisor introduces only the three intentionally default-denied private RLS tables and two authenticated, roster-gated SECURITY DEFINER reads. Anonymous-definer findings remain 18 with no new operator RPC. Existing leaked-password setting warning is unchanged; no global security-clean claim.
- Operational limits retained: no real proof read/decision, no user session impersonation, no hosted test writes or grant/revoke demonstration, no OTP/Hold/automatic recovery, no daily cleanup schedule/backup retention activation. The deployed administrator designation itself is complete.
- Post-merge CI history: main run #199 failed in the unchanged notice-probe test process with a Node/V8 WebAssembly ThreadIsolation fatal, rather than an application assertion. Final feature PR CI #198 had passed. Failed-job rerun requested; retain its actual result separately. No source/runtime change or hosted rollback is inferred from this runner failure.
