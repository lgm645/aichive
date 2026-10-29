# Evidence #76: Signup mail diagnosis and failure handling

## Read-only diagnosis

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: 9e4d3dba8549e2d75350ee0b11be3f788a42526e
- environment: Windows; Node24.11.1/npm11.6.2; connected aichive-demo read-only logs/advisors and dashboard
- check: Current base, provider state, delivery constraints and signup result handling
- command: git status/fetch/ls-remote; inspect signup/emailInput/action/messages; connected project inventory, read-only aggregate auth_logs and security/performance advisors; actual dashboard /auth/smtp; current Supabase changelog/SMTP/error documentation
- result: PASS
- exit_code: 0 for completed repository checks; connector/browser reads have no shell exit code
- acceptance_criteria: [AC-1, AC-2, AC-4]
- observed: Clean repository; remote main9e4d3db. Source accepts school/non-school syntax; signup ignores non-5xx errors. Actual aichive-demo custom SMTP toggleOFF. Current official documentation limits built-in SMTP to project team recipients. User confirmed no separate SMTP service is prepared. No account/secret/database mutation or real mail send occurred.
- evidence: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp); [Auth errors](https://supabase.com/docs/guides/auth/debugging/error-codes); actual connected dashboard state.
- limitations: Last24h aggregate auth_logs had no signup-specific error to correlate to the user's request; neither an exact delivery error nor school spam filtering is asserted. Advisor warnings concern existing DB/Auth policies, not proof of this email cause; no unrelated policies were changed. A stale browser tab after a user-reply boundary was not retried as a live settings change. Code correction alone cannot enable general SMTP delivery.

## Focused implementation verification

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: 9e4d3dba8549e2d75350ee0b11be3f788a42526e plus the explicit uncommitted #76 diff
- environment: Windows; Node24.11.1/npm11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; NEXT_TELEMETRY_DISABLED=1
- check: Signup/session focused regressions and typecheck
- command: node --import tsx --test tests/auth/signup.test.ts tests/auth/session.test.ts; npm run typecheck
- result: PASS
- exit_code: 0 for both
- acceptance_criteria: [AC-1, AC-2, AC-3]
- observed: 9 tests passed with0 failures/skips. Three email domains preserve the same callback/no privilege metadata; actual POST body/form/flow/error mapper/303 composition with a synthetic provider covers13 error cases plus rejected transport. Known duplicate and fresh responses use the same generic destination. Private cache headers remain; no private diagnostic reaches responses; each request invokes signup once. Existing verified/withdrawn/login/recovery/confirmation/replay/member separation tests also pass. Typecheck exited0.
- limitations: Provider responses are synthetic; no hosted signup/mailbox operation, browser login, SMTP handshake or real recipient delivery is established. Full local suite/build deliberately omitted in favor of required PR CI. AC-5 remains BLOCKED pending the user's provider/sender setup.

## Scope review and callback configuration

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: same base plus the bounded #76 diff
- check: Full diff/call-path review, final harness and actual callback URL state
- command: git diff --check; npm run check:harness; inspect all eight scoped paths; read-only actual dashboard URL Configuration
- result: PASS
- exit_code: 0 for local commands
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
- observed: Harness35 contracts/52 dependency fixtures and diff whitespace check passed. Only signup logic/error codes/messages, focused tests and documentation changed. Actual Site URL and production confirm/recovery allowlist match the deployed origin, so no callback configuration edit is indicated. Existing PKCE, generic existing-address responses, ownership/student gates, SQL, dependencies and production settings remain unchanged.
- limitations: Scoped self-review, not an independent reviewer claim. AC-4 setup documentation is prepared; AC-5 remains externally blocked. No real address, token or raw log is committed.
