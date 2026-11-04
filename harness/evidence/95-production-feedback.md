# Evidence for task #95

- recorded_at: 2026-11-04T21:20:00+09:00
- subject_commit: 53697e025e0cbaa5900f7c78e8500a7bc02dfc68 (production baseline)
- environment: Hosted AICHIVE Auth and Vercel Production, read-only configuration and aggregate logs
- check: Reported signup throttle and missing proof signer prerequisite
- command: Supabase Auth logs aggregate, Authentication SMTP and Rate Limits dashboard, Vercel environment-name inventory
- result: PASS
- exit_code: null
- acceptance_criteria: [AC-1, AC-3]
- observed: Brevo SMTP enabled, 30 email sends per hour, 60 seconds per recipient, 429 with the recipient cooldown at 20:27 KST. Vercel Production lacked the server-only Storage key required by the proof route.
- evidence: Sanitized categories and configuration names only
- limitations: Original mailbox delivery and actual proof reads were not checked.

## Focused regression checks

- recorded_at: 2026-11-04T21:26:00+09:00
- subject_commit: 53697e025e0cbaa5900f7c78e8500a7bc02dfc68 plus #95 implementation diff
- environment: Windows, Node v24.11.1, npm 11.6.2, in-memory PGlite and synthetic Auth/Storage clients
- check: Signup/resend forms and action, proof route, source requests, notice feed, Q&A search
- command: node --import tsx --test --test-concurrency=2 tests/auth/recovery-form.test.ts tests/auth/signup.test.ts tests/auth/verification-storage.test.ts tests/notices/requests.test.ts tests/notices/feed.test.ts tests/qna/read.test.ts
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
- observed: 18 focused tests passed. A subsequent 3-test proof run also passed, including the added assertion for 403 without creating the signer, 503 on signer failure, and 302 for an authorized request.
- evidence: Focused Node test summaries
- limitations: Uses provider fixtures and synthetic data. Production inbox delivery and live proof reads are separate checks.
