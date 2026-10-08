# Member Verification execution plan

Purpose: implement [Task #11](../../harness/tasks/11-member-verification.md) on the independently confirmed merged Auth baseline. The Task owns acceptance and checkpoint; [Evidence](../../harness/evidence/11-member-verification.md) owns observed checks.

## Verified map and approach

`src/auth/account.ts` provides verifiedUser/requireAccount; Next pageAuth/routeAuth composes user JWT clients. Private accounts/member_verifications/account_capabilities and existing cleanup jobs live under auth_private. 001-007 are immutable. Auth withdrawal locks the stable account and denies access before provider cleanup. Fair claims in 006 prioritize never/least recently attempted jobs and SKIP LOCKED. Reuse these boundaries within auth rather than inventing a new global role or DB driver.

Add normalized private applications, proof reference/cleanup state and minimal events. RPCs return explicit minimal JSON DTOs instead of exposing private tables. Lock the account before the application for applicant/reviewer/withdrawal operations; state changes and member verification/deadlines/audit commit together. A partial unique index forbids concurrent pending applications. State/immutable-link/deadline checks are in PostgreSQL. Existing restricted state is independent, without new automatic restrictions.

Upload reservations precede object writes, expire quickly, and provide only random identifiers required for upload. Storage INSERT checks current ownership/reservation and prohibits overwrites; no applicant SELECT. Submitted proof viewing passes verified server identity and a current capability RPC before a narrow server-only signing adapter. Deny direct authenticated SELECT/signing so callers cannot choose arbitrarily long signed lifetimes. Actual reviewer reads use bounded signed access. Do not store signed URLs. MIME/size/sign TTL/retry/batch are documented adjustable technical defaults.

Unfinished reservations also receive cleanup deadlines; handle upload/cleanup races so late writes cannot orphan proof. Storage absence is safe idempotent success; durable claim tokens prevent stale worker acknowledgement. Due-time/backoff plus least-attempted ordering and SKIP LOCKED prevent failed jobs hiding new work. Expiry, proof cleanup and withdrawn history de-identification run from an operator-invoked worker, independently of UI visits. Preserve decided deadlines on withdrawal. Audit cleanup covers both applicant and actor linkage; never cascade-delete archive account/profile attribution.

## Ordered milestones

1. M0: actual GitHub merge/Issue/main CI/tree preflight; actual Issue and branch; Task/Evidence/plan; harness check; commit/push/remote confirmation.
2. M1: transactional forward model/capability/RLS/grants and constraints. Model migration failure/retry and immutable 001-007 checksum verification.
3. M2: create/minimal status/cancel/expiry RPCs, application transition tests and revoked reapplication denial.
4. M3: private reproducible bucket, controlled upload slots, MIME/size checks, bounded reviewer access and DTO privacy tests.
5. M4: reviewer queue/detail/approve/reject, competing decision guards and actual independent HTTP concurrency.
6. M5: claim/retry/complete maintenance, withdrawal hook, revoke and <=90-day de-identification. Regression for starvation, absent object, crash and existing decision deadline preservation.
7. M6: scoped applicant/reviewer UI and same-origin server mutation routes. Proxy private/no-store and current-account gates apply to the new routes.
8. M7: dedicated local PostgreSQL/Auth/PostgREST plus actual Storage enabled; synthetic users/capabilities only. Test actual upload/read/overwrite/delete/sign expiry, concurrent review, expiry/deletion/withdrawal/revoke, migration repeat/recovery. Clean only generated fixtures.
9. M8: full Task verification commands and dependency audits; evidence/counts; review own complete range; clean final remote checkpoint and exact HEAD CI. Stop with next action fresh-context independent review; no PR.

Each milestone uses relevant observed tests, scoped commit/push and remote SHA confirmation; checkpoint is not handoff. Ordinary full checks use safe memory notice DB. Real integration opts into the guarded repository local stack; administrative keys stay in memory and never in browser or tracked files.

## Recovery and boundaries

SQL versions are additive and transactional where appropriate. Failure aborts without silent collision cleanup; CLI skips recorded versions on retry. Disable feature routes or forward-fix after deployment; no destructive down migration. Preserve existing Auth/notices and stable identity. Local scratch restore targets randomly generated fixture DBs only. No production access/deployment/scheduler configuration in scope. Required human revoked-reapplication choice is recorded in Task; other actual policy ambiguities stop dependent work. Technical implementation can proceed without additional approvals within the approved scope.

## Implementation discoveries

Actual PostgreSQL deferred triggers execute after the RPC's definer context has returned; the approved-state consistency trigger therefore uses its own narrow definer context and empty search path. Late expiry/cancellation preserves earlier deletion deadlines through additive 013. Withdrawn reviewer linkage is purged as well as applicant linkage; failing proof jobs retain only random references after the 90-day history boundary.

Real browser testing exposed that Chromium isolates the cross-site proof frame in a separate renderer target, absent from the parent's frame tree. The integration test must inspect that target and verify the synthetic image actually renders; frame markup alone does not prove viewing. Keep the complete iframe sandbox. Human-approved exceptions are limited to Next.js 16.3.8 security patch and one trailing empty line in 008; record results in Evidence and preserve all prior SQL semantics.

## Independent-review PDF repair

The reviewed baseline has one MAJOR: permitted PDF cannot render in the complete sandbox even though signing and HTTP succeed. Freeze all independently passed DB/Storage/state/security/retention behavior. Reproduce the regression in real Edge, then choose MIME-specific UI from already-authorized proof metadata: images retain the full sandbox; PDFs use a stable protected app endpoint and noopener/noreferrer new-tab navigation into the native viewer on the short-lived Storage origin. Recheck current identity/capability/application on each access; never put a signed URL in reviewer HTML or persist it. Pre-submit PDF uses a local blob preview link, separate from submitted-proof read permissions. Verify actual PDF viewer load/page content, not HTTP alone; cover PNG/JPEG, denied identities/capability removal/malformed identifiers, invalid uploads, expired links and deleted proofs. Full regression and exact code/final metadata CI precede fresh-context re-review of Issue #11. No migrations, policies, dependencies, PR, merge or deployment change.

Actual repaired production browser matrix passed all 8 groups, including decoded native PDF page pixels and full-sandbox PNG/JPEG. Relevant Supabase 13 groups and Auth HTTP 4 passed; safe full regression passed 60 tests/19 files, 52 fixtures and both audits 0. Edge's alternate PDF engine needs rendered synthetic page pixels when it exposes neither upstream viewer load state nor accessibility text; HTTP 200 or embed presence alone never passes this assertion. Exact pushed-code and final metadata CI remain the final checkpoint steps; then stop for fresh-context re-review of Issue #11. See Evidence for the failing reviewed baseline, observed results and limits.
