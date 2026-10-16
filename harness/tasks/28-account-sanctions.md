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
- Forbidden modification areas: Existing migrations 001–043 and their hash entries (2026-10-15 repair baseline); unrelated Auth, Verification, Notices, Q&A semantics; notice scraper/source IDs/first_seen_at/links/cooldown; dependencies/lockfile/runtime/GitHub workflows without a new approval; Production/notice_all, personal databases, existing backups, full raw logs, service-role client access. No reset/force-push/destructive cleanup. Independent review originals under .recon/issue28-independent-20261014 are immutable.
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
  - AC-11 (2026-10-15 approved F-01 repair): Reproduce independent P2 FAIL at f35fc9691da715a2bb5df3c3e6328800f5863714. For verification_reviewer, notice_source_manager and qna_moderator, every existing administrator mutation must compare form-snapshotted grant_version and sanction_version under live DB authority/locks. Both ABA sequences reject saved forms; fresh forms work. Preserve current scoped reads and self-remedies.
  - AC-12: No tokenless/old-signature/overload EXECUTE bypass. Reject absent, malformed, duplicated, swapped, mixed or stale tokens without state/audit changes; resource/action preconditions prevent overwriting subsequent administrator work. Preserve #25 visibility/hide-action fences and approved Policy B. Test live revoke/restrict/withdrawal and competing actors with actual PostgreSQL and HTTP.
  - AC-13: Forward044+ only, unchanged001–043/hash entries/role assignments/data. Recheck STABLE/VOLATILE, populated failure/retry/restore, current regression groups, pinned quality/2 audits/scans and exact code/final document HEAD CI.
  - AC-14: Preserve historical REVIEW FAIL and reviewer originals; record repair results separately. Stop ready-for-review (ready-for-re-review in the Issue) for a new independent Reviewer. Self-verification cannot supersede REVIEW FAIL; no PR/merge/production authorization.
- Required verification: Safe DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, telemetry disabled for ordinary checks. Actual guarded loopback synthetic Supabase/PostgreSQL and browser for security; no production or notice_all.
- Approval boundaries: Stage A policy is human-approved, but privileged-target sanctions, operator grant of initial account_sanction_manager, capability_manager bootstrap/recovery, scope expansion, exact retention policy, production actions and PR/merge remain separate gates. Stop and request approval if encountered.
- ExecPlan: ../../docs/exec-plans/28-account-sanctions.md
- Evidence: ../evidence/28-account-sanctions.md

## Approved F-01 repair scope — 2026-10-15

Issue #28's top CURRENT HUMAN APPROVAL and the user's explicit repair request supersede the earlier narrow modification limits for this repair. Existing Verification/Notices/Q&A administrator mutations, their SQL/DTO/adapters/native forms/POST validation, relevant tests and these three task documents may change. No new role, grant API, broad public API redesign, PII access, privileged-target sanction or production change is authorized. Read-only proof authorization's existing audit side effect and service-only Vault delivery are not new administrator decisions; retain their current authority checks and contracts. Exact mutation/read inventory and lock/resource-token design are in ExecPlan.

## Checkpoint

- State: ready-for-review
- Branch: feat/28-account-sanctions
- Last remote checkpoint SHA: f0eb88ec709de7c3ed63080fcee80003abd700d4 (2026-10-16 GitHub API and git ls-remote agree; main remains 78bf0c589be065482b1e260c872d132a96a3b2f9). This documentation update will produce a newer SHA; the final PR/Issue checkpoint must record it after push.
- Last verified commit SHA: f0eb88ec709de7c3ed63080fcee80003abd700d4 ([exact-head PR CI #38795639631 SUCCESS](https://github.com/lgm645/aichive/actions/runs/38795639631)). Independent runtime review remains tied to 2fa9168c9c5ae0864b5a89ecd43f9572c29e6c1c; its original REVIEW.md, results, scripts and receipts were inspected and reconciled as recorded in Evidence. The intervening four commits change only three documentation files.
- Last completed milestone: [PR #30](https://github.com/lgm645/aichive/pull/30) is OPEN / Ready for Review / NOT MERGED, with 96 changed files. Independent review original inspected: REVIEW PASS, AC-1 through AC-14 PASS; 246 RPC observations, 42 regression suites and 193 automated tests corroborated from retained records. All 81 re-review manifest hashes and 53 historical review hashes match. Historical F-01/P2 FAIL and pre-fix reproductions remain unchanged. This inspection did not rerun PostgreSQL/HTTP/Edge tests.
- Next exact action: Commit/push only Task/Evidence, confirm the resulting remote HEAD and its successful PR CI, verify the documentation-only delta, update PR evidence attribution and append the exact-head Issue checkpoint. Then STOP for separate explicit human Squash Merge approval.
- Blockers: No security/evidence blocker identified in the inspected scope. Final documentation HEAD CI remains required before READY_FOR_HUMAN_MERGE_APPROVAL. The local independent review is not a native GitHub approval; no new unresolved security finding appeared in the inspected PR history.
- Checks still required: Final documentation HEAD CI and separate human merge approval; post-merge main verification only after authorized merge. INDEPENDENT_RUNTIME_RERUN: NOT_RUN; Hosted CDN NOT_RUN; Production NOT_VERIFIED. Issue closure, branch deletion, production/notice_all/deploy and real capability grants remain unauthorized.

## Implementation discoveries

- 2026-10-13: Existing operational_restrictions.restricted and account_capabilities live in auth_private. Current #25 user reports do not sanction accounts automatically.
- 2026-10-13: D-17 approve-by-function capability model and revoke/sanction separation; capability administration is separately gated by Issue #29.
- 2026-10-13: Existing writer/reporter/notice-request account locks can serialize new sanctions; reviewer, notice-manager, Q&A moderator and both service-only moderator evidence delivery checks omit actor restriction. Own content recourse deliberately permits restricted active owners. Exact paths and proposed remedies are in ExecPlan M0.

See docs/development/WORKFLOW.md. Do not record secrets, private log bodies, raw proofs or invented test results.
