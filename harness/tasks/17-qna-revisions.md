# Task #17: Q&A author editing and public revision history

## Contract

- Issue: https://github.com/lgm645/aichive/issues/17
- Product requirement/decision: [SPEC D-01/D-07/D-08/D-09/D-10/D-11](../../docs/product/SPEC.md).
- Outcome: eligible authors edit their own public questions/answers; only unanswered questions can be deleted; guests inspect immutable, bounded public revisions with coherent evidence and original attribution.
- Base commit: b4a204ad6495f96bcf607742660812763b119788
- Dependencies: merged Auth, Member Verification, Q&A archive and Notice foundation; isolated repository Supabase stack.
- Allowed modification areas: new `supabase/migrations` versions after 024; `src/qna`, `src/app/qna`, `src/platform/qna`; Q&A tests and synthetic integration fixtures; migration checksum manifest; scoped package test commands; this Task, Evidence, ExecPlan and Q&A operational documentation.
- Forbidden modification areas: migrations 001–024; production/notice_all environments, credentials and existing datasets; notice ingestion/feed/cooldown/IDs; Auth/Verification policy and privilege axes; canonical Product Spec; PROJECT_STATE branch progress; unrelated dependencies or infrastructure.
- Non-goals: acceptance/adoption, helpful/currentness voting, reporting/moderation, semantic AI classification, timetable, real scraping, PR creation, merge, Issue closure, deployment.
- Acceptance criteria:
  - AC-1: verified active unrestricted authors alone may edit their questions/answers and delete their unanswered questions. Guest, unverified, revoked, restricted, withdrawn and other authors are denied by server and direct RPC; clients cannot supply ownership.
  - AC-2: any existing answer forbids normal question deletion, including concurrent first-answer creation. Answers have no normal delete endpoint. Answered-question topic policy uses an explicitly accepted method, without invented semantic classification.
  - AC-3: initial and subsequent immutable revisions have stable public revision identities, original nickname/cohort, distinct publication/revision times, edited indicator and bounded 20/page public history. Current content and snapshots agree atomically; stale versions cannot overwrite newer changes; no-op saves do not create revisions.
  - AC-4: official/source/image, experience/period and opinion transitions preserve D-08 constraints. Published images are immutable and remain accessible from their historical revision; pending/abandoned assets stay private; failure compensation cannot delete attached evidence.
  - AC-5: safe allowlisted public DTOs/history expose no private account/provider identifiers; withdrawal preserves attribution and history; raw table and storage bypasses are denied; parent availability gates public historical evidence.
  - AC-6: forward migration preserves existing Auth/Verification/Notice/Q&A content and IDs; initial backfill, local application/ledger repeat, atomic failure/retry and isolated backup/recovery are observed without resetting existing data.
  - AC-7: actual production HTTP and Edge flows verify author editing, permitted/forbidden deletion, public history, evidence, Korean Unicode, paging, mobile and relevant regressions.
  - AC-8: locked install, full/production audit, types, all tests, build, harness/fixtures, scoped diff/security checks and exact code/final metadata HEAD CI are observed. Small non-rewritten checkpoints are pushed and full remote SHA confirmed; independent review remains a separate gate.
- Required verification: Node `.node-version` / npm pin; workflow memory-safe `npm ci`, `npm audit`, `npm audit --omit=dev`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:harness -- --fixtures`; explicit loopback-only Supabase integration, production HTTP and Edge; final Git/remote/CI inspection. Never run scraping or reset a populated DB.
- Approval boundaries: material policy/scope/architecture changes; hosted/production access; destructive existing-data changes. User explicitly overrides workflow Draft PR creation and requires stopping before review request/PR/merge/release.
- ExecPlan: [17-qna-revisions](../../docs/exec-plans/17-qna-revisions.md).
- Evidence: ../evidence/17-qna-revisions.md

## Checkpoint

- State: implementing
- Branch: feat/17-qna-revisions
- Last remote checkpoint SHA: 29baea124436cb9d0439af5ce1ccbe13bd32c03c
- Last verified commit SHA: 29baea124436cb9d0439af5ce1ccbe13bd32c03c
- Last completed milestone: edit/delete/history screens implemented; actual revision provider (7 groups), production HTTP (4 groups), populated forward migration/backup recovery, Q&A provider/HTTP and Auth/Verification regressions PASS. Foundation memory regression 126/126 PASS.
- Next exact action: finish Notice regression, inspect complete implementation diff and repair any acceptance gaps, then run approved Edge verification and exact feature-head checks/CI.
- Blockers: explicit permission for the alternative isolated headless Edge runner is pending; connected browser tooling exposes Chrome only.
- Checks still required: Edge/mobile behavior, final code type/test/build/harness/audit and exact feature/final metadata CI; fresh-context independent review.

## Implementation discoveries

- 2026-10-09: migrations 014–017 use private Q&A tables, account-locking writer authorization, snapshot attribution, random upload slots and a private evidence bucket. Reuse these boundaries; published historical assets require widening only the linked-public read predicate.
- 2026-10-09: `create_qna_answer` takes question KEY SHARE; deletion must take FOR UPDATE before checking answers to serialize the first-answer race, including pending upload slots.
- 2026-10-09: PROJECT_STATE is an older inspected snapshot. Actual code/main and Issue supersede its implementation-status table; do not record branch progress there.
- 2026-10-09: CI has main push/PR/manual triggers. No PR is authorized, so feature CI must use existing workflow_dispatch.
- 2026-10-09 HUMAN_APPROVED in this task: answered-question title/body edits remain permitted with topic-preservation guidance and mandatory author confirmation, checked in UI/server/RPC. No AI or keyword similarity limit. Confirmation is not an objective guarantee; future reporting/moderation may enforce violations, but is outside #17.
- 2026-10-09: preserve first-answer event independently of current answer count. Detached unpublished evidence slots are abandoned on permitted question deletion and remain eligible for retryable owner compensation; attached historical assets cannot be abandoned.

Use the [workflow](../../docs/development/WORKFLOW.md). SHA fields describe confirmations known before this metadata commit.
