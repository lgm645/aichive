# Issue #19 execution plan

Purpose: implement [Task #19](../../harness/tasks/19-qna-acceptance.md) as D-10 question-author acceptance, preserving the existing revision archive. Observed results belong to [Evidence](../../harness/evidence/19-qna-acceptance.md).

## Starting facts and interfaces

Exact main `5df7a3f0ed05688608af07b9244c3fc18a203e82` is clean, remote-confirmed and CI SUCCESS. PR #18 is merged and Issue #17 closed. Node/npm match repository pins. Dedicated local Supabase uses `aichive-auth-development`; only guarded loopback tests are authorized.

`src/qna/public.ts` is the public DTO boundary; `read.ts` maps RPCs; `write.ts`/`revisions.ts` gate user-scoped mutations. `request.ts` bounds strict native forms. `src/app/qna` composes SSR clients and same-origin private/no-store actions. SQL 014–027 defines private content, coherent immutable revisions, published historical evidence and stable attribution. Local runners obtain generated keys only in memory and remove synthetic fixtures. No new provider/dependency is needed.

## Approach and milestones

1. Forward 028 acceptance model/actions: one current row per question, private append-only transition events with previous/new exact revision FKs, database-derived actor, writer locks and expected-state compare. Replay/no-op is idempotent; stale competing changes conflict. Preserve content/revisions; restrictive references keep historical targets available. Verify SQL in memory, permissions and hashes.
2. Forward 029 public composition: explicit pinned answer + accepted revision metadata; separate 20-row regular pagination excluding pinned ID, creation-order navigation and direct accepted snapshot RPC. Public badge and subtle changed-after-selection indicator use revision identity; do not invent semantic classifiers or truth claims. History audit stays private; snapshot is existing public content. No moderation tables are invented; document restrictive retention and public-read filter extension boundary.
3. Services/forms/UI: owner controls, expected acceptance event token, safe feedback, accepted snapshot link, regular and pinned answer rendering, continued edit/new-answer flows. Tests independently assert stored and visible behavior, forged input and no private fields.
4. Guarded live verification: install with lock; full unit suite/types/build/harness/fixtures/audits; start local stack with suppressed generated keys, apply/repeat all forward migrations; provider concurrency/authorization, populated scratch rollback/retry/backup-forward, production HTTP and headless Edge at 390/320px; related Q&A/Auth/Verification/Notice regressions sequentially. Stop owned Next server before build and preserve local stack backups.
5. Scoped final code commit/push/remote confirmation, dispatch exact code CI and wait for SUCCESS. Record actual observations, reviewer reproduction instructions and limitations; final metadata commit/push, exact HEAD CI SUCCESS, clean local/remote match; report and stop for separate fresh-context independent review. Never create PR/merge/close Issue/deploy.

## Locking, retention and recovery

Writer identity locks serialize withdrawal/revocation/restriction. Acceptance acquires parent NO KEY UPDATE (serializes other acceptance and question updates; compatible with existing edit KEY SHARE), then target answer SHARE (serializes exact revision selection with editing). Expected prior event UUID prevents lost updates, including ABA; null represents no prior event only for initial state. Cancel keeps a state token, avoiding null ABA. Repeat matching current selection is no-op only when expected token matches or is a replay of that transition's prior token; never silently overwrite a competing selection.

History is private, indefinite archive transition evidence with stable archive actor identity; never includes email/proof/Auth UUID in public DTO. Existing withdrawal unlinks provider identity but retains stable archive account; use that boundary. Restrictive historical answer/revision references prevent hard deletion of accepted evidence; future approved moderation must hide content and filter public RPCs while retaining events, not cascade them away.

All migrations are transactional/additive; failed application leaves ledger unchanged. Retry canonical SQL through pinned CLI; raw repeated DDL is not migration tracking. Back up generated scratch baseline and restore into another generated database, never over the populated project. Recovery is forward repair while preserving archive; no destructive down/reset. Material scope or policy change requires human decision; normal technical choices remain within Issue #19.

## Approach changes

- Implementation through 56a6a4b completed the planned schema/RPC/services/UI and provider/recovery suites. Account usage exhaustion interrupted the remaining verification; read-only recovery found clean local/remote 56a6a4b and unchanged main. Continuation added HTTP/Edge runners and operations documentation without rewriting application or schema source.
- Native browser tests must follow current pagination after cancellation: an old pinned answer returns to a later ordinary page. Keyboard simulation activates the correct disposable target and sends standard Enter text. These runner corrections did not change acceptance semantics.
- Local acceptance provider/HTTP/Edge and revision regressions pass, including visual inspection at 390px/320px. Sequential existing Q&A/Auth/Verification/Notice and repeated populated recovery also pass. Code checkpoint a74b5f3b39125ed130b7a1867a1cf399f887a00a has exact CI SUCCESS; observations are in Evidence. Own fixtures/profiles and scratch databases were cleaned, the owned HTTP server stopped and dedicated Supabase stopped with default backups preserved.
- Only Task/Evidence/ExecPlan metadata follows that code checkpoint. Push without rewriting and verify final metadata HEAD CI/remote equality and clean worktree externally before STOP; a committed document cannot contain its own resulting SHA. Independent-review inputs and remaining technical limitations are in the Task. Fresh independent review remains explicitly separate; no PR, merge, Issue closure, branch deletion or deployment is authorized.
