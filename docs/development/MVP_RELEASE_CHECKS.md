# MVP release checks and next work

[Current main capabilities](../PROJECT_STATE.md) · [Task #57](../../harness/tasks/57-release-readiness.md) · [Observed evidence](../../harness/evidence/57-release-readiness.md)

This checklist does not establish that an unchecked journey works. The public demo and isolated `aichive-demo` database are separate from `notice_all`. Preserve existing accounts, sessions, subscriptions and notices. Never rerun collection merely to regenerate evidence.

## 1. Close the one-time collection operation

- Reconcile exact-main diagnostic/live receipts and per-source counts. Preserve historical failures alongside subsequent successes.
- Confirm no queued/in-progress collector or collector DB session. Disable LOGIN and clear only the temporary collector password; do not drop its role/policies or data. NOLOGIN does not terminate an existing session.
- Remove only repository Secret `AICHIVE_NOTICE_COLLECTOR_DATABASE_URL` through the authorized operator flow and verify absence. Never read its value. Keep the legacy scheduled workflow disabled. A later run needs new authorization and temporary credential provisioning.
- Distinguish current consistency from preservation: canonical IDs and first-seen ordering can be checked now; missing pre-run fingerprints cannot be reconstructed. Counts alone do not prove unchanged row contents.

## 2. Verify deployed user journeys

Record URL, deployed commit if available, date, account class, PASS/FAIL/NOT_RUN/BLOCKED and a concise observation per journey. Do not export emails, account IDs, cookies, proofs or raw logs. Signed-in tests need a user-identified disposable session and permitted mutations; credentials stay in the user's browser. Prefer an isolated synthetic fixture for destructive or multi-user cases.

| Order | Journey | Required observation |
| --- | --- | --- |
| 1 | Anonymous home → all notices → source → detail | Matching stored title/source/date/detail; safe original link. Inspecting the link does not require fetching the school site. |
| 2 | Search and pagination | Known title matches, source filter narrows results, no-match query shows an explicit empty state, pagination preserves filters. |
| 3 | Guest permissions | Personal feed/settings/write paths show login or eligibility gates without private data. UI gates do not prove server denial; retain deterministic denial tests separately. |
| 4 | RSS and public refresh | RSS has current public entries/links. Refresh denies with `REFRESH_DISABLED`. Do not POST an older deployment that may still scrape; use offline denial tests until deployed code is known. |
| 5 | Test account login → onboarding/profile | Correct eligibility/status guidance and private responses. No real proof submission or permission escalation. Sign out only the dedicated session with user agreement. |
| 6 | Subscription → personal feed → restored selection | A permitted disposable account can change a source, see matching results and restore its baseline. Existing real subscriptions are not fixtures. |
| 7 | Q&A author and second member | Isolated synthetic question, typed answer, acceptance, helpfulness, currentness, revisions and first-answer question lock. Public empty state proves none of these writes. |
| 8 | Readability and device widths | Keyboard focus, labels/errors, contrast, wrapping, empty/loading states and mobile navigation on rendered pages. Record reproducible defects before changing scope. |

Do not grant administrator capabilities or process real student proofs to make a demo pass. Deferred #32/#35 security gates still govern real privileged operations. Do not weaken server gates for the demonstration.

## 3. Prepare the demonstration

Use synthetic content only in a separately authorized disposable fixture, or present the current empty Q&A state honestly. Show notice discovery, a subscription-backed personal feed, then Q&A revision-aware interactions only where verified. Label unavailable actions and verification requirements. Capture only non-sensitive views. Fix observed navigation, empty-state and form problems before adding features.

PR #47's 67 local integration groups are useful evidence for their tested commit. They do not replace hosted/browser checks; a documentation-only reconciliation does not need to rerun all suites.

### Current three-minute demonstration (read-only)

1. Open `/notices/all`: explain the 11 sources and **current-page** row count. Search `해동` (four observed matches), then open the CSE scholarship detail. Show publication date and the original-link destination without claiming a live upstream refresh.
2. In an already signed-in session, open `/notices`, then `/notices/sources`: show the personal feed and existing selection. Do not toggle real subscriptions for a demonstration. An existing session proves only the observed reads, not fresh login.
3. Open `/qna`: explain that no public questions exist yet and member verification gates writing. Present later synthetic Q&A interactions only after an isolated environment is approved and actually verified.

Observed UX follow-ups: notice detail currently uses the generic document title `공지 · AICHIVE`; narrow-screen source labels and titles are truncated, while the detail link remains available. Prioritize page-title/context and narrow-screen readability in a separate scoped task after essential write-flow verification. These observations do not justify removing authorization gates or populating production with demo posts.

Current release observations and limitations are tracked in [Evidence #57](../../harness/evidence/57-release-readiness.md). Secret absence and legacy scheduler disablement have been verified. A fresh sign-in and hosted write journeys remain unverified; the [isolated QA plan](WRITE_FLOW_VERIFICATION_PLAN.md) defines their approval boundary.

## 4. Recurring collection implementation and activation

[Issue #65's contract](../../harness/tasks/65-hourly-notice-refresh.md) scopes the user-approved hourly implementation. The [hourly runbook](NOTICE_HOURLY.md) owns its exact revision/enable gates, request limits, private health metadata, diagnostic-first activation and stop sequence. The earlier 24-hour-window proposal was a proposal, not a running schedule. This implementation has an operator-controlled enable flag; it does not implement an automatic expiry.

Code and isolated checks do not establish hosted operation. Before activation, confirm ongoing source permission, the intended operating period/owner, credential provision, migration state and reviewed SHA. Keep the legacy scheduler disabled. The first live run and sustained recurrence need their own observed evidence; a one-time collection does not establish recurring reliability.

## 5. Deferred work and release gates

- The approved timetable slice is released: stored official catalog, named private schedules and explicit frozen Q&A copies. See [release #109](../../harness/tasks/109-timetable-release.md). Automatic personal imports, public timetable profiles and post-publication attachment editing remain deferred. Future semesters/catalog corrections require application data and the additive official-fingerprint registry to be published together.
- AI tags, similar questions, recommendations, notifications/PWA and rewards follow verified core journeys.
- Administrator security, capability governance, real-proof handling, hosted Evidence Vault/CDN behavior and backup/recovery retain their approval/evidence gates.
- A release names exact web SHA, migration state, accepted limitations and rollback. Review, merge, deployment and Issue closure remain separate states and permissions.
