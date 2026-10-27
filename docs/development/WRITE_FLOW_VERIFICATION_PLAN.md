# AICHIVE isolated write-flow verification plan

Status: **PLAN ONLY — NOT EXECUTED** (2026-10-27 KST). Task: [#58](https://github.com/lgm645/aichive/issues/58).

## Scope and environment gate

This plan separates deterministic unit/in-memory contract checks from real end-to-end mutations. The production AICHIVE deployment and its 174 collected notices are **read-only observation targets** until a separate explicit approval. The existing `notice_all` service and Issue #32 / PR #35 security-policy deferment are out of scope.

Before any write-path browser or HTTP test, require all of the following:

1. Explicit owner approval **for the target environment, accounts, data, operations and cleanup**; approval of this plan alone is insufficient.
2. A disposable staging Supabase project and nonproduction Vercel/localhost deployment with project-reference/URL checks. Do not copy production tokens, personal data, 174 notices, existing two accounts or eight subscriptions. Pin tested app SHA and forward migrations; no destructive database reset of a shared project.
3. Two **synthetic** accounts with distinct verified email ownership; a deliberately unverified third identity or a safe anonymous session for denied tests. Arrange member verification through an approved staging-only fixture/operator procedure, not self-granted DB privileges. No real student card or third-party proof.
4. Known staging initial row counts/snapshot, test-only source IDs, a unique run identifier, clock/timezone and expected allowed permissions. Block unapproved real emails, scraping, notification delivery and administrator-capability assignment.
5. Same-origin/CSRF, session identity and Supabase RLS checks on every state-changing route. Capture no password, cookie, raw token, private evidence or personal identifier in test artifacts. Run required `DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL='' NEXT_TELEMETRY_DISABLED=1 npm run verify` first.

## Offline target preflight (Issue #62; code-only safeguard)

Before a future approved staging run, provide the following non-secret environment declarations, then run `npm run qa:preflight` **offline**. This command never connects to the app, Supabase, GitHub or source websites and never creates/changes data.

| Environment key | Required content |
| --- | --- |
| `AICHIVE_QA_MODE` | Exactly `staging` |
| `AICHIVE_QA_APP_ORIGIN` | Exact staging app origin, such as the approved isolated localhost port or HTTPS staging/preview host; no path or URL credentials |
| `AICHIVE_QA_APPROVED_APP_HOST` | Exact lowercase hostname separately recorded in the owner's scope approval |
| `AICHIVE_QA_PROJECT_REF` | Separate disposable staging Supabase project reference, neither AICHIVE nor `notice_all` production |
| `AICHIVE_QA_SUPABASE_URL` | Exact `https://<staging-ref>.supabase.co` origin |
| `AICHIVE_QA_EXPECTED_SHA` | Reviewed 40-character lowercase deployed application commit |
| `AICHIVE_QA_RUN_ID` | Synthetic run marker, e.g. `qa-20261027-synthetic01` |
| `AICHIVE_QA_APPROVAL_REF` | The **actual owner approval comment URL** under an AICHIVE Issue; not a fabricated sample |
| `AICHIVE_QA_OPERATIONS` | Unique comma-separated IDs selected from `profile,subscription,source_request,question,question_revision,answer,answer_revision,acceptance,helpfulness,currentness,report` |

The guard rejects the known production app, `notice_all` deployment and both services' known production Supabase references even if supplied as staging. It also rejects absent, mismatched, malformed or unexpected declared targets. Output consists only of fixed status/error codes and no URL/credential echo. `QA_TARGET_PREFLIGHT_PASS` means **only that the supplied values passed local structural checks**, not that the owner approval comment exists, the app SHA truly belongs to that deployment, the staging DB is disposable, or the actual actor can write. Those must still be independently checked by the operator before Phase B/C. A failed preflight is a hard stop. Do not copy production credentials into these variables, even for a diagnostic run.

Both URL declarations must use the canonical origin spelling (lowercase scheme/host, no encoded hostname or explicit default port), optionally followed by one root `/`. Paths such as `/profile/..`, empty `?`/`#`, empty userinfo, backslashes and embedded whitespace are rejected even if a URL parser would normalize them away. This checks the original declaration as well as the parsed origin.

## Sequence / pass criteria

| Order | Actor and path | Mutation to test in isolated staging | Expected observable result and refusal cases |
| --- | --- | --- | --- |
| 1 | Guest → `/account/profile`, `/notices/sources`, `/qna/new` | Attempt write without session | Guest sees useful authentication prompt; direct POST is denied; DB counts unchanged. |
| 2 | Synthetic active account A → `/account/profile` | Set unique synthetic nickname | Profile reads back new nickname; invalid, duplicate and withdrawn-state attempts denied; no other profile changes. |
| 3 | A → `/notices/sources` and `/notices/actions` | Subscribe/unsubscribe to existing **staging-only** source | `/notices` and subscribed view reflect exactly one toggle; second user's subscriptions unaffected; idempotent repeats don't duplicate. |
| 4 | A → `/notices/requests` | Request a synthetic source (metadata only), then cancel own request | Receipt/status visible only to owner; untrusted URL does not trigger crawler; other users cannot cancel or see private request. |
| 5 | Unverified account → `/qna/new` | Attempt question creation via UI and direct POST | Member verification guard rejects write; no question created. Never bypass verification to make this pass. |
| 6 | Verified A → `/qna/new` | Create synthetic question without personal data | Created question/detail/search visible; author is A; correct title/category/body and stable public ID. |
| 7 | Verified A → `/qna/[id]/edit` | Edit unanswered synthetic question; exercise stale expected revision | New revision/history visible; stale write rejected. Optionally test deleting a **separate unanswered question** before any answer. |
| 8 | Verified B → `/qna/[id]` | Create an ordinary synthetic answer without evidence image | Exactly one answer; reply and author rendered; A cannot edit B's answer. **Question becomes permanently non-deletable after first answer.** |
| 9 | B → answer edit; A → answer acceptance | Edit response, inspect revision history, accept/change/cancel | Revision and accepted snapshot correctness; only question author may accept; reject stale tokens and unauthorized update. |
| 10 | A/B → answer helpfulness/currentness controls | Record, change, cancel synthetic feedback | Current revision counts and immutable history agree; self-vote, forged actor or stale-token behavior matches RPC contract. |
| 11 | A/B → report submission | Submit allowed synthetic report with no sensitive attachments | Private receipt visible to reporter, dedup/supplement limits enforced; reporter cannot access moderation queue. Moderator operations **deferred** pending Issue #32 review and separate authority approval. |
| 12 | Logged-out/withdrawn/blocked sessions and wrong-origin POST | Replay write attempts | No mutation; no cross-account details in UI, redirect, response or logs. Do not actually withdraw staging accounts until all other tests finish. |

For each case record: tagged test actor (synthetic only), app/build SHA, staging project ID (not secret), route/RPC name, pre-state, request intent, outcome, post-state, authorized/denied result, screenshot sanitized if needed, and evidence timestamp. An HTTP redirect/green CI alone is **not** a successful write. Confirm through independent read-back under the appropriate user and authoritative staging DB state.

## Execution gates and clean-up

- **Phase A (authorized now):** static/typecheck, deterministic test suite and read-only inspection of deployed surfaces; no writes.
- **Phase B (approval required):** provisioning/verification of isolated staging accounts, environment, synthetic fixtures and test data; approval must name actors and exact writes.
- **Phase C (approval required):** run write-flow matrix through browser/HTTP, record per-case PASS/FAIL/BLOCKED, verify authorization under a second account.
- **Phase D:** remove only disposable **staging** resources by their proven unique run identity after comparing initial/final inventories. Observe immutable Q&A records: do **not** promise deletion of answered questions, revisions or report audit; prefer destroying an isolated disposable staging project only with its own explicit teardown approval. Preserve logs as redacted summaries and exact checks.

Stop if the target resembles production, a secret is missing/appears in output, privileges are ambiguous, a user-owned record would be overwritten, an unexpected email/network job starts, or irreversible data cannot be contained. The production application cannot be marked write-verified based on this plan alone.
