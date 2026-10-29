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

## Code release and public message smoke

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: exact PR head981f6bf8a136e11aa6f94e1de40b3dd17b60e8be; released main9b334c897ca1a22151c3c14489d8b26f41a64c17
- environment: GitHub pinned Node/memory CI; Vercel existing Production alias; anonymous public GET only
- check: Exact-head CI, code release identity and rendered error messages
- command: gh run watch 40807203580 --exit-status; gh pr merge 77 --squash --match-head-commit 981f6bf8a136e11aa6f94e1de40b3dd17b60e8be; git fetch origin; git diff --exit-code 981f6bf8a136e11aa6f94e1de40b3dd17b60e8be origin/main; GitHub commit status; two native fetch/Cheerio public signup message checks; gh run list --branch main --workflow ci.yml
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
- observed: Exact PR CI clean install/harness/types/full tests/build PASS. PR77 merged2026-10-29T02:44:13Z. Released tree equals tested head; Vercel ProductionSUCCESS. Public /signup?message=email_delivery_unavailable and /signup?message=email_rate_limited both returnedHTTP200, correct Korean status text and the existing POST signup form. Automatic main CI40808119413 separately observedSUCCESS for9b334c8. Mail sends0; no production signup POST or secret/data mutation.
- evidence: [PR77](https://github.com/lgm645/aichive/pull/77); [PR CI](https://github.com/lgm645/aichive/actions/runs/40807203580/job/123228884472); [main CI](https://github.com/lgm645/aichive/actions/runs/40808119413); [Production deployment](https://vercel.com/aaa124/aichive/3oF7zfEaS3W5YzFQJtLVUBR4RvNi)
- limitations: Public GET smoke establishes rendering, not actual failure occurrence or mail delivery. AC-5 remains BLOCKED until SMTP connection and one real user-owned confirmation are observed. Later task/evidence-only checkpoints are not additional app releases.

## Brevo setup progress

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: released main9b334c897ca1a22151c3c14489d8b26f41a64c17; external setup status only
- check: Explicit provider choice, user-performed registration and read-only sender/SMTP UI
- result: PASS for setup progress; BLOCKED for AC-5
- acceptance_criteria: [AC-4, AC-5]
- observed: User approved Brevo free and recipient-email/confirmation-link processing, then completed account creation/mail confirmation personally. Actual dashboard shows a verified sender and free300/day quota; first-message phone verification remains indicated. SMTP menu and Generate SMTP key control are available. No key was generated/revealed/copied, no phone/OTP entered and no email sent by the agent. Sender's private address is omitted from this record. A browser runtime reset changed browser IDs; recovery matched the same observed extension identity and reopened known settings, without switching user profiles.
- limitations: Account creation is not SMTP activation or inbox delivery. User credential entry/final save and actual confirmation remain pending. Handoff screenshots live outside Git and contain no credential value.

## Persisted SMTP, plan limits and school delivery

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: released main9b334c897ca1a22151c3c14489d8b26f41a64c17; operator-managed external configuration
- environment: Connected Brevo/Supabase browser, read-only pages opened separately from user credential-entry tabs
- check: Actual Transactional subscription, saved SMTP and Auth limits
- command: Read Brevo Home/Transactional usage popup and real-time summary; read Supabase Rate Limits; fresh SMTP page state (no changes)
- result: PASS for actual SMTP delivery/configuration and subscription inspection
- acceptance_criteria: [AC-4, AC-5]
- observed: TransactionalFree plan,299 emails remaining of300/day,0 paused. One school confirmation email recordedSent/Delivered; user independently reports the friend received and clicked it on mobile. Fresh Supabase SMTP page shows Toggle SMTP=1 and disabledSave (persisted). Actual limits: email30/hour, per-user60 seconds and signup/sign-in30requests/5minutes/IP. Numeric email limit was read from the visible screenshot after the AX value was redacted; no secret value was recovered. One DOM selector timed out during navigation; a fresh AX state then established the persisted switch. No configuration write, key read/rotation or new send occurred.
- evidence: [Brevo plan](https://app.brevo.com/transactional/email/real-time); [Free limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan); [Supabase limits](https://supabase.com/docs/guides/auth/rate-limits)
- limitations: Delivery does not prove successful app session creation or the human identity behind open/click tracking. The friend reached the login screen on mobile; their manual login was not observed. Free Gmail sender is replaced by a Brevo sending domain in actual logs; no private sender/recipient address or raw message is retained. Quotas are current observations, not guarantees of future traffic capacity.

## Owner-address missing-mail correlation

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: released main9b334c897ca1a22151c3c14489d8b26f41a64c17; no code/config mutation
- check: Read-only recent Auth audit events with user-authorized exact-address correlation
- command: connected query_logs over2026-10-29T03:57:00Z through04:28:00Z; aggregate error/action/domain query, then exact user-supplied address filter returning action/status/count only; inspect current official Auth signup implementation
- result: PASS for cause classification; existing-account login outcome pending
- acceptance_criteria: [AC-3, AC-4]
- observed: The user's reported school address correlates to3 user_repeated_signup events withHTTP200 and no new confirmation request. Official signup.go returns this action for an already confirmed account before mail sending, keeps its password unchanged and returns a sanitized response. This explains why repeated registration can show the generic accepted message without another email. Broader window contains one confirmation-request event, one school user_signedup event and7 invalid_credentials events; those failed logins are not attributed to a specific person. User was directed to existing-account login/recovery, not another signup. No mail/account/confirmation bypass was performed.
- evidence: [Official Auth signup implementation](https://github.com/supabase/auth/blob/master/internal/api/signup.go); [PKCE browser binding](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
- limitations: Private user address is intentionally omitted. The failed mobile session is not conclusively diagnosed; same-browser PKCE, expired/reused links and tracked links remain possible distinctions. No provider schema/user record was changed or read via SQL, and no raw logs were committed. Current published implementation supports interpreting the audit action; deployed internal version was not independently pinned.

## Owner recovery delivery and human-confirmed login

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: released main9b334c897ca1a22151c3c14489d8b26f41a64c17; no further runtime change
- environment: Read-only Supabase Auth log query, Brevo transactional status, direct user reports
- check: Actual owner recovery send/receipt, user-performed credential change and sign-in
- command: query_logs over2026-10-29T04:26:00Z through04:37:00Z selecting sanitized status/code/action counts; inspect Brevo existing recent activity; user manually locates the message, changes the password and signs in
- result: PASS
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
- observed: Auth user_recovery_requested/HTTP200 appeared once, with no corresponding SMTP/rate-limit error in the inspected window. Brevo recordedReset your passwordSent/Delivered to the user-identified school recipient at13:34 Asia/Seoul, with2 total deliveries and0 bounces in the current view. User first located the mail using a subject search, then explicitly reported that password change and AICHIVE login succeeded. Quota popup still displayed299 remaining and0 paused at inspection; UI usage counters and event totals were not assumed to be synchronously reconciled. No additional send, password/SMTP key entry, reset-link opening or provider setting change was performed by the agent.
- evidence: User replies: mail found; password changed and login succeeded. Existing provider event and saved SMTP observations above; [SMTP key expiry/inactivity policy](https://help.brevo.com/hc/en-us/articles/7959631848850-Create-and-manage-your-SMTP-keys).
- limitations: Human-confirmed password change/login, not an agent-operated live credential test. No mailbox content/token was read by the agent; folder placement is not established. Friend's mobile automatic login remains unobserved and does not become a new cross-device security guarantee. No claim of unlimited delivery or guaranteed inbox placement; plan/rate/key conditions remain in force.
