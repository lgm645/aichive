# Task #17: Q&A author editing and public revision history

## Contract

- Issue: https://github.com/lgm645/aichive/issues/17
- Product requirement/decision: [SPEC D-01/D-07/D-08/D-09/D-10/D-11](../../docs/product/SPEC.md).
- Outcome: eligible authors edit their own public questions/answers; only unanswered questions can be deleted; guests inspect immutable, bounded public revisions with coherent evidence and original attribution.
- Base commit: b4a204ad6495f96bcf607742660812763b119788
- Dependencies: merged Auth, Member Verification, Q&A archive and Notice foundation; isolated repository Supabase stack.
- Allowed modification areas: new `supabase/migrations` versions after 024; `src/qna`, `src/app/qna`, `src/platform/qna`; Q&A tests and synthetic integration fixtures; related Auth/Notice migration-ledger assertions and migration checksum manifest; scoped package test commands; this Task, Evidence, ExecPlan and Q&A operational documentation.
- Forbidden modification areas: migrations 001–024; production/notice_all environments, credentials and existing datasets; notice ingestion/feed/cooldown/IDs; Auth/Verification policy and privilege axes; canonical Product Spec; PROJECT_STATE branch progress; unrelated dependencies or infrastructure.
- Non-goals: acceptance/adoption, helpful/currentness voting, reporting/moderation, semantic AI classification, timetable, real scraping, PR creation, merge, Issue closure, deployment.
- Acceptance criteria:
  - AC-1: verified active unrestricted authors alone may edit their questions/answers and delete their unanswered questions. Guest, unverified, revoked, restricted, withdrawn and other authors are denied by server and direct RPC; clients cannot supply ownership.
  - AC-2: any existing answer forbids normal question deletion, including concurrent first-answer creation. Answers have no normal delete endpoint. Answered-question topic policy uses an explicitly accepted method, without invented semantic classification.
  - AC-3: initial and subsequent immutable revisions have stable public revision identities, original nickname/cohort, distinct publication/revision times, edited indicator and bounded 20/page public history. Current content and snapshots agree atomically; stale versions cannot overwrite newer changes; no-op saves do not create revisions.
  - AC-4: official/source/image, experience/period and opinion transitions preserve D-08 constraints. Published images are immutable and remain accessible from their historical revision; pending/abandoned assets stay private; failure compensation cannot delete attached evidence.
  - AC-5: safe allowlisted public DTOs/history expose no private account/provider identifiers; withdrawal preserves attribution and history; allowed deletion updates the existing archive-attribution truth without retaining absent historical nicknames or releasing active/surviving attribution; raw table and storage bypasses are denied; parent availability gates public historical evidence.
  - AC-6: forward migration preserves existing Auth/Verification/Notice/Q&A content and IDs; initial backfill, local application/ledger repeat, atomic failure/retry and isolated backup/recovery are observed without resetting existing data.
  - AC-7: actual production HTTP and Edge flows verify author editing, permitted/forbidden deletion, public history, evidence, Korean Unicode, paging, mobile and relevant regressions.
  - AC-8: locked install, full/production audit, types, all tests, build, harness/fixtures, scoped diff/security checks and exact code/final metadata HEAD CI are observed. Small non-rewritten checkpoints are pushed and full remote SHA confirmed; independent review remains a separate gate.
