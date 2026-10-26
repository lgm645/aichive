# Evidence #40: Read-only notice DB probe

Base: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1.
Task: [contract](../tasks/40-notice-db-probe.md).
Implementation checkpoint: 04dee13ade6c893cf1014291eb3eda0d5b550d6a, pushed with matching remote SHA. [Draft PR41](https://github.com/lgm645/aichive/pull/41) carries the final metadata-head CI receipt.

| Check | Result | Scope |
|---|---|---|
| Base/tree/worktree | PASS | Clean branch from verified main; prior recovery tree preserved |
| Hosted preflight | PASS | aichive-demo healthy; probe role absent; four target tables RLS on/policies zero |
| Collector operational state | PASS | Existing scrape workflow disabled_manually |
| Preparatory offline evidence | PASS | 16 role/readiness + 12 guard checks; no network attempts; pre-implementation evidence only |
| Runtime/install | PASS | Node 24.11.1/npm 11.6.2; npm ci --ignore-scripts --no-audit --no-fund |
| Harness / Typecheck | PASS | 19 contracts, 52 dependency fixtures; tsc no errors |
| Focused probe/canonical regression | PASS | 7/7 tests: permissions, atomicity/retry/rollback, readiness/CLI, target/workflow guards and existing migration/restore behavior |
| Original 001–044 SQL/hash entries | PASS | No existing entries changed; one new checksum appended |
| Hosted approved migration | PASS | 20261025160139_notice_db_probe, total ledger entries 45 |
| Hosted role/policy catalog | PASS | NOLOGIN/no admin/BYPASSRLS; zero memberships; exactly three SELECT policies; settings as specified |
| Hosted privilege check | PASS | No target-table writes or account/profile/subscription/Auth-user SELECT grants |
| Hosted data preservation | PASS | Nine areas' counts/fingerprints match; Auth users 2, accounts 2, subscriptions 8, sessions 0 |
| Hosted SET LOCAL ROLE | BLOCKED | Management connection returned 42501 permission denied; no membership/privilege workaround |
| Full quality / final-head CI | NOT_RUN | PR41 CI118 was in progress at this record update; final metadata-head receipt belongs on the PR |
| Fresh-context independent review | NOT_RUN | Pending; no independent approval claimed |
| Credentials / pooler / dispatch / collection | NOT_RUN | Not authorized |
| Merge | NOT_RUN | Draft handoff only |

## Behavior and limitations

Local checks describe the implementation tree before its first checkpoint. The pushed SHA/CI receipt belongs on the PR. Actual readiness and denied-access behavior passed in memory with sockets/HTTP blocked; this is not hosted pooler authentication evidence.

Hosted verification used catalog/privilege SELECTs and count/fingerprint comparisons through the existing management connection. Its attempt to SET LOCAL ROLE was denied. The role remains NOLOGIN; actual login/connection checks require separate setup/approval. No membership workaround was applied.

Security advisors report INFO for notices with RLS/no policy (intentional default-deny), WARN categories for anonymous/authenticated SECURITY DEFINER RPCs and leaked-password protection. This task adds no functions and changes no Auth settings. Those broader categories were not remediated; this is not an all-project security clearance.

The CLI generated version 20261025155521; the authorized MCP application recorded 20261025160139. The local file/hash entry was aligned to the observed hosted version, then focused/canonical tests passed again (7/7). Existing 44 versions remain unchanged.

Temporary tools, raw logs, connection URLs, credential values and fingerprints are not committed. Existing collection workflow remains disabled_manually. No actual source/notice_all/Auth request or user-data mutation occurred.

Hosted migration SQL and the committed migration match after identical CRLF/trailing-whitespace normalization. The deployed role/policies are already present; do not reapply raw SQL after merge. Use recorded migration history. The first commit attempt was not executed because automatic approval review hit a usage limit; after the user's continue instruction, review succeeded and the checkpoint was pushed.

## Independent F-01 follow-up

At b667140147fd4a570b2d261f6c39585f8cde47c9, CI120 passed but fresh-context review found one P2: duplicate raw @ in userinfo lets WHATWG and postgres resolve different hosts. A new regression failed before the correction (PROBE_TARGET_VALIDATED instead of PROBE_TARGET_INVALID).

The workflow now rejects ambiguous raw delimiters before parsing. Regression cases include duplicate @, raw backslash and a correctly percent-encoded @/comma password; admitted cases are checked against the actual postgres driver's host/port/user/database options without connecting. No application driver, DB role or policy changed. Corrected-head CI and independent re-review receipts belong on PR41.

Nonblocking review limitation: missing source/collector policy yields zero eligible IDs but db:check may still succeed. AC-3 now explicitly distinguishes metadata-policy failure from the separate policy/count checks already described by the operations guide.
