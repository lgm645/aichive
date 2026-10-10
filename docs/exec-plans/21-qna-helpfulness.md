# Issue #21 execution plan

Implement [Task #21](../../harness/tasks/21-qna-helpfulness.md); observed checks belong to [Evidence](../../harness/evidence/21-qna-helpfulness.md).

## Starting facts and policy

Exact main b115a536318c61751b761c4ea40b7972219c80b0 is clean, remote-confirmed and push CI SUCCESS. Issue OPEN; no feature branch existed before approved creation. Runtime matches repository pins. Ordinary verification uses memory PGlite; actual tests use only dedicated guarded loopback Supabase. No production access or destructive reset.

Human approved on 2026-10-10: all actual answer edits create a revision with fresh counts, including cosmetic edits; normalized identical submissions are no-op. Historical counts/content stay readable, current page links prior evaluations, only current revision receives new votes. No semantic judgment/attestation. First answer forbids ordinary question edit/delete. Reset-by-small-edit abuse is a documented limitation for a future moderation task, not an automatic action.

## Approach and milestones

1. Update canonical policy and Issue contract with the explicit approval, add Task/Evidence/plan, push and confirm a recoverable documentation checkpoint.
2. Add transactional 030 private append-only vote events and per-account/revision state. Derive writer identity; reject self/stale revision; acquire parent KEY SHARE then answer SHARE. Expected event supports no-op/exact replay/switch/cancel without ABA overwrite. Counts derive from current stored selections, no drift-prone cached counter. Restrictive stable account/revision FKs preserve history/withdrawal. No raw table or other-voter RPC grants.
3. Add 031 allowlisted counts/self-selection DTOs, historical counts, sorted composition and navigation. Shared SQL ranking orders all regular answers before slicing; accepted answer remains separate. Keep old RPC arities as newest wrappers and explicit required sort in new arities. Historical reads expose aggregate counts only, not votes/actors/tokens.
4. Add 032 question edit lock after first answer, keeping compatibility signature but denying attestation bypass. Update services/native bounded same-origin forms, sort/paging/history links, accessible current-only vote controls and revised-answer notice. Preserve Auth/Verification/Notice/acceptance and evidence behavior.
5. Add meaningful memory and live tests: eligibility/privacy/replay/ABA/withdrawal, held edit-vote and eligibility races, all page boundaries/sorts/history, question-first-answer race, populated migration failure/ledger/retry/repeat and pre/post-vote dump/restore. Adapt prior revision regressions only for approved question locking; retain evidence/answer/acceptance regressions.
6. Locked install/audits, all tests/types/build/harness/52 fixtures, guarded actual provider/PostgREST, production HTTP and disposable Edge (390/320px), related regressions, diff/protected migrations/secret checks. Stop owned app before builds; cleanup only generated synthetic objects and preserve backups.
7. Scoped code commit/push, exact code CI SUCCESS; write observations and independent reviewer input, metadata commit/push and exact final CI SUCCESS. Confirm clean worktree/local/remote equality. STOP for the user's separate independent review; no PR/merge/Issue closure/deployment.

## Safety, recovery and limitations

All forward SQL is transactional. Failed migration leaves state/RPC/schema/ledger unchanged; retry canonical forward SQL. Ledger repeat skips applied versions. Test restores target only generated scratch databases, never repository database. No destructive down/reset. Existing immutable revisions/evidence/acceptance events remain intact and old migrations never change.

Writer eligibility locks serialize withdrawal/revocation/restriction. Shared answer lock establishes the exact evaluated current revision, conflicting with editing; a delayed old-page vote conflicts rather than applying to new content. Per-account writer lock serializes that account's switches/replays; different voters can proceed concurrently. Public reads use current Auth-derived self fields, while historical counts never expose private actors.

Offset paging is deterministic within a snapshot but does not freeze multiple requests during edits/votes/selection changes. Current revision can be reset by a small edit under the approved policy; preserved history and clear current notice expose the change but do not constitute abuse detection. Existing unpublished image compensation has no orphan worker. Future moderation must preserve history and filter all public content/evidence reads consistently.

## Approach changes

- Policy gate was explicitly resolved before implementation. Earlier cosmetic-preservation/answer-lock proposals are superseded; no such classifiers or answer locks will be implemented.
- Initial memory SQL execution caught a reserved `position` output name; ranking now uses `rank_no`. All 140 memory tests pass. Windows production build needs authorized normal host permission for Turbopack junction creation; the identical safe build succeeded after the sandbox failure.
- First checkpoint CI rejected an unsupported Task State value; the record now uses the existing vocabulary, with no harness change. Replacement exact code CI passed every step.

## Executor completion and handoff

Application/test implementation and all executor checks are complete at 5a7a1f66dff17d9defa65c3a7c68e67088fb3b4c. Evidence records actual helpfulness provider/recovery/production HTTP/Edge, all 18 related live regressions, six mobile visual inspections, final 140-test safe verify, frozen migrations/scope/privacy, canonical ledger and cleanup. The owned app and dedicated stack are stopped with backups preserved. Code CI is SUCCESS; this metadata-only checkpoint still requires exact-head CI before reporting handoff.

Task is ready-for-review with full base/HEAD inputs and known limitations. STOP after metadata publication/CI; independent review, PR creation, squash merge, Issue closure and deployment remain separate unstarted stages. No automatic merge authorization exists.
