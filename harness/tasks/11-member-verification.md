# Task #11: Member Verification workflow

## Contract

- Issue: https://github.com/lgm645/aichive/issues/11
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-04/D-05/D-06/D-17; human implementation request. Human decision 2026-10-08: revoked members cannot reapply in MVP; revoke does not automatically restrict other account activity. SPEC is immutable in this task.
- Outcome: Eligible members submit private temporary proof; designated human reviewers decide atomically; scheduled cleanup enforces expiry/privacy without destroying archive identity.
- Base commit: afa896ad81ea1d5a2fe9af5e7e892a7f25618467
- Dependencies: merged Issue #9 / PR #10; existing Supabase Auth/SSR, stable account and capability model.
- Allowed modification areas: src/auth, src/platform/auth, scoped src/app verification routes/UI/navigation and proxy; supabase forward migrations/config/runbook; tests/auth fixtures and verification tests/integration; package scripts only when necessary; this Task/Evidence/ExecPlan.
- Forbidden modification areas: docs/product/SPEC.md; existing pushed migrations 001-007; notice schemas/scrapers/feed behavior; production/notice_all infrastructure or credentials; unrelated dependencies/design.
- Non-goals: Q&A/subscriptions/timetable, general admin management, OCR/AI decisions, production scheduler/deployment; PR creation/merge/deploy expressly prohibited for this session.
- Acceptance criteria:
  - AC-1: Separate current verification/application/restriction/capability/lifecycle axes; immutable ownership; one pending application; eligible unverified applicants only, revoked reapplication denied; cancellation/expiry/rejected reapplication work.
  - AC-2: Reproducible private bucket and random paths; applicant insert without raw read/update/delete; cross-user/anonymous/admin/bypass denied; only active reviewer obtains short-lived proof access; safe configurable type/size limits.
  - AC-3: Reviewer-only queue/detail/decisions; atomic approve plus verified state and reject plus notice/deadline; exactly one concurrent decision; wrong/stale/forged identities denied by server and DB.
  - AC-4: Pending expires after 30 days; decided proof deleted within 7 days; cancel/pending withdrawal immediate target; decided withdrawal preserves deadline. Fair idempotent retry/crash recovery and observable runnable maintenance worker independent of visits.
  - AC-5: Reviewer revoke changes verification only; withdrawal prevents review and preserves archive/nickname attribution. Minimum audit has no proof/PII/permanent URL; withdrawal-linked verification history deleted or de-identified within 90 days, including withdrawn reviewer linkage.
  - AC-6: Minimal applicant/reviewer/public responses and authenticated applicant/reviewer UI; current-account/server identity gate reused; no client-controlled privilege or stored signed URL.
  - AC-7: Forward migrations preserve existing data, constraints/RLS/grants and safe rollback/recovery; actual local Auth/PostgREST/PostgreSQL/Storage/concurrency/cleanup negative tests observed.
  - AC-8: Full required checks, actual test/fixture counts, exact-head CI, concise commit-specific evidence, clean local/tracking/actual remote checkpoint. Next action is fresh-context independent review.
  - AC-9: Resolve independent-review MAJOR on dbdbd8ad16f5705676292417041e13f6e61cff2a: valid allowed PDF preview and reviewer native viewing actually render in production-mode Edge/Chromium; preserve full image sandbox and all existing authorization/Storage/retention policies. Actual PDF/PNG/JPEG, admin/anonymous/member/revoked capability/manipulated identifier/expired signed/deleted proof and invalid upload regressions pass. No schema/migration/policy/dependency redesign in this repair.
- Required verification: Node 24.11.1/npm 11.6.2; npm ci --no-audit --no-fund; npm audit --json and npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; git diff --check origin/main...HEAD; dedicated loopback local Supabase integration. Ordinary checks use DB_DRIVER=pglite/PGLITE_DATA=memory://, unset DATABASE_URL and NEXT_TELEMETRY_DISABLED=1; no scraping.
- Approval boundaries: actual eligibility/product-right ambiguity, scope/architecture expansion, production access; required ambiguity resolved above. Technical security defaults are adjustable implementation decisions, not new SPEC policy.
- Explicit human exceptions 2026-10-08: update Next.js 16.3.6 to exactly 16.3.8 and its matching bundled dependencies for security only; remove only the final blank line from this Issue's pushed 008 and update its checksum. SQL content and 001-007 remain immutable.
- ExecPlan: [plan](../../docs/exec-plans/11-member-verification.md)
- Evidence: ../evidence/11-member-verification.md

## Checkpoint

- State: ready-for-review
- Branch: feat/11-member-verification
- Last remote checkpoint SHA: 7295b2526f40a7d77d3de6639c8a9938a0ff3fbb
- Last verified commit SHA: 7295b2526f40a7d77d3de6639c8a9938a0ff3fbb (exact code-head Harness quality CI SUCCESS; all required local repair checks PASS)
- Last completed milestone: PDF MAJOR RESOLVED by actual native production Edge rendering. Final proof-browser 8 groups, relevant Supabase 13 groups and Auth HTTP 4 groups PASS; full local checks PASS with 60 tests/19 files, 52 harness fixtures and both audits 0. Exact new code-head CI SUCCESS; local/tracking/actual remote 0/0 and clean. Synthetic application/proof/event/Storage counts 0; owned server and dedicated stack stopped with preserved volumes.
- Next exact action: fresh-context re-review of Issue #11
- Blockers: none; no schema/migration/policy/dependency change in this repair. No PR, merge or deployment.
- Checks still required: fresh-context re-review of Issue #11. Final Task/Evidence-only HEAD CI and clean remote confirmation are recorded in Issue #11 / branch Actions after this record is committed and must PASS before this executor stops; a record cannot contain its own resulting SHA.

## Implementation discoveries

- 2026-10-08: PR #10 merged via squash to base SHA; Issue #9 closed completed. Local main/origin/main/actual GitHub main equal; tree equal to old local feat/9-auth-account-profile ca6b0e8bf3d3dfc0a3a201f0195dfed50da087ba. Old remote feature branch absent. No commit-ancestry merge inference used.
- 2026-10-08: Existing docs/PROJECT_STATE.md still lists Auth as not implemented, while actual merged code/ADR/migrations establish it. Code is authoritative; do not store feature progress there.
- 2026-10-08: Existing capability table uses text values; use verification_reviewer explicitly, without treating admin as equivalent. Applicant operation identity comes from auth.uid()/verified server identity.
- 2026-10-08: Connected GitHub tool returned 404 for private repository; existing Git credential-backed REST access works. No credential values were printed or persisted. Default shell sandbox fails before execution with ACL helper error; authorized scoped commands run through escalation.

Use the [workflow](../../docs/development/WORKFLOW.md).

- 2026-10-08: M7 partial: actual workflow suite 13 groups passed on M6 implementation; real 008 failure/rollback/retry and existing Auth/provider regressions passed. Added forward 013 after own full-range inspection to preserve past expiry/cancel deadlines and enforce terminal proof immutability. Browser UI and final 013 workflow rerun outstanding.
- 2026-10-08: M7 completed after 013 and approved Next.js patch. Final live verification 13 groups, provider 7, HTTP 4 and browser 8 passed; all 58 model/unit tests and 52 harness fixtures passed. Browser failure was separate-renderer instrumentation, corrected without sandbox relaxation. See Evidence for failures/approvals and exact observations.
