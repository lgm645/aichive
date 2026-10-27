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
