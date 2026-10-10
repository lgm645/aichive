# Task #21: Revision-aware answer helpfulness

## Contract

- Issue: https://github.com/lgm645/aichive/issues/21
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-01, D-06–D-11 and D-17; human-approved 2026-10-10 revision/question policy supersedes the original semantic-edit gate.
- Outcome: eligible members set, switch or cancel a private vote on another author's current answer revision; everyone reads separate helpful/not-helpful counts and historical version counts, with accepted answers pinned and optional global helpful sorting.
- Base commit: b115a536318c61751b761c4ea40b7972219c80b0
- Dependencies: merged Auth/Verification/Notices/Q&A/revisions/acceptance and migrations 001–029.
- Allowed modification areas: `src/qna`, `src/app/qna`, new `supabase/migrations/030+`, focused `tests/qna`, migration hash inventory and owned integration fixture cleanup, relevant npm scripts, `supabase/README.md`, approved `docs/product/SPEC.md` policy corrections, this Task/Evidence/ExecPlan.
- Forbidden modification areas: migrations 001–029; unrelated Auth/Verification/Notices behavior, sources/scraping/feed identifiers/cooldowns, production/notice_all infrastructure or credentials, dependencies/runtime upgrades, CI security model, PROJECT_STATE progress records.
- Non-goals: D-09 reactions, D-17 moderation/reports/sanctions, reputation, AI or heuristic classification, notifications/PWA, timetable, deployment, independent review execution, PR creation/merge/Issue closure/branch deletion.
- Acceptance criteria:
  - AC-1: Answers alone offer `도움돼요` and `도움되지 않았어요`, with separate public counts. Guest/unverified users read but cannot vote.
  - AC-2: App and authenticated RPC derive active, confirmed, verified, unrestricted identity and deny self-votes (including own-question self-answers), guest/unverified/revoked/restricted/withdrawn/forged/impersonated actors. Question owner can evaluate others independently of acceptance. Public DTOs disclose no voter/provider IDs or private audit.
  - AC-3: One current vote per account/revision; set/switch/cancel, concurrent requests and exact replay cannot double count. Stored votes define counts, including zero; stale tokens/revisions conflict. Historical votes and ownership persist through withdrawal.
  - AC-4: Human explicitly approved all actual normalized persisted answer changes, including typos/wording, to produce a fresh zero-vote revision. Identical normalized re-save is no-op. Old content/evidence/votes remain publicly readable, with current revised-answer history guidance; new votes only on current revision. No author attestation, classifier or old-vote transfer. Editing remains available after votes/acceptance. Acceptance, accepted revision and changed-after-acceptance indication remain intact. Also approved: first answer permanently prevents ordinary question edit/delete, enforced in app/RPC under races; earlier question revisions remain readable. Reset abuse is acknowledged; no moderation is invented.
  - AC-5: Accepted answer pinned independently of helpfulness. Remaining answers default newest; optional helpful-count descending sorts the entire eligible set before bounded 20-row pages, with deterministic ties. Exactly-once regular composition, reliable has_more, direct/page/history navigation at 0/1/20/21/41+ and vote/sort changes.
  - AC-6: Votes never alter acceptance/currentness, report/hide/delete, restrict or confer reputation. No D-09 or D-17 implementation.
  - AC-7: Legitimately cast votes survive voter withdrawal in current/historical revisions; future writes denied. Preserve archive attribution/evidence/history; no other-voter or unbounded metadata access.
  - AC-8: Forward-only 030+, 001–029 immutable; preserve all prior content/IDs/times/revisions/acceptance/Auth/Verification/Notice data. Narrow grants/RLS, transactional races, populated forward/repeat, injected failure/rollback/retry and scratch dump/restore-forward. Locked install/audits/full tests/types/build/harness/52 fixtures/diff/secret checks, actual isolated Supabase/PostgREST, production localhost HTTP, disposable Edge at 390/320px and relevant regressions. Exact code SHA and final metadata SHA CI SUCCESS.
