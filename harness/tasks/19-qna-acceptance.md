# Task #19: Question-author answer acceptance

## Contract

- Issue: https://github.com/lgm645/aichive/issues/19
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-01, D-06, D-07, D-08, D-10; preserve D-09/D-11 independence and D-17 privacy.
- Outcome: an eligible question author selects, changes or cancels one accepted answer; public readers see `질문자 채택`, its preserved revision and later changes.
- Base commit: 5df7a3f0ed05688608af07b9244c3fc18a203e82
- Dependencies: merged Q&A immutable revisions (025–027), existing Supabase Auth/SSR and writer identity lock.
- Allowed modification areas: `src/qna`, `src/app/qna`, new `supabase/migrations/028+`, focused `tests/qna` and migration hash inventory, integration fixture cleanup where needed, npm scripts for these checks, `supabase/README.md`, this Task/Evidence/ExecPlan.
- Forbidden modification areas: migrations 001–027; unrelated Auth/Verification/Notice behavior, scraper/feeds/cooldowns, production/notice_all, credentials, main state progress records, CI security model or dependencies.
- Non-goals: D-09/D-11 voting, moderation/reporting/reputation/AI/notifications/timetable, production access, deployment, PR creation/merge/Issue closure/branch deletion.
- Acceptance criteria:
  - AC-1: Only active confirmed verified unrestricted question owner can accept/change/cancel, including their own answer. All other actors denied in server and direct RPC; public read allowed.
  - AC-2: Zero/one acceptance per question; reject invalid/cross-question/unpublished references; atomic transitions under concurrency; later answers remain allowed.
  - AC-3: Immutable private transition history records derived actor/time/previous and new answer/revision. No-op requests do not invent events. Exact accepted snapshot persists through revisions; public DTO has no private identity/audit fields.
  - AC-4: Badge `질문자 채택`; pinned answer above newest-first remaining answers; bounded deterministic exactly-once paging and later-answer navigation at 0/1/20/21/41 boundaries; accessible feedback and 390px/320px UI.
  - AC-5: Preserve accepted snapshot/history/evidence across edits/type changes/withdrawal/replacement. Withdrawn question owner cannot mutate; withdrawn answer attribution remains. Future hidden content can be suppressed without deleting history; no moderation implemented.
  - AC-6: Narrow grants/RLS/RPC; concurrency, edit, cancel, withdrawal/restriction races, forged/absent/cross-account IDs, idempotency and safe errors. Preserve all prior data and migrations. Verify populated forward apply/repeat/ledger/rollback/retry/backup-forward without reset.
  - AC-7: Locked install, full/production audits, all tests/types/build/harness/fixtures, actual isolated Supabase/provider/HTTP/disposable Edge, affected regressions, exact code and final metadata commit CI success; clean pushed branch.
- Required verification: repository [safe workflow](../../docs/development/WORKFLOW.md); `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, harness/fixtures, audits; guarded local Supabase suites and production localhost/Edge checks; migration hashes/recovery; exact pushed SHAs and workflow_dispatch CI on code and metadata HEAD.
- Approval boundaries: stop for material unapproved policy/architecture/scope or production access. Independent review is a separate fresh-context session after implementation. Explicit user instruction overrides Draft PR workflow; no PR is created.
- ExecPlan: [19 plan](../../docs/exec-plans/19-qna-acceptance.md)
- Evidence: ../evidence/19-qna-acceptance.md

## Checkpoint

- State: implementing
- Branch: feat/19-qna-acceptance
- Last remote checkpoint SHA: 56a6a4b50d315fca03e55541aeb4bf91cdd9994d
- Last verified commit SHA: 56a6a4b50d315fca03e55541aeb4bf91cdd9994d (application/migration source locally verified; added integration runners still uncommitted; feature CI pending)
- Last completed milestone: read-only recovery confirmed clean local/remote 56a6a4b and unchanged verified main; locked install, 133 tests, types/build/harness/52 fixtures and both audits PASS; actual acceptance provider 8, production HTTP 4 and Edge 6 groups PASS including 390px/320px visual inspection; existing revision provider/HTTP/Edge regressions PASS.
- Next exact action: finish sequential Q&A/Auth/Verification/Notice and migration recovery regressions; push scoped final code checkpoint and dispatch its exact-SHA CI.
- Blockers: none
- Checks still required: remaining live regressions/recovery, final code and metadata CI, final clean local/remote confirmation; fresh independent review is a separate session.

## Implementation discoveries

- 2026-10-10: `auth_private.qna_writer_identity()` locks account and verification/restriction rows; reuse it to serialize eligibility changes. Answer editing takes parent KEY SHARE before answer UPDATE; acceptance will take parent NO KEY UPDATE then answer SHARE, avoiding a parent-key/answer lock inversion.
- 2026-10-10: `get_public_qna` currently pages every answer at 20 and `get_public_qna_answer` computes creation-order page. New composition pins accepted content separately on each page and pages only remaining answers (20 each); navigation must use the same exclusion. Across regular pages each answer appears once; pinned content has exactly one card per rendered page.
- 2026-10-10: Resumed the existing branch after account usage exhaustion. Local/remote HEAD was 56a6a4b, index and worktree were clean, and no untracked files needed recovery. No checkout/reset, dependency update or application/schema rewrite was necessary. New HTTP/Edge runners cover the existing implementation; cancellation returns an old selected answer to its ordinary later page.

Use the [workflow](../../docs/development/WORKFLOW.md). SHA records describe confirmations known when written; final branch HEAD is authoritative.
