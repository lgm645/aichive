# Task #28: auditable warnings and community restrictions

## Contract

- Issue: https://github.com/lgm645/aichive/issues/28
- Parent policy: https://github.com/lgm645/aichive/issues/27
- Deferred administrator capability governance: https://github.com/lgm645/aichive/issues/29
- Product requirement/decision: docs/product/SPEC.md D-01, D-05, D-06, D-07, D-17; precise approved Stage A policy and exceptions in Issue #28.
- Outcome: Scoped account_sanction_manager may issue non-restricting warnings, manually apply/lift a single community-wide activity restriction, and process affected users' appeals. Actor/target/action/reason/timestamps and original history are private and immutable; restricted users retain account/self-remedy/read rights. No auto-sanctions or login bans.
- Base commit: 78bf0c589be065482b1e260c872d132a96a3b2f9
- Branch: feat/28-account-sanctions
- Dependencies: Merged Auth/Verification/Notices/Q&A through Issue #25 and migrations 001–040.
- Allowed modification areas: This Task, Evidence, ExecPlan, narrowly corresponding approved SPEC clarification; limited src/auth, src/app/account, new src/admin and src/app/admin as needed; minimal src/qna and src/notices guard/referral changes only after path inventory; scoped tests/auth, tests/qna and tests/notices; new supabase/migrations/041+ and additive migration hash entries.
- Forbidden modification areas: Existing migrations 001–040 and their hash entries; unrelated Auth, Verification, Notices, Q&A semantics; notice scraper/source IDs/first_seen_at/links/cooldown; dependencies/lockfile/runtime/GitHub workflows without a new approval; Production/notice_all, personal databases, existing backups, full raw logs, service-role client access. No reset/force-push/destructive cleanup.
- Non-goals: Automatic restriction from reports/warnings/votes; timed/expiring or permanent bans; login suspension; granular permission matrix; administrator capability grant/revoke interface; unrestricted member/email search; user hard deletion; sanctions directed at privileged/capability-holding accounts pending separate approval; Production deployment.
- Acceptance criteria:
  - AC-1: Inventory every actual existing restriction/capability check and write across SQL, RPC, HTTP, UI, Auth, Q&A/Revision/D09-D11/Issue25, Notices and administrator routes. Produce complete actor x action x resource permission matrix.
  - AC-2: Only active unrestricted holders of explicit account_sanction_manager capability may issue/retract warnings and apply/release restrictions on trusted ordinary targets. Warning does not change permissions. Forgeries, stale forms, self-target, revoked authority and replay/ABA denied.
  - AC-3: Global restricted Boolean remains the canonical enforcement state, with immutable separate dated action audit, versioned current state and conflict-safe manual release; no automatic expiry. Race-safe for multiple moderators and withdrawn targets.
  - AC-4: Restricted members can log in, read public notices/Q&A, maintain existing notice subscriptions and their own profile, recover account credentials, withdraw, view safe sanction reasons, appeal, and request own content-action recourse; cannot mutate Q&A create/edit/delete, acceptance, currentness/helpfulness, reports/supplements, new notice-source requests, or privileged administrator actions. Verify direct SQL/RPC/Next routes, not UI hiding alone.
  - AC-5: Distinct restriction actions each permit one first appeal by active subject, even when restricted/revoked/unverified. Exact retransmission idempotent, separate from report quota. Private manager review/closure, safe owner outcome, no auto release. Mobile accessibility at 390/320.
  - AC-6: Restriction and warning targets come from trusted existing public-context report referrals, not unrestricted account enumeration. No reporter identity/private moderation notes/raw verification proof leaked to new role. Hold on all privileged-target sanctions and any elevated bootstrap/grant.
  - AC-7: Forward-only 041+ migration with explicit least-privilege grants/RLS, qualified SECURITY DEFINER search_path, immutable audit, safe locking, protected 001–040 bytes and populated rollback/retry/restore tests; preserve Q&A and subscription history and current verification state.
  - AC-8: Actual isolated Supabase/PostgreSQL and Next HTTP/Edge positive/negative, revoke, concurrent sanction/appeal, session, replay and ABA tests. Complete regressions for Auth, Verification, Notices, Q&A revisions/images, D09/D10/D11 and #25 moderation.
  - AC-9: Pinned npm ci/Harness fixtures/full tests/typecheck/build/full+production audit, scoped secrets/hash scans, exact code SHA and final HEAD SHA CI, clean remote checkpoint and truthful Evidence; independent fresh-context security review before PR.
  - AC-10: Explicit STOP for unapproved privilege/PII/architecture change, ability to sanction admins, bootstrap/recovery, retention-deletion or deployment. Hosted CDN remains NOT_RUN until separately tested.
- Required verification: Safe DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, telemetry disabled for ordinary checks. Actual guarded loopback synthetic Supabase/PostgreSQL and browser for security; no production or notice_all.
- Approval boundaries: Stage A policy is human-approved, but privileged-target sanctions, operator grant of initial account_sanction_manager, capability_manager bootstrap/recovery, scope expansion, exact retention policy, production actions and PR/merge remain separate gates. Stop and request approval if encountered.
- ExecPlan: ../../docs/exec-plans/28-account-sanctions.md
- Evidence: ../evidence/28-account-sanctions.md

## Checkpoint

- State: ready-for-review
- Branch: feat/28-account-sanctions
- Last remote checkpoint SHA: 912f97fb75b914df867f7afdd5208aa967d5daf1 (code checkpoint pushed; exact remote SHA confirmed).
- Last verified commit SHA: 912f97fb75b914df867f7afdd5208aa967d5daf1 (local/actual verification in Evidence; exact Linux CI success: https://github.com/lgm645/aichive/actions/runs/38501797344).
- Last completed milestone: M0–M5 implementation and required self-verification complete: 189 tests, Harness52, typecheck, build, both zero-vulnerability audits, actual sanctions/HTTP/Edge 390/320, all provider/HTTP/browser/migration/security regression suites, protected001–040 and cleanup checks. Code CI passes; this next checkpoint changes only the three task documents.
- Next exact action: Push the evidence-only checkpoint, verify CI at its exact final HEAD, then STOP ready-for-review. The next development session must be an independent security review of base 78bf0c589be065482b1e260c872d132a96a3b2f9 through the final remote branch HEAD, using this contract, ExecPlan and Evidence.
- Blockers: None for completed self-verification. Production bootstrap/capability grants and privileged-target sanctions remain excluded, not prerequisite work. Generated isolated services are stopped with volumes/backups preserved.
- Checks still required: Final document-head CI is checked after this commit and reported with its exact SHA; a document cannot contain its own resulting SHA/CI receipt. Independent fresh-context security review remains NOT_RUN and required. Hosted CDN is NOT_RUN; PR/merge/Issue closure/branch deletion/production remain unauthorized.

## Implementation discoveries

- 2026-10-13: Existing operational_restrictions.restricted and account_capabilities live in auth_private. Current #25 user reports do not sanction accounts automatically.
- 2026-10-13: D-17 approve-by-function capability model and revoke/sanction separation; capability administration is separately gated by Issue #29.
- 2026-10-13: Existing writer/reporter/notice-request account locks can serialize new sanctions; reviewer, notice-manager, Q&A moderator and both service-only moderator evidence delivery checks omit actor restriction. Own content recourse deliberately permits restricted active owners. Exact paths and proposed remedies are in ExecPlan M0.

See docs/development/WORKFLOW.md. Do not record secrets, private log bodies, raw proofs or invented test results.
