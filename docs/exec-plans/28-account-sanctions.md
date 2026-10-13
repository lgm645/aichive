# Issue #28 ExecPlan — member warnings, activity restriction and appeals

## Purpose and sources

Implement Stage A only, linked to ../Task through ../../harness/tasks/28-account-sanctions.md, with exact human-approved policy at https://github.com/lgm645/aichive/issues/28 and parent https://github.com/lgm645/aichive/issues/27. Stage B root/capability governance is Issue #29, excluded here. Read AGENTS, SPEC D-01/D-05/D-06/D-07/D-17, WORKFLOW, database/security rules before code.

## Verified starting facts

main 78bf0c589be065482b1e260c872d132a96a3b2f9, feature branch feat/28-account-sanctions. Migrations 001–040 exist and cannot be modified. auth_private.accounts, operational_restrictions(restricted Boolean) and account_capabilities exist. Q&A writer and report gates read restriction. Issue #25 provides user-report context without account-sanction power; its content-only recourse must survive restriction.

## Technical approach — hypotheses pending initial inventory

- Use a dedicated account_sanction_manager capability, never generic admin or existing qna_moderator; deny privileged operation if account is withdrawn/restricted or the specific capability is revoked. Do not create or grant real privileged accounts in a running environment.
- Derive ordinary target from a trusted report-context/referral mapping; do not expose a general member/email/proof search or allow client-supplied subject truth. If the appropriate narrow referral boundary cannot be built without leaking moderator private details, STOP for approval of the minimal contract.
- Keep operational_restrictions.restricted as canonical enforcement bit. Use new 041+ private tables/functions for versioned warning/retraction, restriction/release and appeal with an immutable evidence trail; bounded subject-visible reason distinct from internal note. No timer/auto-expiry, no automatic restrictions and no mutation of Q&A history or member verification.
- Enforce approved allow/deny matrix across all relevant Auth/Q&A/Notices/admin route and SQL paths, not only new UI. Keep login, reads, subscriptions, profile/withdrawal, owner recourse and one appeal per restriction action available.
- Define strict DB lock ordering for subject/restriction, current actor capability/restriction, action version and appeal; avoid replay and cross-case ABA. Revoke must invalidate old forms/sessions for the next privileged action. Preserve legacy capability data unchanged.
- Warn without restricting; retract through immutable compensating event. Restrict/unrestrict only manually with explicit audited reason, including a user-visible safe reason. Appeal review/closure never silently unrestricts.
- Avoid sanctions against privileged/capability-bearing subjects until separately approved; even currently restricted privileged actors must be denied their own new admin mutations.

## Milestones, verification and checkpoints

M0 — verify branch/main/clean tree; inventory every restricted/capability read/write including Q&A create/edit/delete, acceptance, D09/D11, notices subscription/source request, #25 user reports/appeals, reviewer/notice source admin and Auth. Produce actor x action x target table and concrete SQL/API lock design. STOP on any unknown elevated scope.

M1 — add forward-only 041+ private audit/state/appeal and least-privilege functions; no schema changes to existing migrations. Real isolated PostgreSQL/Supabase negative grants, race safety and protected history tests; separately checkpoint with code commit, push and actual remote SHA.

M2 — implement narrow server feature interfaces, safe DTOs and native admin/owner pages, existing route guards, correct no-store headers. Test 390/320 responsive, accessibility, private data/notes non-disclosure, and old forms.

M3 — dedicated adversarial tests: two managers simultaneous restriction/release, stale/ABA/idempotency, capability revoke/session race, target withdrawal, existing Q&A user-report identity and sanction-link, one initial appeal per separate action, warning retraction and admin action denial during active restriction.

M4 — regression verification: Auth/Verification/Notices, Q&A/Revision/D09-D11, acceptance/helpfulness and #25 Vault/moderation including image 404. Data-preserving populated 040->041 forward, repeat, rollback, dump/restore with independent backups, plus migration 001–040 immutability.

M5 — pinned npm ci, Harness52 fixtures, typecheck, all tests, production build, full+production audit, scoped secrets/hashes. Publish exact code SHA/CI then task/evidence-only final HEAD with CI, clean worktree and prepared honest handoff. STOP at ready-for-review; new independent Reviewer later. No PR, merge, Issue closure, branch deletion or production deployment until separate human permission.

## Risks and authority stops

- User approval specifies broad restricted behavior but does NOT approve privileged-subject sanctions, root/bootstrap grants, a privacy-wide account directory, emergency login suspension, purge policy, arbitrary role strings, or expanded architecture. STOP with concrete minimal proposal if any becomes necessary.
- Maintain conservative DB actor/account/target lock ordering; fail closed for invalid identity, versions and revoked capability. Ensure saved forms cannot reapply a warning or unrestrict after a new restriction.
- Rehearse with synthetic local data and preserve backups; no developer DB reset, real site scraping, notice_all or Production.
- Preserve earlier #25 security FAIL evidence as historical; do not claim a previous review covers new code.

## Plan updates

2026-10-13: Initial planning document prepared. No application changes or new tests yet.
