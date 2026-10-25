# Task #38: Prevent duplicate password recovery submissions

## Contract

- Issue: https://github.com/lgm645/aichive/issues/38
- Product requirement/decision: Approved maintenance of the existing recovery form in [Auth ADR](../../docs/decisions/0002-auth-account-profile-foundation.md); no authentication policy change.
- Outcome: One valid native recovery submission stays pending until navigation; additional submissions in that document are blocked with an accessible pending state.
- Base commit: e96d5d1881fdfc2d9f45dee448210ad1ebf099db
- Dependencies: Existing React/Next form and POST/303 contract; no dependency changes.
- Allowed modification areas: src/app/(auth)/recovery-form.tsx; src/app/(auth)/forgot-password/page.tsx; tests/auth/recovery-form.test.ts; this task and its matching evidence file.
- Forbidden modification areas: Other application code, Auth/PKCE/session/recovery-grant logic, migrations 001–044, RLS, hosted data/configuration, .env.local, notice_all, Issue #32, PR #35, temporary harness and raw logs.
- Non-goals: Server-wide idempotency, cross-tab deduplication, recovery E2E resumption, real Auth/email/password operations, scraping, deployment, or automatic merge.
- Acceptance criteria:
  - AC-1: A valid click or Enter admits one native POST to /auth/actions with operation=recovery; the existing server POST/303 behavior is unchanged.
  - AC-2: Repeated submissions are prevented synchronously before a rerender and while pending; the button is disabled with an initially present status region outside the busy form, updated when pending.
  - AC-3: A fresh response document or persisted pageshow restores readiness. An initial non-persisted pageshow must not unlock a pending request; the event listener is removed on unmount.
  - AC-4: Validation, Auth, PKCE, recovery grants, sessions, and migrations 001–044 remain unchanged; no fake success, hidden new errors, sensitive values, or local harness/log uploads.
  - AC-5: Preserve existing account/signup E2E evidence and unrelated work; reuse verified local results by content identity and obtain exact-PR-head CI plus a separate fresh-context review.
- Required verification: Scoped diff/hash preservation and check:harness for handoff documents; reuse recorded local checks; GitHub Harness quality must pass on the final PR head (pinned Node, PGlite memory, no production secrets or real scraping). Recheck only affected behavior if code changes.
- Approval boundaries: Scope expansion, actual authentication/data operations, and merge require separate human approval. This handoff authorizes Issue, commit, push, Draft PR, CI inspection, and independent review only.
- ExecPlan: none
- Evidence: ../evidence/38-recovery-submit-guard.md

## Checkpoint

- State: ready-for-review
- Branch: fix/38-recovery-submit-guard
- Last remote checkpoint SHA: a22e9d9ee8cd45fadc603d2f8f3e2de805466fc6
- Last verified commit SHA: a22e9d9ee8cd45fadc603d2f8f3e2de805466fc6; independent re-review found F-01 resolved and no new findings; focused tests/types/browser checks passed; final-head CI is recorded in PR #39.
- Last completed milestone: Pushed the accessibility fix with matching remote SHA; independent re-review confirmed the full main-to-head scope and unchanged authentication/migration boundaries; published the review result in Draft PR #39.
- Next exact action: Confirm final documentation-commit CI and review in PR #39, then await separate human merge approval. Do not resume recovery E2E.
- Blockers: none
- Checks still required: Final-head CI and documentation-delta review; use the current PR head and linked results, not the earlier code-commit status. Merge approval remains separate.

## Implementation discoveries

- 2026-10-25: The old local base fcf411efefbdc8516f023a3be1f9ff43cc03caa3 and main e96d5d1881fdfc2d9f45dee448210ad1ebf099db share tree ca11fe8baa73dcf8bb205897cec89b933ccbcaa2 but have different ancestry after the previous squash merge. A new Issue branch starts at main, preserving all three tested files and the old local branch.
- The lock is a client-side UX safeguard after JavaScript runs in one document. It does not establish server-wide or cross-tab idempotency; no such server logic is changed.
- The historical browser action that produced two recovery requests remains unverified. The reproducible missing pending lock and its local fix are the scope of this PR.
- Review F-01: A live region created inside an aria-busy subtree can defer its pending announcement. The component now retains an initially empty status region outside that subtree; only its text changes on submission.