- Required verification: Node `.node-version` / npm pin; workflow memory-safe `npm ci`, `npm audit`, `npm audit --omit=dev`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:harness -- --fixtures`; explicit loopback-only Supabase integration, production HTTP and Edge; final Git/remote/CI inspection. Never run scraping or reset a populated DB.
- Approval boundaries: material policy/scope/architecture changes; hosted/production access; destructive existing-data changes. User explicitly overrides workflow Draft PR creation and requires stopping before review request/PR/merge/release.
- ExecPlan: [17-qna-revisions](../../docs/exec-plans/17-qna-revisions.md).
- Evidence: ../evidence/17-qna-revisions.md

## Checkpoint

- State: ready-for-review
- Branch: feat/17-qna-revisions
- Last remote checkpoint SHA: 7fdcfc60e88ef9288726d8f2867424cc91fdbe7c
- Last verified commit SHA: 7fdcfc60e88ef9288726d8f2867424cc91fdbe7c
- Last completed milestone: implementation and live acceptance candidate verified; exact code Harness quality CI SUCCESS (37948626557), all 128 local tests and 52 harness fixtures PASS, both audits zero, provider/HTTP/Edge/recovery and related regressions PASS; complete diff/security and owned fixture cleanup observed.
- Next exact action: use the independent-review input below to review the complete base-to-final-remote range and reproduce critical authorization/concurrency/evidence cases in a fresh context. Do not create a PR, merge, close the Issue or deploy.
- Blockers: none; human approved the existing isolated headless Edge integration convention.
- Checks still required: fresh-context independent review and findings disposition. Before executor STOP, confirm this metadata-only head CI and actual remote equality externally as described below.

## Implementation discoveries

- 2026-10-09: migrations 014–017 use private Q&A tables, account-locking writer authorization, snapshot attribution, random upload slots and a private evidence bucket. Reuse these boundaries; published historical assets require widening only the linked-public read predicate.
- 2026-10-09: `create_qna_answer` takes question KEY SHARE; deletion must take FOR UPDATE before checking answers to serialize the first-answer race, including pending upload slots.
- 2026-10-09: PROJECT_STATE is an older inspected snapshot. Actual code/main and Issue supersede its implementation-status table; do not record branch progress there.
- 2026-10-09: CI has main push/PR/manual triggers. No PR is authorized, so feature CI must use existing workflow_dispatch.
- 2026-10-09 HUMAN_APPROVED in this task: answered-question title/body edits remain permitted with topic-preservation guidance and mandatory author confirmation, checked in UI/server/RPC. No AI or keyword similarity limit. Confirmation is not an objective guarantee; future reporting/moderation may enforce violations, but is outside #17.
- 2026-10-09: preserve first-answer event independently of current answer count. Detached unpublished evidence slots are abandoned on permitted question deletion and remain eligible for retryable owner compensation; attached historical assets cannot be abandoned.
- 2026-10-09: canonical D-03/D-07 do not require permanent reservation when no public attribution remains. Permitted deletion must refresh the existing archive truth under the existing account lock; active nickname claims and surviving question/answer attribution remain protected. This repairs the new deletion's integration rather than introducing new Auth policy.
- 2026-10-09: newest-first answers retain creation order after edits. Current-answer links/redirects must compute their bounded page so an answer older than twenty remains visible after editing/history navigation.

Use the [workflow](../../docs/development/WORKFLOW.md). SHA fields describe confirmations known before this metadata commit.

## Independent review input

- Repository/Issue: `lgm645/aichive`, https://github.com/lgm645/aichive/issues/17 (still open).
- Base: b4a204ad6495f96bcf607742660812763b119788. Verified implementation: 7fdcfc60e88ef9288726d8f2867424cc91fdbe7c. Review the whole `origin/main...origin/feat/17-qna-revisions` range, including final Task/Evidence/ExecPlan metadata.
- Authority: [AGENTS](../../AGENTS.md), [workflow](../../docs/development/WORKFLOW.md), [SPEC D-01/D-07/D-08/D-09/D-10/D-11](../../docs/product/SPEC.md), [database rules](../../docs/database/RULES.md), [security rules](../../docs/security/RULES.md), this contract, linked ExecPlan/Evidence. Prior AI conversations are unnecessary.
- Focus: account/resource lock ordering and both first-answer/delete orders; expected UUID/no-op/atomic snapshots; immutable historical evidence and compensation; safe bounded DTOs/withdrawal/attribution; forward migration preservation/recovery; native HTTP/Edge ownership, confirmation and paging behavior.
- Accepted question policy: title/body editing after answers uses explicit guidance plus mandatory UI/server/RPC author confirmation. This is not objective topic proof; no AI/similarity rule or Moderation is implemented.
- Remaining limitations: previously published content/images remain public history; failed compensation can leave private unpublished artifacts without an automatic cleanup worker. Future adoption/helpful/currentness/reporting/moderation remains out of scope.
- Reproduction: ordinary checks use workflow memory settings. Actual runners require the dedicated local stack, pinned CLI and production server on guarded loopback `localhost:3100`; `tests/auth/integration/local-stack.ts` and `tests/notices/integration/local.ts serve` supply the local environment without disclosing keys. Apply forward migrations without reset; use the scoped `test:qna:revisions*` commands and related regression commands in Evidence. The browser runner requires installed Edge and uses generated disposable profiles.
- Independent review is NOT_RUN. Implementation candidate readiness does not imply review acceptance, merge or release.

Finalization: only these three task records follow the verified code SHA. This record cannot contain its own resulting SHA. Confirm the final remote head and its Harness quality run on [branch Actions](https://github.com/lgm645/aichive/actions/workflows/ci.yml?query=branch%3Afeat%2F17-qna-revisions) before STOP; the executor's final report supplies the exact final SHA/run. No code changes are permitted during that metadata confirmation without re-verification.
