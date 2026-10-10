# Issue #23 execution plan

Implement independent revision-bound information currentness/accuracy evaluations under the [Task contract](../../harness/tasks/23-qna-currentness.md). [Evidence](../../harness/evidence/23-qna-currentness.md) owns observed results. Prior conversations are unnecessary.

## Verified starting facts and interfaces

Preflight confirmed assigned base `d8306ccb609614212acee66edbb424d240ebfd0a` across local/tracking/actual remote/GitHub main, clean index/worktree, OPEN Issue #23, no assigned branch/PR and exact baseline push CI SUCCESS. Node/npm match `.node-version` and packageManager. Migrations 001–032 are protected.

Existing entry points: `src/qna/public.ts`, `read.ts`, `write.ts`, `revisions.ts`, `helpfulness.ts`; `src/app/qna/actions/route.ts`, `answer-card.tsx`, `helpfulness-view.tsx`, current/revision/history pages and scoped CSS. `030_qna_helpfulness.sql` supplies an independently reusable event/state/replay/eligibility-lock pattern; `031_qna_helpfulness_reads.sql` supplies DTO/history composition. `tests/qna` and its guarded provider/HTTP/Edge/recovery fixtures verify the complete path. Auth ownership and cleanup remain at their current boundary.

## Approach and decision dependency

The human resolved the AC-4 gate with explicit B approval on 2026-10-10. Publish SPEC/Issue/Task/Evidence updates before affected implementation. The Task records exact T1/T2/T3 behavior: active-state counts/max selection times, zero-status NULL, and independent historical min/max changed report events that survive switch/cancel. Cancellation/no-op/replay produces no new report date.

After approval, preserve separate D-09 events/state/RPC and explicit public DTO fields; derive counts from current selections and dates according to the approved semantics. Database time is authoritative. Retain restrictive revision/actor linkage and immutable transitions, share existing eligibility locks and consistent parent/answer ordering, and validate current revision plus expected state token in app and actual RPC. Expose only aggregates and the requesting member's authorized personal state; never other evaluators or private audit.

Compose D-09 into current/accepted answer and historical revision/history DTOs without changing D-11 ranking/navigation or D-10 state. Current native controls support all three selections and cancellation; history is read-only. Use concise KST report labels, explicit current-count/historical-date meaning and accessible narrow-screen layout.

## Ordered milestones and observations

1. Resolve and record approved timestamp semantics. Publish a remotely confirmed scoped documentation checkpoint. A blocked gate is not implementation completion.
2. Add forward-only 033+ SQL and independent service/DTO/validation changes; preserve 001–032 and D-10/D-11 behavior. Focused memory tests prove exact choices, allowlists, permissions, switch/cancel/replay/ABA, time aggregates and fresh/no-op revisions. Run harness/types/focused tests and checkpoint.
3. Compose native HTTP/current/history UI and operation-specific feedback. Add meaningful provider/concurrency, production HTTP, disposable Edge/mobile and populated recovery checks using guarded synthetic local targets. Checkpoint after a meaningful milestone or about 20 minutes of useful work.
4. Verify complete safe pinned install/audits/full tests/types/build/harness/fixtures and actual feature/adjacent regressions, 62-answer paging, revisions/accepted evidence and all requested overlapping PG orders. Inspect mobile screenshots. Verify allowed scope, secret patterns, protected migration bytes/hashes and cleanup without resetting user-owned DBs.
5. Commit/push final code, confirm actual remote SHA and exact code CI SUCCESS; summarize commit-specific evidence, commit/push metadata separately and confirm exact final metadata CI SUCCESS. Recheck clean worktree/remote branch/OPEN Issue/no PR, then STOP at ready-for-review. Independent review is separate.

## Safe execution, retries and recovery

Use WORKFLOW's `DB_DRIVER=pglite`, `PGLITE_DATA=memory://`, unset `DATABASE_URL`, `NEXT_TELEMETRY_DISABLED=1` for ordinary verification. Actual provider tests require explicit guarded loopback Supabase/PG classification and synthetic fixtures, independently allocated scratch databases for failure rollback and dump/restore-forward. Inspect helper target validation before invoking it; print no credentials or raw logs. Do not run a scraper or initialization against any persistent/production target.

Forward migration apply/repeat, transaction failure/retry and migration ledger recovery must preserve populated Auth/Verification/Notice/Q&A/revision/acceptance/helpfulness data. Never reset an existing development database; preserve backups. No historical migration edit, destructive git cleanup/reset, force push, dependency/CI/config change or production access is authorized.

## Risks, boundaries and approach changes

Approved B resolves public timestamps after switch/cancel. Small edits intentionally reset current-revision counts under the approved shared revision policy; past evaluations remain discoverable. Moving offset pages, unpublished-evidence compensation and unknown voter-only Auth cleanup are existing documented limitations, not authorization to refactor them. New material product/architecture/privacy decisions require another explicit gate.

The first attempted branch-ref write was denied by the read-only `.git` sandbox boundary; an authorized host invocation creates the assigned branch. GitHub CLI is absent; inspected existing API tooling performs scoped authenticated requests with credential values suppressed. These environment facts do not change product scope.

Actual regression inspection found that the new evaluation summaries move existing lazy evidence images outside the initial viewport. Preserve production lazy loading and make the two existing Q&A/revision browser suites scroll every expected image into view before checking dimensions and `decode()`. A diagnostic run observed three retained images at 1247/2001/2755px with zero initial dimensions; all decoded after scrolling. This changes verification mechanics, not revision/evidence policy. Answer-edit wording also explicitly explains fresh information counts/report dates and preserved historical dates.

## Executor outcome

Milestones 1–4 and final-code verification in milestone 5 are complete on `b799be34983de8bcb16fcd9faa91e1d56472569a`: approved B publication, independent D-09 implementation, actual provider/recovery/HTTP/Edge/mobile and all requested adjacent regressions, safe full verification, exact code CI and backups-preserving cleanup. Observed results and earlier resolved failures are in Evidence. The only executor step after these final records are written is their separate commit/push/full-SHA CI and final clean remote/STOP confirmation. Task state is ready-for-review for the separately authorized fresh-context reviewer; this plan does not claim that review or authorize a PR/merge/Issue closure/deployment.
