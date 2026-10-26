# Notice DB read-only probe

This operational follow-up to [Issue #36](https://github.com/lgm645/aichive/issues/36) is tracked in [Task #40](../../harness/tasks/40-notice-db-probe.md) and its [evidence](../../harness/evidence/40-notice-db-probe.md).

## Access boundary

The migration adds aichive_notice_probe as NOLOGIN, with no password, role memberships, administrator privileges, or BYPASSRLS. Defaults are read-only transactions, two connections, a 15-second statement timeout, 3-second lock timeout and 30-second idle transaction timeout. A default is not a substitute for grants: app-table writes are denied by privileges.

The role can inspect the columns required by db:check. Three SELECT policies expose only last_refresh metadata, active source IDs/state and collector registration IDs. Notices have no policy for the role, so existing row denial remains in effect while LIMIT 0 can check structure. No account/profile/subscription privileges are granted. Existing role policies are not altered.

The migration refuses unexpected RLS/policy baseline state and existing role conflicts. It never silently adopts an existing role. Existing migrations 001–044 and their checksum entries remain unchanged. The new entry records this access change.

These restrictions do not promise to disable all ordinary PostgreSQL catalog/temporary-object functionality. Session authentication and default settings must be verified again when LOGIN is separately authorized.

## Manual check workflow

[notice-db-check.yml](../../.github/workflows/notice-db-check.yml) has only workflow_dispatch, runs only on main and requires the exact approved 40-character main SHA. It does not activate or dispatch the existing scrape workflow.

The target guard fixes:
- Project hxxlyxcgkioadpqzdgnj / aichive-demo.
- Session pooler aws-0-ap-northeast-2.pooler.supabase.com:5432.
- Database postgres and pooler user aichive_notice_probe.hxxlyxcgkioadpqzdgnj.
- A separate Secret AICHIVE_NOTICE_PROBE_DATABASE_URL. The existing collector DATABASE_URL Secret is not used.
- No connection-string options or fragments; wrong targets/missing credentials fail with fixed codes before connection. Password delimiters such as @ must be percent-encoded: duplicate raw @ and backslashes are rejected so URL validation and the actual driver agree on a single host.

Dependency installation has no DB Secret and disables lifecycle scripts. The check step receives the credential only after installation. The job runs npm run db:check, never db:init or scrape. An import of collection code is not a call to the collection entry point; tests verify zero runScrape calls.

The current driver uses TLS ssl:require and prepare:false; do not describe this as verified certificate/hostname validation. The readiness result proves its SELECT contract, not write privileges, eligible source counts, upstream policy compliance or parser health. Offline tests separately assert the expected 11 active registrations.

## Separate operational gates

1. Review this Draft PR and its exact-head CI. Merge requires separate human approval.
2. Confirm the approved target, applied migration/NOLOGIN role, unchanged data and the existing scrape workflow still disabled.
3. Only after separate approval, provision LOGIN/password securely and register the probe Secret. Do not paste credentials or connection URLs into chat, Issues, logs or SQL artifacts.
4. Only after execution approval, dispatch once on the exact approved main SHA. Missing setup is a hard failure; do not auto-retry or broaden privileges.
5. Record safe result/exit/closure and stop. Actual collection requires different write privileges and a separate policy/access review.

GitHub requires the manual workflow file on the default branch before dispatch. Reference: [GitHub manual workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow). Connection-mode guidance: [Supabase Postgres connections](https://supabase.com/docs/guides/database/connecting-to-postgres).

## Rollback and migration history

[notice-probe-rollback.sql](../../db/operations/notice-probe-rollback.sql) removes only the three policies, explicit grants and probe role. It requires separate operator approval, target confirmation and closed probe sessions. It contains no CASCADE or user-data operations. Memory tests verify atomic failure/retry and preservation through rollback.

If rollback is used after recorded deployment, record it as a new forward rollback migration; do not delete or rewrite the existing deployment ledger. A later re-enable requires a separately reviewed new migration. Do not run this helper in normal CI or development startup.
