# Task #23: Revision-aware information currentness and accuracy

## Contract

- Issue: https://github.com/lgm645/aichive/issues/23
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-06–D-11 and D-17, including the human-approved 2026-10-10 revision alignment. Issue AC-4 requires explicit approval of unresolved public timestamp semantics.
- Outcome: eligible members choose, change or cancel one private D-09 evaluation of another author's current answer revision; everyone reads separate current counts and revision-bound evaluation/report dates and history.
- Base commit: d8306ccb609614212acee66edbb424d240ebfd0a
- Dependencies: merged Issue #21 / PR #22; Auth, Verification, Q&A, answer revisions, acceptance, helpfulness, and immutable migrations 001–032.
- Allowed modification areas: `src/qna`, `src/app/qna`, focused `tests/qna` and owned fixture cleanup, new `supabase/migrations/033+`, auth migration hash inventory, relevant npm scripts, focused operations documentation, this Task/Evidence/ExecPlan. Approved policy clarification must be recorded before affected implementation.
- Forbidden modification areas: migrations 001–032 and their existing hash entries; lockfile/dependency/runtime upgrades; unrelated Auth/Verification/Notices implementation; sources/scraping/feed identifiers/first-seen/cooldowns; CI security policy; production configs/credentials/infrastructure and notice_all; PROJECT_STATE progress records.
- Non-goals: D-17 reports/moderation/admin confirmation, D-10/D-11 behavioral changes, reputation, notifications/PWA, timetable, AI classification, production migration/deployment, independent review execution, PR creation/merge, Issue closure or branch deletion.
- Acceptance criteria:
  - AC-1: Exactly `현재도 유효해요`, `지금은 달라요`, `내용이 부정확해요` on all three answer types, never `확인이 필요해요` or question evaluations. Evaluation is currentness/factual correctness, not usefulness or official certification.
  - AC-2: Server and authenticated RPC derive active, confirmed, verified, unrestricted identity; deny self, guest, unverified, revoked, restricted, withdrawn, forged/cross-answer/revision/other-user and improperly privileged admin attempts. Guests/unverified users read aggregates. Grants/RLS and public allowlists protect evaluator identities, emails/provider IDs, private tokens and internal data.
  - AC-3: At most one active evaluation per actor/current answer revision; choose/change/cancel, replay/no-op, stale token and ABA protection. Authoritative stored state defines counts. Real overlapping PostgreSQL transactions cover same/different selections, cancel/switch, edit and eligibility transitions. Private transition history is immutable with DB time and derived actor.
  - AC-4: Three current active counts and separate status-specific recent evaluation timestamps, with KST display. `첫 변경 제보` and `최근 변경 제보` mean user-report times, never the effective school rule change date. No individual voter/time list. Public behavior after switch/cancel requires the design gate below to be approved before implementation.
  - AC-5: Every actual normalized persisted edit, including typo/wording/evidence/type changes, creates a fresh revision with zero D-09 counts and fresh reporting dates. Identical normalized re-save preserves revision/evaluations. Old evaluations/times/content/evidence remain readable on their revision; historical/stale writes denied. Existing acceptance and accepted snapshot/evidence survive edits and D-09 warnings.
  - AC-6: D-09 does not alter D-11 reactions/counts, D-10 acceptance, D-07 reports, restrictions, visibility, reputation, moderation or admin confirmation. No automatic threshold enforcement.
  - AC-7: Legitimate evaluations and original timestamps survive evaluator withdrawal on their revision; future ineligible writes denied. Preserve archive attribution/restrictive FKs/Auth cleanup boundaries without new retention or anti-abuse policy.
  - AC-8: Accessible native choose/change/cancel controls, current personal selection, errors/stale feedback and keyboard operation. Historical counts/dates are read-only, linked from edited answers. Preserve accepted pin, newest/default and global helpfulness sorting, 0/1/20/21/41/62+ paging/direct navigation and Q&A/Auth/Verification/Notice behavior. Verify 390px and 320px.
  - AC-9: Forward-only 033+, byte-identical 001–032 and existing hashes/data; narrow grants/RLS/SECURITY DEFINER/search_path/DTOs. Forward/repeat, populated rollback/retry and dump/restore-forward on independent synthetic scratch DBs without resetting user DBs. Pinned npm ci/full tests/types/build/harness/fixtures/audits/scope/secret checks, actual isolated Supabase/PG RPC/concurrency, production localhost HTTP, disposable Edge and adjacent regressions. Exact final code and documentation HEAD CI SUCCESS, clean pushed branch.
