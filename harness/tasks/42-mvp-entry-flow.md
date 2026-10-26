# Task #42: AICHIVE MVP entry flow

## Contract

- Issue: https://github.com/lgm645/aichive/issues/42
- Product requirement/decision: User-authorized MVP completion; SPEC D-01/D-12 public notices, subscriptions and Q&A entry journey.
- Outcome: Visiting / reaches the existing public notice feed without the legacy web DB connection, with clear AICHIVE navigation and account entry points.
- Base commit: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1
- Dependencies: Existing notices/auth/Q&A modules; no dependency or schema changes; independent of PR41.
- Allowed modification areas: src/app/page.tsx, src/app/layout.tsx, src/app/auth/entry.tsx, src/app/auth/entry.module.css, src/app/notices/all/page.tsx, src/app/notices/feed-view.tsx, src/app/notices/shared.tsx, tests/app/entry-flow.test.ts, this Task and matching Evidence.
- Forbidden modification areas: Auth/PKCE/session logic, src/notices service/SQL logic, migrations/RLS, collector/adapters/RSS/redirect routes, dependencies, Secrets, existing tests' evidence, Issue32/PR35 and notice_all.
- Non-goals: Hosted writes, real Auth/collection, credential setup, administrator bootstrap, deployment or merge. Do not repeat passed hosted Auth E2E.
- Acceptance criteria:
  - AC-1: / redirects to /notices/all while preserving supported source/category/q/page filters and their first-value semantics. Unknown parameters cannot control the destination.
  - AC-2: Redirect needs no DB/SDK, never exposes raw DB failures and works with DB unavailable.
  - AC-3: Static responsive AICHIVE header links public/personal notices, source subscriptions, Q&A and profile without reading a session or caching private data.
  - AC-4: Guest public feed offers login/signup; withdrawn accounts do not receive guest signup prompts. Existing authorization stays unchanged.
  - AC-5: Feed failure has safe retry/source links and no obsolete legacy-home fallback.
  - AC-6: Offline routing/render tests, focused notice regressions and exact-head CI pass; all forbidden paths and hosted data stay untouched.
- Required verification: Pinned Node/npm; DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL empty NEXT_TELEMETRY_DISABLED=1; focused entry/notice tests, typecheck/harness, safe production build or exact-head CI; local HTTP entry smoke without external Auth/DB requests when feasible.
- Approval boundaries: Routine implementation/offline verification/Draft PR are authorized by the MVP instruction. Human merge, real data/Secret/administrator/deployment gates are held for later user review; continue other independent MVP work.
- ExecPlan: none
- Evidence: ../evidence/42-mvp-entry-flow.md

## Checkpoint

- State: ready-for-review
- Branch: feat/42-mvp-entry-flow
- Last remote checkpoint SHA: ff655983d219caf85d3fe3d65e6f63a793e01a91 (confirmed; Draft PR43)
- Last verified commit SHA: ff655983d219caf85d3fe3d65e6f63a793e01a91 (application diff tested before commit; CI122 exposed an invalid checkpoint State value)
- Last completed milestone: Entry redirect/navigation/guest prompts implemented; 12 focused tests, types, Harness, production build and offline HTTP smoke PASS.
- Next exact action: Push checkpoint-field correction, observe final-head CI and complete independent review on Draft PR43.
- Blockers: Browser tool initialization failed; visual/click verification is not established. Full provider integration waits for a local Docker daemon; no hosted substitution.
- Checks still required: Exact-head CI and independent review; visual behavior remains a disclosed limitation.

## Implementation discoveries

- 2026-10-26: Root uses legacy loadFeed/db and prints dbError, while /notices/all already uses bounded Supabase RPCs and safe error messages. Use the current feature entry rather than duplicate its data logic.
- 2026-10-26: Docker executable exists but daemon pipe is absent. Full local provider integration is separate from offline/HTTP entry verification.
