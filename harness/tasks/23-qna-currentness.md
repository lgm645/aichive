# Task #23: Revision-aware information currentness and accuracy

## Contract

- Issue: https://github.com/lgm645/aichive/issues/23
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-06–D-11 and D-17, including the human-approved 2026-10-10 revision alignment and explicit Issue #23 B timestamp policy.
- Outcome: eligible members choose, change or cancel one private D-09 evaluation of another author's current answer revision; everyone reads separate current counts and revision-bound evaluation/report dates and history.
- Base commit: d8306ccb609614212acee66edbb424d240ebfd0a
- Dependencies: merged Issue #21 / PR #22; Auth, Verification, Q&A, answer revisions, acceptance, helpfulness, and immutable migrations 001–032.
- Allowed modification areas: `src/qna`, `src/app/qna`, focused `tests/qna` and owned fixture cleanup, new `supabase/migrations/033+`, auth migration hash inventory, relevant npm scripts, focused operations documentation, approved B policy in `docs/product/SPEC.md`, this Task/Evidence/ExecPlan.
- Forbidden modification areas: migrations 001–032 and their existing hash entries; lockfile/dependency/runtime upgrades; unrelated Auth/Verification/Notices implementation; sources/scraping/feed identifiers/first-seen/cooldowns; CI security policy; production configs/credentials/infrastructure and notice_all; PROJECT_STATE progress records.
- Non-goals: D-17 reports/moderation/admin confirmation, D-10/D-11 behavioral changes, reputation, notifications/PWA, timetable, AI classification, production migration/deployment, independent review execution, PR creation/merge, Issue closure or branch deletion.
- Acceptance criteria:
  - AC-1: Exactly `현재도 유효해요`, `지금은 달라요`, `내용이 부정확해요` on all three answer types, never `확인이 필요해요` or question evaluations. Evaluation is currentness/factual correctness, not usefulness or official certification.
  - AC-2: Server and authenticated RPC derive active, confirmed, verified, unrestricted identity; deny self, guest, unverified, revoked, restricted, withdrawn, forged/cross-answer/revision/other-user and improperly privileged admin attempts. Guests/unverified users read aggregates. Grants/RLS and public allowlists protect evaluator identities, emails/provider IDs, private tokens and internal data.
  - AC-3: At most one active evaluation per actor/current answer revision; choose/change/cancel, replay/no-op, stale token and ABA protection. Authoritative stored state defines counts. Real overlapping PostgreSQL transactions cover same/different selections, cancel/switch, edit and eligibility transitions. Private transition history is immutable with DB time and derived actor.
  - AC-4: Approved B: counts and status-specific recent times derive from currently active selections; switch/cancel recalculates the previous status, zero count means NULL with no UI date. First/recent changed report derives from all real change-to-`지금은 달라요` events and survives switch/cancel. Cancellation/no-op/replay creates no report date. KST display distinguishes current selections from historical reports, never actual rule change dates or individual voter/time lists.
  - AC-5: Every actual normalized persisted edit, including typo/wording/evidence/type changes, creates a fresh revision with zero D-09 counts and fresh reporting dates. Identical normalized re-save preserves revision/evaluations. Old evaluations/times/content/evidence remain readable on their revision; historical/stale writes denied. Existing acceptance and accepted snapshot/evidence survive edits and D-09 warnings.
  - AC-6: D-09 does not alter D-11 reactions/counts, D-10 acceptance, D-07 reports, restrictions, visibility, reputation, moderation or admin confirmation. No automatic threshold enforcement.
  - AC-7: Legitimate evaluations and original timestamps survive evaluator withdrawal on their revision; future ineligible writes denied. Preserve archive attribution/restrictive FKs/Auth cleanup boundaries without new retention or anti-abuse policy.
  - AC-8: Accessible native choose/change/cancel controls, current personal selection, errors/stale feedback and keyboard operation. Historical counts/dates are read-only, linked from edited answers. Preserve accepted pin, newest/default and global helpfulness sorting, 0/1/20/21/41/62+ paging/direct navigation and Q&A/Auth/Verification/Notice behavior. Verify 390px and 320px.
  - AC-9: Forward-only 033+, byte-identical 001–032 and existing hashes/data; narrow grants/RLS/SECURITY DEFINER/search_path/DTOs. Forward/repeat, populated rollback/retry and dump/restore-forward on independent synthetic scratch DBs without resetting user DBs. Pinned npm ci/full tests/types/build/harness/fixtures/audits/scope/secret checks, actual isolated Supabase/PG RPC/concurrency, production localhost HTTP, disposable Edge and adjacent regressions. Exact final code and documentation HEAD CI SUCCESS, clean pushed branch.
- Required verification: [safe workflow](../../docs/development/WORKFLOW.md), Node 24.11.1/npm 11.6.2; pinned install/audits/verify/fixtures; guarded loopback Supabase and scratch recovery; production localhost HTTP and disposable Edge/mobile; relevant regressions; scoped diff/secret/migration integrity; exact remote-SHA and code/final metadata CI.
- Approval boundaries: AC-4 B timestamp policy explicitly approved on 2026-10-10. Stop for other material product/architecture/privacy/scope decisions or production access. Executor verification only; fresh-context review and PR/merge/Issue closure/deployment are separate authorization.
- ExecPlan: [23 plan](../../docs/exec-plans/23-qna-currentness.md)
- Evidence: ../evidence/23-qna-currentness.md

