# Task #57: Notice operations and deployed MVP readiness

## Contract

- Issue: https://github.com/lgm645/aichive/issues/57
- Product requirement/decision: User's 2026-10-27 instruction to proceed in order: notice operations, deployed journeys, demo/UX, then separately scoped timetable; SPEC D-01/D-12/D-13.
- Outcome: reconcile the successful eleven-source run with observed storage/UI, shut down its temporary collector access, and leave an evidence-backed next-stage release checklist.
- Base commit: 799c2d385cab57317c62e6e17ad1bd1164f4b859
- Dependencies: merged PR #56 and Issue #55; existing isolated aichive-demo project; prior 67 local integration groups.
- Allowed modification areas: this task; harness/evidence/57-release-readiness.md; docs/exec-plans/57-release-readiness.md; harness/tasks/55-all-source-once.md; harness/evidence/55-all-source-once.md; docs/PROJECT_STATE.md; docs/development/MVP_RELEASE_CHECKS.md. Read-only deployed UI, GitHub run metadata/log summaries and Hosted aggregate/catalog checks. Disable only the finished temporary collector LOGIN/password and remove its temporary repository Secret after checking no active work.
- Forbidden modification areas: application/test/runtime/workflow/schema changes, existing migrations, real accounts/subscriptions/sessions/proofs, admin grants, notice_all, #32/#35 and legacy automatic workflow activation.
- Non-goals: fresh scraping, enabling scheduled collection, new persistent credentials, authenticated user mutations, timetable implementation, merge or production expansion.
- Acceptance criteria:
  - AC-1: exact-main CI/review plus diagnostic and live run outcomes are recorded; all eleven source counts agree with safe log summaries.
  - AC-2: current canonical IDs and first-seen ordering are checked; existing accounts/subscriptions are counted without exporting rows. Missing pre-run fingerprints are explicitly NOT_VERIFIED.
  - AC-3: no active collection run/session; temporary collector NOLOGIN and credential cleanup are verified, or the precise remaining operator step is BLOCKED.
  - AC-4: public source/feed/search/detail/guest-denial and refresh-denial checks have actual deployed observations. Authenticated journeys are not claimed from public or historical local tests.
  - AC-5: main capability snapshot and linked follow-up checklist distinguish implemented, observed, unverified and deferred work; no historical failure is erased.
  - AC-6: safe pinned install, harness and diff checks, final-head CI and fresh-context review; scoped commit pushed and remote SHA confirmed.
- Required verification: Node24.11.1/npm11.6.2; npm ci --ignore-scripts --no-audit --no-fund; DB_DRIVER=pglite/PGLITE_DATA=memory://, DATABASE_URL unset, telemetry off; npm run check:harness; git diff --check; exact-head CI. No live scraper invocation.
- Approval boundaries: sequence authorized by user; no new source requests, recurring activation, credential creation, real admin/test-user provisioning, merge or deployment in this task. Existing user sessions remain untouched. Next-stage account access is user-controlled.
- ExecPlan: ../../docs/exec-plans/57-release-readiness.md
- Evidence: ../evidence/57-release-readiness.md

## Checkpoint

- State: blocked
- Branch: chore/57-release-readiness
- Last remote checkpoint SHA: 8b5b8aa619ea69e514cb579ffc694992a5bc18d0 (pushed and exact remote SHA confirmed before this metadata update)
- Last verified commit SHA: 8b5b8aa619ea69e514cb579ffc694992a5bc18d0 (local safe harness and diff check PASS; final-head CI/review remain outstanding)
- Last completed milestone: diagnostic/live receipts and eleven public source counts reconciled; collector LOGIN disabled/password cleared, zero sessions; 174 notices, two accounts and eight subscriptions remain. Main snapshot/release checklist committed and pushed; 27 contracts and 52 dependency fixtures pass.
- Next exact action: when browser access is available, delete the already authorized temporary Secret and verify absence; finish public checks, create Draft PR using the ExecPlan review handoff, inspect final-head CI and request fresh-context review. Do not rerun collection.
- Blockers: Work browser access disabled even after the user said they would enable it; GitHub connector unavailable. Authenticated journeys require a user-controlled test session. Missing pre-run fingerprints prevent a full preservation claim. Recurring collection needs a separate reviewed contract.
- Checks still required: Secret absence, search/detail/guest/RSS public checks, authenticated journeys in subsequent scope, final-head CI and fresh-context review. This metadata update needs its own push/remote confirmation; newest remote head is authoritative.

## Implementation discoveries

- 2026-10-27: Issue #55's committed checkpoint predates its final review/merge/live success. Update current checkpoint and append evidence; retain original review FAIL.
- 2026-10-27: 174 stored notices, two Auth users and two Auth sessions. Temporary collector LOGIN remains enabled, with zero collector sessions; do not sign out or alter existing users.
- 2026-10-27 later: guarded shutdown completed; `rolcanlogin=false`, password cleared, collector sessions 0. User approved deletion of the exact temporary Secret; permission remains valid, but disabled browser access prevents execution.
- 2026-10-27: public source counts match all eleven DB aggregates; Q&A empty state rendered. Search automation did not complete because the source selector was not matched; no application defect is established.