- Required verification: [safe workflow](../../docs/development/WORKFLOW.md), Node 24.11.1/npm 11.6.2; pinned install/audits/verify/fixtures; guarded loopback Supabase and scratch recovery; production localhost HTTP and disposable Edge/mobile; relevant regressions; scoped diff/secret/migration integrity; exact remote-SHA and code/final metadata CI.
- Approval boundaries: STOP before ambiguous AC-4 implementation until the human approves public timestamp semantics. Stop for other material product/architecture/privacy/scope decisions or production access. Executor verification only; fresh-context review and PR/merge/Issue closure/deployment are separate authorization.
- ExecPlan: [23 plan](../../docs/exec-plans/23-qna-currentness.md)
- Evidence: ../evidence/23-qna-currentness.md

## Checkpoint

- State: blocked
- Branch: feat/23-qna-currentness
- Last remote checkpoint SHA: none; origin/main confirmed at d8306ccb609614212acee66edbb424d240ebfd0a before creating this branch.
- Last verified commit SHA: d8306ccb609614212acee66edbb424d240ebfd0a (baseline preflight and exact push/main CI only; no D-09 feature verification).
- Last completed milestone: clean read-only preflight; local/tracking/actual remote/GitHub main match assigned base, baseline push CI SUCCESS, Issue OPEN, no prior assigned branch or PR; canonical documents and D-11 patterns inspected; AC-4 approval request prepared.
- Next exact action: obtain explicit timestamp policy approval, record the chosen semantics in this contract and the approved canonical authority, then implement independent revision-bound D-09 events/state/RPC and focused tests beginning at migration 033.
- Blockers: AC-4 public timestamps after evaluation switch/cancel are not determined by the approved SPEC; human approval pending.
- Checks still required: feature implementation and all AC-1–AC-9 executor checks; remote publication/confirmation of this documentation checkpoint; independent review is a separate NOT_RUN stage.

## Timestamp design gate

The approved SPEC mandates actual event times, recent times per status, first/recent change reports, change/cancel and immutable historical preservation. It does not determine whether a public recent-status timestamp includes a subsequently changed/cancelled evaluation. That choice materially affects what an ordinary reader sees. Counts are current active selections under either alternative, and no individual event or evaluator is published.

Concrete example: one member selects `지금은 달라요` at T1, switches to `현재도 유효해요` at T2, then cancels at T3. Current active counts are zero after T3.

- Alternative A (approval pending): status-specific recent dates derive from all selection/change-to-status events on the revision. After T3, changed recent/first report is T1 and valid recent is T2. First/recent changed reports survive switching/cancellation. Cancellation never becomes a new status report date; no-op/replay creates no event/date.
- Alternative B (approval pending): status-specific recent dates derive only from currently active selections and become null when that status has zero active votes. After T3 all status recent dates are null, while first/recent changed report is still T1 from immutable historical report events. Cancellation never becomes a report date; no-op/replay creates no event/date.

Both alternatives preserve private immutable events, existing legitimate evaluations after withdrawal and revision isolation. Neither alternative is approved by default. New revision dates start empty under either alternative.

## Implementation discoveries

- 2026-10-10: `030_qna_helpfulness.sql` keeps independent immutable events and a latest-event state per actor/revision. `qna_writer_identity` locks eligibility; parent KEY SHARE then answer SHARE pins the current revision; expected-event checks protect replay and ABA. Reuse the pattern with independent D-09 data rather than modifying D-11.
- 2026-10-10: `031_qna_helpfulness_reads.sql` composes current/accepted DTOs through `answer_json` and adds historical counts in revision/history RPCs. Global helpful ranking and page navigation must retain their existing semantics.
- 2026-10-10: GitHub CLI is unavailable; the existing read-only Git credential/API helper successfully retrieved Issue/main/CI/PR state with secret values suppressed. Default sandbox network/branch-ref writes require authorized host execution; no automatic approval rejection occurred.

Use the [workflow](../../docs/development/WORKFLOW.md). This is a blocked pre-implementation checkpoint, not ready-for-review or completed implementation.
