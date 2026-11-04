# Task #95: Production feedback fixes

## Contract

- Issue: https://github.com/lgm645/aichive/issues/95
- Product requirement/decision: Correct four reported defects in existing service flows.
- Outcome: Visitors can find spacing variants, members can submit a source URL without its scheme, signup users can request another confirmation email, and reviewers receive usable private proof links once the configured signer is available.
- Base commit: 53697e025e0cbaa5900f7c78e8500a7bc02dfc68
- Dependencies: Existing Brevo SMTP and Supabase Auth, Storage, and read RPCs. Production proof signing needs a server-only key.
- Allowed modification areas: Account signup and proof read UI/routes, proof signer config, source request UI/service, notice and Q&A read SQL, focused tests, task and operating documentation.
- Forbidden modification areas: Historical SQL, account records or real proofs for verification, auth/provider limits, role grants, bucket visibility, scraping and notice identifiers.
- Non-goals: Provider replacement, search ranking redesign, changing proof retention or approval rules.
- Acceptance criteria:
  - AC-1: Signup blocks duplicate submission in flight and offers an explicit email-only confirmation resend with same-origin, PKCE, safe messaging, and provider rate limits.
  - AC-2: A bare source-request hostname with optional path and query is saved as HTTPS and uses existing URL validation and duplicate detection.
  - AC-3: The private proof route rechecks reviewer and proof state before signing, distinguishes access denial from signing failure, and renders authorized image/PDF links. Production must have the signing credential before live proof access can be restored.
  - AC-4: Both notice feeds and Q&A search match spacing variants before filtering the page while retaining sort, permissions, and existing search matches.
- Required verification: Targeted Node tests with synthetic provider and in-memory PGlite, required PR CI, then read-only public smoke after approved release.
- Approval boundaries: Human merge and deployment authorization; production signing credential entry stays in the hosting dashboard.
- ExecPlan: docs/exec-plans/95-production-feedback.md
- Evidence: ../evidence/95-production-feedback.md

## Checkpoint

- State: implementing
- Branch: fix/95-production-feedback
- Last remote checkpoint SHA: none
- Last verified commit SHA: none
- Last completed milestone: Implemented the four fixes and passed focused memory/provider fixture tests.
- Next exact action: Open PR and review required CI, then provision the proof signer and coordinate release.
- Blockers: Production proof signing key absent. Original message delivery status has not been established.
- Checks still required: PR CI, review, release verification.

## Implementation discoveries

- Auth logs show a signup 429 with the per-recipient cooldown message at 20:27 KST. Custom SMTP is enabled and uses Brevo. Project limit is 30 emails per hour and per-recipient interval is 60 seconds.
- The deployed app has neither a dedicated proof signing key nor the legacy server key. The original route turned every signer failure into a 403.
- The browser blocks bare source URLs before POST. The server also requires an HTTP(S) URL.
- Existing search performs a literal title substring in notices and token-prefix matching in Q&A.
