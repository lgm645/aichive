# Task #87: Change notice subscriptions in place

## Contract

- Issue: https://github.com/lgm645/aichive/issues/87
- Product requirement/decision: [D-12](../../docs/product/SPEC.md#d-12--공지-구독과-피드); user-approved correction to subscription interaction.
- Outcome: Subscribe/unsubscribe from source cards or source details without leaving the current page.
- Base commit: e823f82ea6ff941e0310e75d35d80acffce68365
- Dependencies: existing account/origin checks and subscription RPC, unchanged.
- Allowed modification areas: src/app/notices subscription presentation, shared feedback and existing action response negotiation; focused tests/app regressions; this task/evidence; docs/PROJECT_STATE.md for the required merge-ready capability note.
- Forbidden modification areas: auth/data services, schema/migrations, collector, credentials, other notice/admin mutation behavior, unrelated working-tree changes.
- Non-goals: change eligibility/defaults/rate limits; new dependencies; real scraping or production database verification.
- Acceptance criteria:
  - AC-1: Authenticated subscribe/unsubscribe keeps the current URL, filters, page and scroll; confirmed server state updates the button and refreshes server data in place.
  - AC-2: A synchronous pending guard and disabled button prevent duplicate submissions; success/error is accessible inline, and errors preserve the prior state with retry.
  - AC-3: Preserve account/origin/RLS gates, exact source IDs, response cookies/private caching, inactive-source rules and legacy native POST redirects. Other operations retain their existing behavior.
- Required verification: pinned Node/npm ci; safe memory environment; harness/typecheck/build once; focused route/client regressions and one synthetic browser smoke. Broader integration/live suites NOT_RUN per the user's minimal-verification request.
- Approval boundaries: user explicitly approved main merge and service deployment on 2026-11-02 after reviewing the PR #88 approval question. No production credentials/database mutation verification.
- ExecPlan: none (small scoped fix).
- Evidence: ../evidence/87-inline-subscriptions.md

## Checkpoint

- State: complete
- Branch: fix/87-inline-subscriptions
- Last remote checkpoint SHA: 4e85bfda481c0b54cf271d962a99d6fea2a89bd1 (PR branch); merged main 65b68cc732cb19702b2145c44d4b5dfb6e74b647 confirmed independently.
- Last verified commit SHA: 4e85bfda481c0b54cf271d962a99d6fea2a89bd1; final PR CI 41349800201 PASS, 316 tests/typecheck/harness/build. Production confirms squash main 65b68cc732cb19702b2145c44d4b5dfb6e74b647.
- Last completed milestone: PR #88 merged, Issue #87 closed; exact merged SHA deployed READY to existing AICHIVE aliases and public sources GET returned 200 with the correct heading.
- Next exact action: none; retain this post-release receipt-only branch checkpoint. PR #88 records the authoritative merged/released commit and deployment.
- Blockers: none
- Checks still required: none within the requested minimal verification. Production account/subscription writes and independent review were not run; scoped self-review, explicit user approval, synthetic interaction and existing server/data CI checks are recorded.

## Implementation discoveries

- 2026-11-02: Existing /notices/actions returns 303 to a source detail for every subscription change; PendingForm performs a native navigation. setSubscription already returns the server-confirmed boolean and enforces the existing account/RPC gates.

Use the [workflow](../../docs/development/WORKFLOW.md).
