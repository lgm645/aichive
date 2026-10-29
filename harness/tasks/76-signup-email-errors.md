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

- State: complete
- Branch: fix/76-signup-email-errors
- Last remote checkpoint SHA: 0d71d87ae239d53628a02afbba69a825fddff04b (evidence-only feature checkpoint confirmed); released main9b334c897ca1a22151c3c14489d8b26f41a64c17
- Last verified commit SHA: 9b334c897ca1a22151c3c14489d8b26f41a64c17 (tree identical to exact PR head981f6bf; PR CI40807203580 and main CI40808119413 PASS; Production SUCCESS; two public message GETs PASS)
- Last completed milestone: SMTP saved by user and observedenabled; school signup and owner recovery emails bothDelivered. User located the recovery mail, personally changed the password and explicitly confirmed AICHIVE login success. Free plan/actual quotas and the confirmed-account repeat-signup cause are documented without private addresses/keys.
- Next exact action: None for the approved email-delivery/account-access fix. Preserve final evidence remotely; no more messages, credential operations, code changes or repeated test runs are required.
- Blockers: none for the approved outcome. Friend's cross-browser mobile automatic session was not reproduced and is not certified; current PKCE browser binding remains explicit.
- Checks still required: none for this scope. Future cross-device confirmation UX, sender-domain authentication, click-tracking policy or quota changes are separate work; no such changes were made here.

## Implementation discoveries

- 2026-10-29: Connected project inventory identifies aichive-demo=hxxlyxcgkioadpqzdgnj; notice_all is a distinct forbidden project. Live SMTP Settings shows Toggle SMTP=0 and Save disabled. Official Supabase docs restrict built-in delivery to project team addresses; a custom SMTP provider is required for ordinary recipients.
- 2026-10-29: 24-hour aggregate Auth logs exposed no signup-specific delivery error to correlate to the reported attempt. Do not claim a particular error code or spam rejection was observed. The actual SMTP state and known built-in restriction identify a configuration blocker; source inspection independently establishes misleading success.
- 2026-10-29: Actual URL Configuration already has Site URL=https://aichive-eight.vercel.app and both expected production confirmation/recovery redirect URLs. No URL change is needed for this diagnosis. Read-only inspection only.
- 2026-10-29: User explicitly selected Brevo free and approved its processing of recipients' email addresses/confirmation links. User completed signup/email verification. Actual Brevo UI shows a verified sender plus a warning requiring phone verification before first messages. No contacts imported, persistent credential generated/read, phone/OTP transmitted or message sent by the agent.
- 2026-10-29 later: Persisted custom SMTP is enabled by the user. Actual limits: BrevoTransactionalFree300/day,299 remaining,0 paused; Supabase email30/h, per-user60s, signup/sign-in30 requests/5min/IP. The actual school confirmation showsDelivered and the user reports receipt/click by a friend. Read-only inspection caused no mail sends or settings changes.
- 2026-10-29 later: A private exact-address log correlation returned only3 user_repeated_signup/HTTP200 events for the owner's reported school address. Current official Auth implementation emits that action when an already confirmed account signs up again, without sending new confirmation mail or replacing its password. Record no private address in Git. The public generic response remains intentionally non-enumerating.
- 2026-10-29 final: Recent Auth recovery request returnedHTTP200/user_recovery_requested. Brevo recorded the owner's Reset your password messageSent/Delivered at13:34 Asia/Seoul. User found that message and independently confirmed password change plus successful AICHIVE login. No secret or callback link was read/entered by the agent, and no authentication policy was bypassed.

Use the [workflow](../../docs/development/WORKFLOW.md).