## Checkpoint

- State: ready-for-review
- Branch: feat/23-qna-currentness
- Last remote checkpoint SHA: b799be34983de8bcb16fcd9faa91e1d56472569a
- Last verified commit SHA: b799be34983de8bcb16fcd9faa91e1d56472569a (final code: exact CI SUCCESS, complete safe verification and rebuilt production HTTP/Edge checks).
- Last completed milestone: AC-1–AC-9 executor verification passed. Final code has 147/147 tests in 40 files, types/build/harness and 52 fixtures; locked install and both audits passed. Actual D-09 provider eleven groups, populated rollback/retry/repeat/pre/post-feature restore-forward, final production HTTP five groups and Edge six groups passed; six 390px/320px screenshots inspected. All 22 requested adjacent regression entries passed; final rebuilt revision/basic Q&A Edge six/seven groups also passed. Scope, secret and protected 001–032 bytes/hashes passed. Dedicated ledger is exactly 34 versions; generated Q&A/evaluation/Auth/scratch fixtures are zero, immutable guards enabled, owned app and Supabase stopped with default backups preserved.
- Next exact action: executor commits/pushes only final Task/Evidence/ExecPlan records, confirms the actual final branch SHA and its exact CI SUCCESS, rechecks clean worktree/OPEN Issue/no PR and STOPs. The next separately authorized stage is a fresh-context independent review of the full assigned-base-to-actual-remote-HEAD range.
- Blockers: none
- Checks still required: exact final record-only HEAD CI and final remote/STOP snapshot must be confirmed after this record is committed, before executor STOP. Independent review is NOT_RUN by explicit user boundary; PR/merge/Issue closure/branch deletion/deployment are NOT_RUN.

The SHA fields record confirmations known when this metadata is written; a commit cannot contain its own resulting SHA. The actual remote branch head and its full-SHA GitHub Actions run are authoritative for the final record-only snapshot. Do not create another documentation commit merely to chase a self-referential SHA.

## Fresh-context review input

- Read Issue #23, this contract, SPEC D-06–D-11/D-17, the linked evidence/plan and QNA_CURRENTNESS runbook. No earlier AI conversation is required.
- Base: `d8306ccb609614212acee66edbb424d240ebfd0a`; verified code: `b799be34983de8bcb16fcd9faa91e1d56472569a`; review the entire base-to-current-remote-HEAD range, including initial policy/checkpoint commits. Any subsequent diff from the code SHA is confined to final Task/Evidence/ExecPlan records.
- Exact code CI: https://github.com/lgm645/aichive/actions/runs/38059180581 . Confirm the final remote HEAD's separate CI through GitHub Actions before relying on the final records.
- Executor found and repaired two legacy off-screen lazy-image test assumptions; final exact suites passed. No unresolved implementation failure or new policy gate remains. Existing moving offset pages, small-edit resets and trusted voter-only archive-disposition limitations remain documented boundaries.
- Independent review has not been performed. Review findings and any PR/merge/release actions require the separately authorized stage.

## Approved timestamp semantics

The human explicitly approved alternative B on 2026-10-10 after the initial gate checkpoint. Counts are current active selections. Recent status dates are max selection times among the actors still selecting that status, recalculated after switch/cancel and NULL at zero. First/recent changed reports are min/max times among immutable events that actually select `지금은 달라요`, even after switch/cancel. No individual event or evaluator is published.

Concrete example: one member selects `지금은 달라요` at T1, switches to `현재도 유효해요` at T2, then cancels at T3. Current active counts are zero after T3.

After T3 all status recent dates are NULL, while first/recent changed report stays T1. Cancellation is an immutable private transition but no new report; same-state no-op/exact replay creates no event or new date.

All dates/counts are revision-bound. A fresh revision starts at zero/NULL; older evaluations/dates/content/evidence remain readable. Legitimate active evaluations and their original times survive withdrawal. No D-10/D-11/revision policy change accompanies this clarification.

## Implementation discoveries

- 2026-10-10: `030_qna_helpfulness.sql` keeps independent immutable events and a latest-event state per actor/revision. `qna_writer_identity` locks eligibility; parent KEY SHARE then answer SHARE pins the current revision; expected-event checks protect replay and ABA. Reuse the pattern with independent D-09 data rather than modifying D-11.
- 2026-10-10: `031_qna_helpfulness_reads.sql` composes current/accepted DTOs through `answer_json` and adds historical counts in revision/history RPCs. Global helpful ranking and page navigation must retain their existing semantics.
- 2026-10-10: GitHub CLI is unavailable; the existing read-only Git credential/API helper successfully retrieved Issue/main/CI/PR state with secret values suppressed. Default sandbox network/branch-ref writes require authorized host execution; no automatic approval rejection occurred.
- 2026-10-10: Per-revision/current D-09 summaries extend the existing pages. Legacy browser tests must scroll each lazy evidence image into view before waiting for dimensions/decoding; waiting for all off-screen images without scrolling is not a valid browser observation. Production lazy loading and retained evidence remain intact.

Use the [workflow](../../docs/development/WORKFLOW.md). Implementation completion and fresh-context independent review remain separate stages.
