# Task #89: My Q&A posts

## Contract

- Issue: https://github.com/lgm645/aichive/issues/89
- Product requirement/decision: User-approved Q&A browsing extension within D-07 and existing account/visibility policies.
- Outcome: From Q&A, signed-in members can browse and open the questions and answers they wrote.
- Base commit: 65b68cc732cb19702b2145c44d4b5dfb6e74b647
- Dependencies: Existing account identity, Q&A visibility and ranking helpers.
- Allowed modification areas: Q&A pages/navigation/style and read service, narrow sign-in return allowlist, new read-only migration and checksum, focused tests, task/plan/evidence and main capability note.
- Forbidden modification areas: Existing migrations, table grants and RLS, account lifecycle or write policy, content/visibility mutations, collector, credentials and production data.
- Non-goals: Content edits from the list, moderation changes, a public author directory, or tracking history.
- Acceptance criteria:
  - AC-1: Q&A links to one page with separately paginated question and answer views. Results are newest first with stable tie ordering, excerpt and KST date. Titles open the question or the correct answer even beyond page one.
  - AC-2: Only an active, email-confirmed caller can read their own visible authored posts. Other owners' rows and hidden/closing parents or children never appear. Guests get a sign-in path. Writing eligibility remains independent.
  - AC-3: Empty, invalid page and unavailable states have usable recovery. The existing archive look, desktop/mobile behavior and access rules apply.
- Required verification: Pinned Node and npm ci, safe memory environment, focused PostgreSQL model/access tests and one synthetic responsive browser inspection. Repository CI runs harness/types/full tests/build once. No live credentials, scraping or production verification.
- Approval boundaries: Merge, production migration and deployment require authorization for this issue.
- ExecPlan: docs/exec-plans/89-qna-my-posts.md
- Evidence: ../evidence/89-qna-my-posts.md

## Checkpoint

- State: ready-for-review
- Branch: feat/89-qna-my-posts
- Last remote checkpoint SHA: ffb9f53758c54c9af3cf5f620f78d68be99470b5
- Last verified commit SHA: ffb9f53758c54c9af3cf5f620f78d68be99470b5 (318 tests, types, harness and build passed in CI).
- Last completed milestone: User approved Production rollout. Applied the verified SQL to the AICHIVE project and confirmed its function body and grants. The provider assigned version 20261104092335.
- Next exact action: Confirm CI on the PR with the canonical provider version, merge PR #90 and verify the Vercel Production deployment and public route.
- Blockers: none
- Checks still required: final PR CI, main merge, Vercel Production alias and public route.

## Implementation discoveries

- 2026-11-04: Existing public RPC returns only a global page and has no owner filter. Existing author IDs and content are private tables. The archive already has author indexes, canonical visibility helpers and an answer detail RPC with rank-derived page numbers.
- 2026-11-04: Supabase assigned its own migration version. The pre-merge SQL file and checksum key adopt the recorded version while preserving the SQL bytes. The production ledger was not edited.
