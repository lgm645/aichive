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

- State: ready-for-review
- Branch: feat/19-qna-acceptance
- Last remote checkpoint SHA: a74b5f3b39125ed130b7a1867a1cf399f887a00a
- Last verified commit SHA: a74b5f3b39125ed130b7a1867a1cf399f887a00a
- Last completed milestone: implementation criteria verified; exact code CI SUCCESS (37976429550); 133 tests, types/build/harness/52 fixtures and both zero-vulnerability audits PASS; actual acceptance provider 8/HTTP 4/Edge 6, all affected Q&A/Auth/Verification/Notice regressions and populated migration recovery PASS. Full diff/protected-area checks and own fixture/server/stack cleanup observed.
- Next exact action: perform fresh-context independent review using the input below, reviewing the whole base-to-final-remote range and reproducing important authorization/concurrency/snapshot/paging cases. Do not create PR, merge, close Issue, delete branch or deploy.
- Blockers: none
- Checks still required: fresh-context independent review and findings disposition. Before executor STOP, confirm this metadata-only HEAD CI and clean local/remote equality externally as described below.

## Implementation discoveries

- 2026-10-10: `auth_private.qna_writer_identity()` locks account and verification/restriction rows; reuse it to serialize eligibility changes. Answer editing takes parent KEY SHARE before answer UPDATE; acceptance will take parent NO KEY UPDATE then answer SHARE, avoiding a parent-key/answer lock inversion.
- 2026-10-10: `get_public_qna` currently pages every answer at 20 and `get_public_qna_answer` computes creation-order page. New composition pins accepted content separately on each page and pages only remaining answers (20 each); navigation must use the same exclusion. Across regular pages each answer appears once; pinned content has exactly one card per rendered page.
- 2026-10-10: Resumed the existing branch after account usage exhaustion. Local/remote HEAD was 56a6a4b, index and worktree were clean, and no untracked files needed recovery. No checkout/reset, dependency update or application/schema rewrite was necessary. New HTTP/Edge runners cover the existing implementation; cancellation returns an old selected answer to its ordinary later page.

Use the [workflow](../../docs/development/WORKFLOW.md). SHA records describe confirmations known when written; final branch HEAD is authoritative.

## Independent review input

- Repository/Issue: `lgm645/aichive`, https://github.com/lgm645/aichive/issues/19 (OPEN at final verification).
- Base: 5df7a3f0ed05688608af07b9244c3fc18a203e82. Verified code: a74b5f3b39125ed130b7a1867a1cf399f887a00a. Fetch the final `origin/feat/19-qna-acceptance` head and review the complete `5df7a3f0ed05688608af07b9244c3fc18a203e82...origin/feat/19-qna-acceptance` range, including these final records. Prior conversations are unnecessary.
- Authority: [AGENTS](../../AGENTS.md), [workflow](../../docs/development/WORKFLOW.md), [SPEC D-01/D-06/D-07/D-08/D-09/D-10/D-11/D-17](../../docs/product/SPEC.md), [database rules](../../docs/database/RULES.md), [security rules](../../docs/security/RULES.md), this contract and linked Evidence/ExecPlan.
- Focus: authenticated RPC derives currently eligible question ownership; no answer/admin privilege; self answers allowed. Review parent/answer/Auth lock order and held race tests, expected-event compare/replay/ABA, append-only private audit, exact accepted revision/evidence retention and withdrawal attribution. Review allowlisted DTOs, same-origin strict native forms, 0/1/20/21/41 pin-plus-regular paging and later-page navigation. Verify 001–027 immutability and populated 028/029 rollback/retry/backup-forward preservation.
- Semantics: acceptance means the question author's choice, keeps the question open and survives later answer revisions. Any normalized content/type/evidence revision gets a neutral change note. Private events remain indefinitely with stable archive identity; public revision snapshots contain already published content. No helpful/currentness votes, semantic classifier or moderation is introduced.
- Reproduction: match `.node-version` and npm pin, `npm ci`, then ordinary checks with workflow memory settings. Start only the dedicated local Supabase project via the pinned CLI; apply `migration up --local` without reset and repeat. After a safe production build, `npm run test:notices:local -- serve` provides the guarded localhost:3100 production app. Run `test:qna:acceptance`, `test:qna:acceptance:http`, `test:qna:acceptance:browser` and `test:qna:acceptance:migrations` sequentially; use the relevant existing regression commands recorded in Evidence. Runners obtain generated keys in memory; Edge uses installed executable and disposable profiles. Stop the owned app and preserve Supabase backups afterward.
- Known limits: offset paging does not freeze an archive across new contributions/selection changes. Existing published content/images remain public snapshots; future moderation must filter all public current/history/evidence reads while retaining events/restrictive FKs. Existing unpublished-evidence compensation has no automatic orphan worker. None of these limits grants production access or deployment authority.
- Independent review: NOT_RUN, reserved for the user's separate fresh-context session. Candidate readiness does not imply review acceptance, merge or release.

Finalization: only Task/Evidence/ExecPlan follow the verified code SHA. A record cannot contain its own resulting commit SHA. Before STOP, the executor must confirm final remote HEAD equality, clean index/worktree and its exact Harness quality SUCCESS on [branch Actions](https://github.com/lgm645/aichive/actions/workflows/ci.yml?query=branch%3Afeat%2F19-qna-acceptance); the final report supplies that exact SHA/run. Any further code change requires affected re-verification and another code CI.
