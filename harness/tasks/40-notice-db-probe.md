# Task #40: Read-only notice DB probe

## Contract

- Issue: https://github.com/lgm645/aichive/issues/40
- Product requirement/decision: User-approved operational follow-up to #36, limited to the disabled probe role, three SELECT policies and a manual check workflow.
- Outcome: A narrowly scoped NOLOGIN role and reviewable manual-only readiness workflow, without enabling collection or provisioning credentials.
- Base commit: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1
- Dependencies: Existing migrations 001–044, current db:check, Node 24.11.1/npm 11.6.2; no dependency changes.
- Allowed modification areas: .github/workflows/notice-db-check.yml; one CLI-generated supabase/migrations/*_notice_db_probe.sql; tests/auth/migration-hashes.json (append new hash only); tests/scraper/notice-probe.test.ts; db/operations/notice-probe-rollback.sql; docs/development/NOTICE_DB_PROBE.md; this Task and matching Evidence. Hosted aichive-demo only: aichive_notice_probe NOLOGIN role/grants/settings and three role-specific SELECT policies.
- Forbidden modification areas: Existing migration SQL 001–044 and their hash entries; src/**; existing workflows; Auth/data changes; notice_all; Issue32/PR35; dependencies and lockfile; passwords, Secrets and Dashboard settings.
- Non-goals: LOGIN/password provisioning, Secret/variable registration, pooler connection, dispatch, real collection, DB writes to app data, RLS bypass, workflow activation or merge.
- Acceptance criteria:
  - AC-1: Role is NOLOGIN/no password/no admin/BYPASSRLS; column SELECT only. Existing account/profile/subscription data and policies stay unchanged.
  - AC-2: Exactly three SELECT policies expose last_refresh, active source IDs and collector registrations. Notices rows remain default-denied; no application writes or private account/subscription reads.
  - AC-3: Existing readiness functions pass offline with these privileges. Missing last_refresh metadata policy fails safely; source/collector policy presence and eligible counts are checked separately because db:check alone does not prove them. Migration failure/retry and rollback preserve baseline data/access.
  - AC-4: Manual main-only workflow checks an exact approved SHA and fixed project/role/host/5432/postgres target before db:check. No scraping/initialization steps or automatic triggers.
  - AC-5: Safe errors contain no connection string or secret; installation receives no DB credential. A separate future AICHIVE_NOTICE_PROBE_DATABASE_URL Secret is the only credential reference.
  - AC-6: Hosted application, if successful, has read-only catalog/data-preservation verification. No actual credential login or pooler/Actions check is claimed.
  - AC-7: Original 44 migration hashes preserved, focused tests and required safe quality checks pass, branch pushed with matching SHA and Draft PR attached; no merge.
- Required verification: npm ci; DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL empty NEXT_TELEMETRY_DISABLED=1; focused node --import tsx --test tests/scraper/notice-probe.test.ts; check:harness/typecheck/full tests/build through exact-head CI; scoped local checks and read-only hosted verification.
- Approval boundaries: User approved the role/three policies and Issue/Draft PR preparation on 2026-10-26 KST. Credentials, real connection, dispatch, collection and merge require separate authorization. No automatic broadening of role privileges.
- ExecPlan: none
- Evidence: ../evidence/40-notice-db-probe.md

## Checkpoint

- State: implementing
- Branch: chore/40-notice-db-probe
- Last remote checkpoint SHA: b667140147fd4a570b2d261f6c39585f8cde47c9 (Draft PR41; CI120 passed, independent review found F-01)
- Last verified commit SHA: b667140147fd4a570b2d261f6c39585f8cde47c9 (CI120 full quality PASS; not review-clean: F-01 parser mismatch)
- Last completed milestone: Probe/canonical tests 7/7, Harness and Typecheck PASS; approved NOLOGIN role/policies applied as migration 20261025160139; catalog verification and nine-area preservation PASS.
- Next exact action: Push F-01 raw-userinfo guard and driver-parser regression; obtain independent re-review and exact-head CI. Leave human approval/credentials/dispatch gates deferred while MVP work continues.
- Blockers: Hosted SET LOCAL ROLE is denied by the management connection; do not add membership to bypass it. Credentials/pooler/dispatch/merge remain outside scope.
- Checks still required: Final metadata-head CI receipt on PR41 and independent review before any ready/merge decision. This checkpoint cannot contain its own future SHA; PR head/receipt is authoritative.

## Implementation discoveries

- 2026-10-26: RLS denies default access on four collector tables. LIMIT 0 readiness does not need a notices policy, so only three policies are required.
- 2026-10-26: Repository DATABASE_URL Secret was absent in name metadata. Existing scrape workflow is disabled_manually and must remain so.
- 2026-10-26: User confirmed Session pooler Host aws-0-ap-northeast-2.pooler.supabase.com. It is fixed in the new workflow; no repository variable registration is necessary.
- 2026-10-26: The canonical migration test requires a matching hash entry for every migration; append only the new entry. Existing 44 checksums remain unchanged.
- 2026-10-26: Hosted ledger assigned 20261025160139_notice_db_probe; the local CLI-generated file was aligned to that observed version. The role stays NOLOGIN; hosted authentication remains NOT_RUN.
- 2026-10-26: Independent F-01/P2 reproduced a WHATWG last-@ versus postgres first-@/multi-host mismatch. Reject raw duplicate @ and backslashes before URL parsing; test admitted percent-encoded userinfo against the actual driver options without connecting.
