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
- fixture tests: NOT_RUN until observed CI; only source inspection and static validation complete.
- Hosted SQL migration: NOT_RUN.
- Full-source live HTTP and collection: NOT_RUN.
- New public/UI rows beyond the original 14: NOT_RUN.
- Independent reviewer: NOT_RUN.

## Outstanding verification
1. Current branch CI: npm run check:harness, npm run typecheck, npm test, npm run build; inspect failures and resolve.
2. Independent code review and regression/security checks, including source allowlist, role/permissions, first_seen_at, untrusted source content, no schedule, no auth/admin changes.
3. Hosted migration review and explicit apply, then role/permission baselines, AICHIVE row counts.
4. A single manual main/exact-SHA diagnostic first, then one intentional real batch. No automated re-runs. Verify source-by-source rows and actual deployed UI. Revoke temporary collector LOGIN/Secret after.
