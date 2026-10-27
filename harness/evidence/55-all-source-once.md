# Evidence #55 — one-time all-source collector

## Preflight (read-only)
- recorded_at: 2026-10-27 KST
- base_commit: 350c04ed2f8842c12b7066cb1d261c09cd9da5f5
- result: PASS for inspection only
- remote main prior run: https://github.com/lgm645/aichive/actions/runs/40356320386 succeeded; 14 knu-haksa notices present and verified visible at https://aichive-eight.vercel.app/notices/all.
- Hosted baseline: 11 active public.notice_sources, 11 notice_private.collectors; existing dedicated role aichive_notice_collect_haksa LOGIN, connlimit=1, not superuser, not bypassrls, and seven Haksa-only policies; role expiry 2026-10-27T12:31:32Z. No credentials read or written. 2 existing Auth users and 8 subscriptions retained.
- User represented permission for all eleven source list metadata; independent written grant not checked. home.knu.ac.kr /HOME robots restrictions were previously observed. No access bypass is authorized.

## Implementation checkpoint
- branch: feat/55-all-source-once
- runtime changes: additive forward RLS policies for other ten source IDs; exact-URL/one-page/GET-only/no-redirect request guard; manual diagnostic-first batch workflow; focused negative tests.
- fixture tests: PASS on reviewed batch SQL at CI run #40422694030; version-name alignment commits are still awaiting final-head CI.
- Hosted SQL migration: PASS, Supabase migration ledger `20261026235840_notice_collect_batch`; 5 additive policies applied with unchanged original 7.
- Full-source live HTTP and collection: NOT_RUN.
- New public/UI rows beyond the original 14: NOT_RUN (no live source request yet).
- Independent reviewer: NOT_RUN.

## Outstanding verification
1. Current branch CI: npm run check:harness, npm run typecheck, npm test, npm run build; inspect failures and resolve.
2. Independent code review and regression/security checks, including source allowlist, role/permissions, first_seen_at, untrusted source content, no schedule, no auth/admin changes.
3. Hosted migration review and explicit apply, then role/permission baselines, AICHIVE row counts.
4. A single manual main/exact-SHA diagnostic first, then one intentional real batch. No automated re-runs. Verify source-by-source rows and actual deployed UI. Revoke temporary collector LOGIN/Secret after.

## Verified checkpoint — 2026-10-27 KST

- pre-Hosted code run: https://github.com/lgm645/aichive/actions/runs/40422694030 — PASS (harness, typecheck, all tests, build), code SHA `d7f34dedf3f52eca6a412f3111a88f9b115252d5`.
- Hosted application: Supabase `apply_migration` returned `success: true`; ledger reports `20261026235840_notice_collect_batch`.
- after Hosted application (read-only): twelve policies for `aichive_notice_collect_haksa` (the original seven and exactly five `aichive_batch_*`); 14 existing notices, 11 active sources; role connlimit 1, no inherited privileges or bypassrls, original password expiry 2026-10-27T12:31:32Z unchanged.
- repo SQL body unchanged during migration version alignment; its tracked filename, hash manifest key, and fixture test reference were changed to match the Hosted version. Final-head CI, independent review, deployment, diagnostic and one-shot network run remain NOT_RUN.
- external sites not requested. `notice_all`, Q&A, admin, users and legacy scrape.yml untouched.

## Independent read-only review — 2026-10-27 KST

