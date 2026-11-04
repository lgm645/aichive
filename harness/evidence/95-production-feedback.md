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

## Production migration and configuration

- recorded_at: 2026-11-04T21:46:03+09:00
- subject_commit: fcb0860872993daa371a9f2f38c1835078c8dde8
- environment: AICHIVE Supabase and Vercel Production
- check: Approved migration and server-side proof signer prerequisite
- command: Supabase apply_migration and list_migrations; Vercel environment-name inventory
- result: PASS
- exit_code: null
- acceptance_criteria: [AC-3, AC-4]
- observed: Production has the proof signer variable as a sensitive entry scoped only to Production. Supabase recorded 20261104124445_search_spacing.sql after applying reviewed SQL with SHA-256 6798155a6ab94ce07bc019fcdaf881d10e77932a09bfff725d7e561e31a83bc2.
- evidence: Migration inventory and [required CI for the reviewed SQL](https://github.com/lgm645/aichive/actions/runs/41829626125)
- limitations: Credential contents, actual proofs and mailbox delivery were not inspected.

## Released verification

- recorded_at: 2026-11-04T21:53:05+09:00
- subject_commit: 1d2a3519268a652e3bed5f76ede4d4fa6e650d37
- environment: AICHIVE Production, public HTTP and hosting release metadata
- check: CI, matching deployed Git commit, public search and signup, anonymous proof denial
- command: GitHub PR and Actions inspection, Vercel deployment lookup, public HTTP smoke
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-3, AC-4]
- observed: Required CI passed on ac13d1b0190f7ff263fef8b22da56d3d1ac8a5b5, whose Git tree matches the squash commit. Production deployment dpl_2egVfZcvj7eBn6J7ie2fc1Uog15A was ready on the canonical alias. Each public list returned the same selected entry for spaced and compact searches. Signup displayed email-only resend, and an anonymous synthetic proof path returned 403 without a redirect.
- evidence: [PR #96](https://github.com/lgm645/aichive/pull/96), [required CI](https://github.com/lgm645/aichive/actions/runs/41832143277), [Vercel deployment](https://vercel.com/aaa124/aichive/2egVfZcvj7eBn6J7ie2fc1Uog15A)
- limitations: The release smoke did not submit requests, send mail, or open any actual proof. The verified-member source request and authorized proof paths were covered by isolated fixtures.