- Required verification: [safe workflow](../../docs/development/WORKFLOW.md); Node 24.11.1/npm 11.6.2, npm ci/audits/verify/fixtures; dedicated guarded local Supabase, provider/concurrency/migration recovery, production localhost:3100 HTTP and disposable Edge, affected regressions, pushed SHA equality and workflow_dispatch code/final metadata CI.
- Approval boundaries: revision/question gate satisfied by explicit user approval on 2026-10-10. Stop for new material policy/scope/architecture or production access. Independent review is separate after executor verification; no PR/merge/Issue closure/deployment authorized.
- ExecPlan: [21 plan](../../docs/exec-plans/21-qna-helpfulness.md)
- Evidence: ../evidence/21-qna-helpfulness.md

## Checkpoint

- State: ready-for-review
- Branch: feat/21-qna-helpfulness
- Last remote checkpoint SHA: 5a7a1f66dff17d9defa65c3a7c68e67088fb3b4c
- Last verified commit SHA: 5a7a1f66dff17d9defa65c3a7c68e67088fb3b4c
- Last completed milestone: all AC-1–AC-8 executor checks passed: actual helpfulness provider/recovery/production HTTP/Edge, six mobile screenshots, all 18 affected live regression suites, final safe verify (140 tests/types/build/harness/52 fixtures), scope/secret/protected migration checks, exact canonical 32-version ledger and zero generated Q&A/vote/scratch leftovers with immutable guards enabled. Owned app and Supabase stopped with backups preserved. Exact code CI SUCCESS: https://github.com/lgm645/aichive/actions/runs/38024880337.
- Next exact action: publish this metadata-only checkpoint and confirm its exact-head CI, then STOP. A separately authorized independent reviewer should read Issue/Task/Evidence/canonical documents and review the full main-to-feature range before any PR stage.
- Blockers: none
- Checks still required: exact metadata-only HEAD CI confirmation after this record is committed (remote run is authoritative); independent review and any reviewer-selected reproductions are a separate NOT_RUN stage. PR creation, merge, Issue closure and deployment remain unauthorized.

## Implementation discoveries

- 2026-10-10: 025 immutable answer snapshots already track every actual persisted body/type/source/period/evidence change; 026 normalized no-op retains revision/timestamps. No semantic classifier exists. Human approval removes classification/epoch ambiguity: revision is the evaluation boundary.
- 2026-10-10: writer identity locks account/verification/restriction. Vote follows parent KEY SHARE then answer SHARE, compatible with acceptance and conflicting with edit UPDATE. Per-actor expected-event token protects switching/cancellation/ABA independently of current revision checks.
- 2026-10-10: keep old RPC arities as newest wrappers; new explicit sort arities have no defaults to avoid PostgREST overload ambiguity. Ranking/navigation must share the same pin exclusion and ordering.
- 2026-10-10: voter-only unknown archive attribution still leaves existing Auth cleanup pending. The live fixture explicitly establishes synthetic `none` only after checking that baseline; implementation does not invent an Auth attribution/cleanup integration.

## Independent reviewer input

- Repository: lgm645/aichive; Issue #21; branch feat/21-qna-helpfulness. Base is the Contract's full main SHA; review HEAD is the latest remote-confirmed branch head, including policy/documentation commits. Verified application/test snapshot is 5a7a1f66dff17d9defa65c3a7c68e67088fb3b4c; later checkpoint is metadata only.
- Read AGENTS.md, docs/development/WORKFLOW.md, docs/product/SPEC.md, docs/architecture/OVERVIEW.md, docs/database/RULES.md, docs/security/RULES.md, this contract, linked Evidence and ExecPlan. Prior conversations are unnecessary; approved cosmetic-inclusive reset and first-answer question lock are recorded here and in SPEC/Issue.
- Check the full base-to-HEAD range against every AC and forbidden area. Focus on request-derived eligibility/privacy, current-revision/event-token races and replay, historical/withdrawn counts/evidence, accepted snapshot/pinning, global sort before paging/navigation, first-answer edit/delete locking and additive rollback/restore.
- Known limits: small edits can reset current counts under the approved policy; no semantic classifier or D-17 response exists. Offset pages can move between requests. Existing unpublished evidence compensation has no orphan worker; unknown voter-only archive attribution keeps existing Auth cleanup pending. Actual live evidence is Windows/Edge/loopback, while CI is Linux/in-memory.
- Executor STOP boundary: independent review NOT_RUN; no PR/merge/Issue closure/deployment. These remain separate authorized stages.

Use the [workflow](../../docs/development/WORKFLOW.md). SHA fields describe earlier confirmations; final remote HEAD is authoritative.
