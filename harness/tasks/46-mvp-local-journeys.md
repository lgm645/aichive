# Task #46: Isolated local MVP journeys

## Contract

- Issue: https://github.com/lgm645/aichive/issues/46
- Product requirement/decision: User-authorized MVP completion, SPEC first-user flow across notices, verification and Q&A.
- Outcome: Establish actual local provider/HTTP behavior on synthetic data without touching hosted users or operational data.
- Base commit: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1
- Dependencies: Installed Docker and pinned Supabase CLI2.120.0; existing integration tests and migrations001–044.
- Allowed modification areas: This Task and matching Evidence; temporary ignored local fixture/runtime artifacts. Any required integration-runner correction must add exact paths here before editing.
- Forbidden modification areas: Application/auth/SQL/migrations/RLS, dependencies, existing fixture evidence, hosted projects/Storage/DB, collection/real source access, Secrets, Issue32/PR35, notice_all, main.
- Non-goals: Repeat hosted signup/password recovery E2E, operational capability setup, actual collection, merge or deployment. Local synthetic Auth is only test setup.
- Acceptance criteria:
  - AC-1: Fresh isolated stack identity, pinned CLI, loopback target guard, empty initial synthetic store, no hosted link or credentials.
  - AC-2: Existing notice provider/HTTP tests prove public reads, private subscriptions, source lifecycle and write authorization using fixture notices, without upstream access.
  - AC-3: Existing membership verification and Q&A provider/HTTP/acceptance/reporting tests prove the relevant real local paths and denials; failures are not replaced with memory PASS.
  - AC-4: Original migration bytes/app code and hosted evidence preserved; synthetic fixtures and owned services cleaned up/stopped, no secret/raw full logs published.
  - AC-5: Record exact tested commit, actual test groups, limitations and any corrective diff; independent review if code changes.
- Required verification: Pinned runtime; inspect existing tests before executing; fresh config copied under ignored .recon; local service targets fixed127.0.0.1/localhost ports54321/54322/54324; terminal output allowlisted. Stop on unknown target or unexpected prior data.
- Approval boundaries: Disposable local synthetic verification is within MVP development authorization. All live account/data/Secret/production/operator/merge/deployment decisions remain held.
- ExecPlan: none
- Evidence: ../evidence/46-mvp-local-journeys.md

## Checkpoint

- State: ready-for-review
- Branch: chore/46-mvp-local-journeys
- Last remote checkpoint SHA: none
- Last verified commit SHA: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1 (application/tests unchanged; actual local integration below)
- Last completed milestone: All nine suites passed (67 groups). Twelve fixture/session stores are empty, all44 original migration hashes match, app/control process and owned stack stopped.
- Next exact action: Publish this documentation-only checkpoint/Draft PR, confirm exact-head CI and review evidence; hold merge and operational decisions for human review.
- Blockers: Browser tool initialization is unavailable; provider/HTTP checks do not claim actual browser interaction.
- Checks still required: V0, remote checkpoint, exact-head CI and evidence review. No runtime code changed.

## Implementation discoveries

- 2026-10-26: The installed CLI shim still works at node_modules/supabase/dist/supabase.js; no runner update is presumed. Existing local-stack helper permits fresh issue28-<random> identities; use that compatibility prefix and record its new purpose without reusing an old stack.
- 2026-10-26: The temporary moderation HTTP invocation omitted `--conditions=react-server`, required by its server-only conversion helper. A side-effect-free import reproduced that boundary error; correcting only the ignored invocation produced six passing groups. No app/test-source correction or authorization relaxation was needed.
