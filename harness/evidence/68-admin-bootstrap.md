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