- subject code SHA: `42b4e3ab1f10d35624a978dcaf9606ec53f40824`, final-head CI #40423933285 PASS.
- reviewer result: **FAIL AC-2 (Medium)**, `scripts/collect-all-once.ts`: omitted `COLLECTOR_DIAGNOSTIC_ONLY` in direct invocation unintentionally fell through to live collection; workflow default `true` was safe but core must fail closed.
- remediation implemented: changed runner to enter live mode only when `COLLECTOR_DIAGNOSTIC_ONLY === 'false'` at code commit `b7cf03264dafe0a67756808f2c3e323b84cb615e`; added omitted-env no-collection test at `54392d4a1741b49e64e0f6c8edbcd5e86417d980`.
- low operational caveat: manual new `workflow_dispatch` at same SHA can be intentionally invoked again; `GITHUB_RUN_ATTEMPT=1` blocks rerun of an existing run only. Collection upsert is idempotent; operator must dispatch just one live batch.
- revised-head CI and independent re-review: NOT_RUN pending new HEAD; no live requests or newly collected notices yet.

## Reconciled outcome — 2026-10-27 KST

The observations above describe their original checkpoints and retain their verdicts. The following later receipts supersede their pending-work statements without converting the original FAIL to PASS.

- PASS: final PR #56 head `a783acd58f5f344cbdd9b767a11a8b771e66d24f`, [CI 40425872635](https://github.com/lgm645/aichive/actions/runs/40425872635), submitted independent review PASS at 2026-10-27T00:29:17Z. The automated review summary was separately still running when inspected; it is not the independent review receipt.
- PASS: merged main `799c2d385cab57317c62e6e17ad1bd1164f4b859`, [main CI 40426743129](https://github.com/lgm645/aichive/actions/runs/40426743129).
- PASS: exact-main [diagnostic 40427336808](https://github.com/lgm645/aichive/actions/runs/40427336808), attempt 1, explicit diagnostic=true, DB_READY and COLLECTOR_BATCH_READONLY_DIAGNOSTIC_READY.
- PASS: same-main [live batch 40428811645](https://github.com/lgm645/aichive/actions/runs/40428811645), attempt 1, explicit diagnostic=false, DB_READY, 11/11 successes and 160 new rows; completed 2026-10-27 09:50:59 KST.
- PASS: Hosted aggregate and all eleven deployed source list counts agree at 174 total; current canonical-ID violations 0, first_seen-after-scraped violations 0. Two app accounts and eight subscriptions remain. No new collection was run for reconciliation.
- PASS: no active collector run/session before cleanup; guarded `ALTER ROLE aichive_notice_collect_haksa NOLOGIN PASSWORD NULL` completed. Reinspection confirms can_login=false and sessions=0. Existing Auth sessions were untouched.
- BLOCKED: temporary Secret deletion is authorized by the user but browser access is disabled in Work settings. The earlier automatic-approval usage-cap failure did not execute deletion. No available GitHub connector exposes deletion in this session. Secret absence is not claimed.
- NOT_RUN: authenticated personal-feed acceptance pending user-controlled test session. Full pre/post row-content preservation is NOT_VERIFIED because the required pre-run fingerprints were not captured; stable counts are not a substitute.
- Per-source counts, public observations, exact remaining cleanup and next release checks: [Evidence #57](57-release-readiness.md), [Task #57](../tasks/57-release-readiness.md).

## Later cleanup and read acceptance — 2026-10-27 KST

- **PASS**: GitHub Actions Secrets UI shows no repository Secrets and no environment Secrets; CLI `gh secret list --repo lgm645/aichive --json name` independently returns `[]`. The approved temporary Secret is absent; no value was retrieved. Earlier deletion blockers remain historical observations, not current state.
- **PASS**: legacy `.github/workflows/scrape.yml` state is `disabled_manually` in GitHub. No collector dispatch, new credential, account change or scheduler activation was performed for this reconciliation.
- **PASS (reads only)**: existing authenticated browser session renders personal terminal feed and existing subscription status on the demo. Login submission, subscription mutation and Q&A writes are **NOT_RUN**; the existing account remains member-unverified.
- Subject web main: `e7dd35e7d27ac48aba2e0c273eeee2e8aa66ec44`, main CI/Vercel status success. See Evidence #57 for the separate alias/build-identification limitation and deployed observations. Prior role shutdown and row-count receipts were not rerun or broadened.
