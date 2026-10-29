# Task #76: Honest signup email errors and SMTP setup

## Contract

- Issue: https://github.com/lgm645/aichive/issues/76
- Product requirement/decision: User-approved 2026-10-29 school-email delivery diagnosis/fix; [D-02](../../docs/product/SPEC.md) and [Auth ADR](../../docs/decisions/0002-auth-account-profile-foundation.md): any valid email, ownership confirmation required, membership verification separate.
- Outcome: Signup never reports success for known delivery/rate/input/service failures; duplicates retain a non-enumerating response. Identify the actual hosted delivery blocker and prepare an operator-controlled SMTP connection without bypassing email verification.
- Base commit: 9e4d3dba8549e2d75350ee0b11be3f788a42526e
- Dependencies: Existing Supabase Auth/SSR/PKCE and user-supplied external SMTP service/sender for actual delivery.
- Allowed modification areas: src/auth/flows.ts signup only; src/auth/public.ts error codes; src/app/auth/messages.ts signup messages; src/app/(auth)/signup/page.tsx help text if needed; focused tests/auth/signup.test.ts; docs/development/AUTH_EMAIL.md; docs/PROJECT_STATE.md capability/limitation; this Task/Evidence. Read-only diagnostics of the existing aichive-demo Auth configuration/logs are authorized; existing service code correction may be merged/deployed under the user's service-fix request.
- Forbidden modification areas: Schema/SQL/RLS/permissions, credentials, real accounts or role changes, membership/ownership gates, PKCE/callback/recovery policy, SMTP/provider secrets, notice_all, dependency/workflow changes, unrelated UI. No project Auth configuration writes or external email/real signup tests without the necessary sender and explicit operator setup.
- Non-goals: Turning off email confirmation; automatic student verification by email domain; creating mail-provider accounts/accepting terms/buying a domain; claiming inbox delivery from a mocked test or app deployment.
- Acceptance criteria:
  - AC-1: Valid knu.ac.kr, mail.knu.ac.kr and non-school addresses reach the same signup provider/redirect path without added authority metadata.
  - AC-2: Delivery rejection, 429 throttling, input/password errors, 5xx, unknown errors and transport failure yield safe appropriate errors; they cannot redirect to signup_sent or expose provider diagnostics.
  - AC-3: Existing-address errors remain indistinguishable from the existing generic accepted response; no account existence or privileged state is disclosed.
  - AC-4: Actual SMTP state and evidence limits are recorded; a concrete, secret-safe setup procedure and minimal one-mail confirmation check distinguish code release from actual delivery restoration.
  - AC-5: Full delivery restoration requires a configured approved external sender and a user-observed confirmation email; leave this criterion explicitly BLOCKED if the user has no provider/sender configured.
- Required verification: Node24.11.1, DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, NEXT_TELEMETRY_DISABLED=1. Minimal local signup/session tests, typecheck, harness/diff scope; existing mandatory exact-head PR CI supplies clean install/full tests/build once. Public signup message rendering can be checked with GET only after release. No repeated live mail sends or private-account mutations.
- Approval boundaries: User confirmed no existing SMTP service on2026-10-29. New service registration/terms/payment/domain selection or secret entry requires user action; do not fabricate credentials or weaken Auth. Complete the code correction and setup instructions before final handoff.
- ExecPlan: none; bounded signup error handling plus external setup handoff.
- Evidence: ../evidence/76-signup-email-errors.md

## Checkpoint

- State: implementing
- Branch: fix/76-signup-email-errors
- Last remote checkpoint SHA: none; base main9e4d3dba8549e2d75350ee0b11be3f788a42526e fetched and confirmed
- Last verified commit SHA: 9e4d3dba8549e2d75350ee0b11be3f788a42526e plus the explicitly scoped uncommitted #76 diff (9 focused tests/typecheck/harness PASS); exact-head CI pending
- Last completed milestone: Signup now maps safe provider failures instead of false success; generic duplicate responses preserved. Nine focused tests, types and harness35/52 passed. Scoped self-review confirms no callback/permission/schema/dependency/settings change; concrete SMTP setup runbook prepared.
- Next exact action: Commit/push the eight allowed files, create PR and confirm exact-head mandatory CI; release the bounded code fix and inspect public error-message GETs. Preserve SMTP setup as a separate user handoff.
- Blockers: AC-5 actual delivery needs user-owned SMTP service/sender; all independent code work can proceed.
- Checks still required: Focused local checks, exact-head CI, code release and public GET message smoke; operator SMTP setup and one user-confirmed email remain separate.

## Implementation discoveries

- 2026-10-29: Connected project inventory identifies aichive-demo=hxxlyxcgkioadpqzdgnj; notice_all is a distinct forbidden project. Live SMTP Settings shows Toggle SMTP=0 and Save disabled. Official Supabase docs restrict built-in delivery to project team addresses; a custom SMTP provider is required for ordinary recipients.
- 2026-10-29: 24-hour aggregate Auth logs exposed no signup-specific delivery error to correlate to the reported attempt. Do not claim a particular error code or spam rejection was observed. The actual SMTP state and known built-in restriction identify a configuration blocker; source inspection independently establishes misleading success.
- 2026-10-29: Actual URL Configuration already has Site URL=https://aichive-eight.vercel.app and both expected production confirmation/recovery redirect URLs. No URL change is needed for this diagnosis. Read-only inspection only.

Use the [workflow](../../docs/development/WORKFLOW.md).
