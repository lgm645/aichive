# Issue #17 execution plan

Purpose: implement [Task #17](../../harness/tasks/17-qna-revisions.md) as a reviewable revision foundation while preserving the merged archive and isolated development boundary. Acceptance and live observations belong to the linked Task and [Evidence](../../harness/evidence/17-qna-revisions.md).

## Verified starting facts and interfaces

Main/fetched origin/main is `b4a204ad6495f96bcf607742660812763b119788`; the starting tree is clean. Node is 24.11.1 and npm is 11.6.2. Docker reports Linux and the pinned Supabase CLI is 2.120.0. No local containers were running at preflight.

`src/qna/public.ts` owns allowlisted DTOs; `read.ts` maps bounded public RPC results; `write.ts` validates/gates writes and compensates failed evidence uploads. `request.ts` bounds and validates native forms. `src/app/qna` composes scoped SSR Auth clients and same-origin private/no-store route handlers. `src/platform/qna` owns decoder/policy and privileged upload-only adapter. Migrations 014–017 define private questions/answers, public RPC reads, author snapshots and published-only evidence storage. Auth-owned `qna_writer_identity` serializes identity/lifecycle/verification/restriction changes. Existing tests use PGlite memory fixtures and explicitly local provider/HTTP/browser suites.

## Approach

1. Add forward schema with per-resource current version, immutable initial/backfilled and later snapshots, stable revision UUIDs, timestamps and coherent typed answer evidence. Preserve existing IDs/content/publication dates/attribution. Use narrow private triggers/helpers to ensure current row and snapshots cannot partially diverge.
2. RPC edits derive author identity, lock account then resource, enforce expected revision, validate normalized fields/type constraints and write current/snapshot in one transaction. No-op saves return the existing revision. Unanswered deletion locks question FOR UPDATE, checks any answers, and preserves evidence artifacts safely; no answer deletion RPC.
3. Add 20/page history RPCs with public allowlists and stable version ordering. Evidence read supports a specific public revision; current evidence URL remains compatible. Storage read only accepts attached evidence linked to extant published archive content. Replacement uses a fresh upload slot/upsert=false; failure abandonment uses the existing locked compensation boundary.
4. Compose author edit/delete controls, versioned native forms, edited times and public history screens. Stale submissions show a safe conflict message and require reloading. Apply only the human-confirmed topic method after replies. No voting/adoption semantics are inferred from content revision numbers.

## Milestones and observations

1. Preflight + Task/plan/evidence checkpoint. Observe main CI and run locked install in explicit memory-safe environment. Start only repository's isolated local stack; never reset existing data.
2. Schema/RPC/read boundary checkpoint. Add memory tests for backfill, permissions, stale/no-op writes, immutability, transitions, DTO privacy and deleted-parent evidence. Pin new normalized migration hashes; prove 001–024 unchanged.
3. Feature/UI checkpoint. Validate forms/service compensation and real local provider tests, including independent connections for first-answer/delete and edit/edit races, withdrawn attribution and storage bypasses.
4. Verification checkpoint. Apply ledger migration twice; use synthetic isolated backup/recovery and failure/retry tests. Run production HTTP flows, Edge/mobile UI and Auth/Verification/Q&A/Notice regressions. Run full audit and production audit, all deterministic checks and final exact-head CI.
5. Evidence-only checkpoint. Inspect the entire `origin/main...HEAD` range, publish clean remote checkpoint, observe metadata-head CI and leave independent review input: repository, Issue, base/head, canonical documents, Task, Evidence and remaining limitations. Stop without PR/merge/closure/deployment.

## Risks, retry and recovery

All new DDL is transactional forward SQL. Failed application must roll back, preserve existing rows and be investigated before retry. Supabase ledger reruns skip applied versions; raw SQL repeats must refuse rather than overwrite. No destructive down/reset is permitted. If incompatible, disable new editing/history surfaces and repair via reviewed forward migration or isolated verified backup recovery, preserving archive tables and assets.

Lock ordering is account -> question -> answer/upload. First-answer creation already holds question KEY SHARE; deletion needs FOR UPDATE. Edit version checks occur after locking. History immutability requires dedicated guards without blocking synthetic fixture cleanup or approved future privacy moderation accidentally; user roles remain ungranted. Published upload references never become abandonable after replacement. History exposes only snapshots and live withdrawal status, never private account identity. Offset bounds/20-page UI are explicit and deterministic; no unlimited history reads.

## Changes to approach

- 2026-10-09: human approved title/body editing after replies with topic guidance and mandatory confirmation checked in UI/server/RPC. Check existing answers after the question lock, so a reply arriving after the edit form was opened still requires confirmation. This attestation is not semantic proof; preserve history and leave reporting/moderation to its own Issue.
- 2026-10-09: migrations 025/026 have been applied and remotely checkpointed. Any subsequent persistence correction uses a new forward migration. Real provider, production HTTP and populated scratch recovery checks now supplement the memory tests; no existing local database was reset.
- 2026-10-09: 027 refreshes existing attribution/reservations after permitted deletion under the same account lock, preserving active and surviving public identity. It also provides the safe current-answer page for newest-first navigation without changing original creation order. Both corrections have memory/provider/HTTP/Edge evidence.
- 2026-10-09: user expressly approved the repository's disposable headless Edge convention when the connected browser tool could not expose Edge. New revision Edge six groups and existing Q&A Edge seven groups passed, including 390px viewport and historical image decode. No personal profile was used.

## Observed outcome and next gate

Verified implementation is `7fdcfc60e88ef9288726d8f2867424cc91fdbe7c`; exact Harness quality CI succeeded. All local acceptance observations, preserved failures/repairs, recovery and limitations are in Evidence. Only Task/Evidence/ExecPlan metadata follows it; confirm that head's own CI before STOP. Independent review is the next separate gate and has not been requested or performed. The Task supplies a fresh-context input set; do not treat implementation verification as review/merge/release acceptance.
