# Task #74: Open notice originals directly from list titles

## Contract

- Issue: https://github.com/lgm645/aichive/issues/74
- Product requirement/decision: User-approved 2026-10-29 notice navigation correction; [D-12 public/personalized notices](../../docs/product/SPEC.md). Clicking a notice title must skip the internal original-link landing page.
- Outcome: The title in all, personal and source-specific notice lists opens the existing validated original URL directly in a new tab, retaining the list position and filters.
- Base commit: b925578656d8de0590399c766e0ea0f636074394
- Dependencies: Existing Notice DTO URL validation and shared ReadableNoticeList.
- Allowed modification areas: src/app/notices/notice-feed.tsx; tests/app/readable-ui.test.ts; docs/PROJECT_STATE.md for the resulting navigation behavior; this task and harness/evidence/74-direct-original.md.
- Forbidden modification areas: Database/schema/RPC, auth/authorization, scraping, /go redirect implementation, source and notice identifiers, feed ordering/filtering/pagination, subscriptions, dependencies, workflows, other UI styling and existing detail-route behavior.
- Non-goals: New notice-body hosting, external-site fixes or automated upstream requests, redesign, authenticated writes, closing Issue #71 or deleting its branch/worktree.
- Acceptance criteria:
  - AC-1: Titles in the shared list use notice.url directly rather than /notices/detail; full title and metadata remain intact.
  - AC-2: Direct links retain target=_blank and rel=noopener noreferrer, announce the new-tab action, and preserve the validated /go/knu-main session redirect byte-for-byte.
  - AC-3: Missing/invalid original URLs already normalized to null render a readable title and explicit unavailable status without a dead link or internal landing-page detour. Existing detail URLs remain compatible.
  - AC-4: All, personal and source-specific lists retain the same shared implementation; search, pagination, subscriptions and source links are unchanged.
- Required verification: Minimal local V0 harness/diff review, V1 typecheck and focused existing readable-UI/notice DTO tests in Node24.11.1 with DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset and NEXT_TELEMETRY_DISABLED=1. Existing PR CI supplies the full V1/V2 gate once; do not repeat the full local suite/build. After an authorized release, inspect public rendered title href/target/rel without scraping upstream or accessing private accounts.
- Approval boundaries: The user's current correction and existing service-application authorization cover this bounded fix, review, merge and release to the existing demo alias. Any new data, permission, dependency, upstream or infrastructure changes require separate authorization.
- ExecPlan: none; bounded shared-component correction.
- Evidence: ../evidence/74-direct-original.md

## Checkpoint

- State: ready-for-review
- Branch: fix/74-direct-original
- Last remote checkpoint SHA: none; base main confirmed at b925578656d8de0590399c766e0ea0f636074394 before editing
- Last verified commit SHA: b925578656d8de0590399c766e0ea0f636074394 plus the explicitly scoped uncommitted #74 diff (local focused tests/typecheck/harness PASS); resulting commit and final CI are recorded by the PR head
- Last completed milestone: Shared title uses the original anchor; null URLs have an unavailable status. Local 11 focused tests, typecheck and harness PASS. Scoped self-review found no changes outside the contract or handler/URL/data/auth boundaries.
- Next exact action: Commit/push the five scoped files, create PR, confirm exact-head CI, merge and verify the released public list anchors.
- Blockers: none
- Checks still required: Exact-head PR CI; authorized release and public link inspection. Full local suite/build deliberately omitted in favor of mandatory CI to honor minimal verification.

## Implementation discoveries

- 2026-10-29: FeedView uses ReadableNoticeList for public/personal feeds; source detail uses NoticeList, which delegates to the same component. The historical terminal-feed component is unused by these service routes and is outside this fix.
- 2026-10-29: noticeDTO already applies safeNoticeUrl, including a tightly matched /go/knu-main session route. Reuse that URL without constructing new addresses or changing the redirect contract.

Use the [workflow](../../docs/development/WORKFLOW.md).
