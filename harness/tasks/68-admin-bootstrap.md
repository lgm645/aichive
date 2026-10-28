# Task #68: Simplified initial administrator registration

## Contract

- Issue: https://github.com/lgm645/aichive/issues/68
- Product requirement/decision: User approved proceeding with the recommended two-account setup on 2026-10-28, after choosing one operator's primary/backup accounts and deferring app OTP. [ADR 0004](../../docs/decisions/0004-single-operator-admin.md) supersedes the conflicting two-person/MFA prerequisites only for this scoped setup.
- Outcome: An app-independent operator can preview and atomically register exactly two existing accounts with the four implemented work capabilities, revoke/restore those same accounts, and retain minimal bounded audit records.
- Base commit: 08b388a85c48a967e1564ca63bc5a2b61bd804e4
- Dependencies: Existing 001–044 Auth/admin gates; later notice migrations remain unchanged.
- Allowed modification areas: New forward SQL and hash entry; src/admin/operator.ts and audit.ts; scripts/admin-operator.ts; src/app/account/admin/page.tsx and profile navigation; focused tests and test discovery; package.json script; this task/evidence/ExecPlan; ADR 0004; scoped security/architecture references and operator runbook.
- Forbidden modification areas: Existing SQL/hash entries; notice collection/configuration/workflows; notice_all; dependencies/lockfile/runtime; arbitrary account enumeration, real proof viewing/decisions, member-verification overrides, real account passwords/secrets/identities in tracked files; changes to existing Q&A/verification/sanction audits.
- Non-goals: Generic administrator appointment, capability_manager, two-person identity checks, app MFA/Hold, automatic account recovery, student-proof processing, new admin dashboard, repository merge or release without reviewable results.
- Acceptance criteria:
  - AC-1: Dry-run validates exact two distinct accounts, confirmed email, active lifecycle/profile and restriction state. The target/environment and current state are bound to a short-lived preview before execution.
  - AC-2: One-time roster plus eight explicit grants and audit are atomic; same operation replay never regrants revoked authority, changed payload or new initialization refuses; existing unexpected capabilities fail closed.
  - AC-3: Only a private app-independent operator boundary may register/revoke/restore the fixed roster; anon/authenticated/service_role cannot execute it or mutate its tables. Revocation is allowed even for an ineligible target and immediately defeats existing live capability checks; stale forms remain invalid after restore.
  - AC-4: Minimal successful-operation records are restricted to the roster/operator, expire at 180 days, with personal linkage removed no later than 90 days after withdrawal. No secrets/emails/proofs/free-text reasons. Separate minimal completion/replay state cannot reopen bootstrap after purge. No daily cleanup activation is inferred from code.
  - AC-5: Meaningful deterministic tests cover atomic failure, replay, permissions, stale preview, lifecycle, retention and existing authorization gates; safe npm ci/verify and exact-head CI are observed. Actual provider/multi-connection/browser limitations are explicit.
  - AC-6: Actual target reads use only the two user-designated accounts; a concrete grant/release preview is presented before hosted schema/grant application. No real proof or test mutation on hosted user data.
- Required verification: Node 24.11.1/npm 11.6.2; safe PGlite memory environment; npm ci; focused tests; npm run verify; isolated PostgreSQL if available; scope/security review and final SHA CI.
- Approval boundaries: Initial instruction authorized implementation and target-account preflight. After the completed PR/verification preview, the user explicitly approved independent agent review, resolving findings, merge/deployment, AICHIVE hosted SQL application and the two designated accounts' four work grants on 2026-10-28. This does not authorize hosted test data/proof decisions or notice_all. Existing unrelated policies remain effective.
- ExecPlan: ../../docs/exec-plans/68-admin-bootstrap.md
- Evidence: ../evidence/68-admin-bootstrap.md

## Checkpoint

- State: implementing
- Branch: feat/68-admin-bootstrap
- Last remote checkpoint SHA: 60bfede0901eb7badf533e2a03de2a2d0a493976
- Last verified commit SHA: 60bfede0901eb7badf533e2a03de2a2d0a493976 (independent REVIEW_PASS and 23 focused tests, actual synthetic PostgreSQL and exact CI #197; earlier full Windows 283 baseline also retained)
- Last completed milestone: Independent review fixes passed. Hosted schema applied and SQL SHA/ACLs read back; actual version 20261028095203 aligned without SQL changes. The two designated accounts still have no administrator grants.
- Next exact action: Confirm final filename/metadata checkpoint CI, merge/deploy PR #69, then preview/initialize the two exact accounts and read back eight grants/two audit events.
- Blockers: none; no additional release approval needed.
- Checks still required: final checkpoint CI, merge/deployment, hosted grants and post-deployment reads. Daily audit cleanup/backup schedule and full authenticated browser behavior remain separately unverified.

## Implementation discoveries

- 2026-10-28: Existing grant_version and live capability gates provide revocation/freshness checks, but no registration API exists. Do not modify 001–044 or reuse an app service key as operator authority.
- 2026-10-28: PostgreSQL 17's non-superuser role creator does not automatically receive SET ROLE. Synthetic operator provisioning explicitly grants SET membership; no application role receives it. Private grants and RLS alone are insufficient if operator membership is missing.
