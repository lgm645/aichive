# Task #44: Member onboarding guidance

## Contract

- Issue: https://github.com/lgm645/aichive/issues/44
- Product requirement/decision: User-authorized MVP completion; SPEC D-02/D-03/D-04/D-07/D-12 and its first-user journey.
- Outcome: The existing profile screen clearly connects nickname setup, membership verification, notice subscriptions and Q&A.
- Base commit: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1
- Dependencies: Existing profile/account values and destinations; independent of PR41/PR43.
- Allowed modification areas: src/app/account/profile/page.tsx, src/app/account/profile/guide.tsx, src/app/account/profile/guide.module.css, src/app/(auth)/form.module.css (foreground/link theme colors only), tests/app/profile-guide.test.ts, this Task and matching Evidence.
- Forbidden modification areas: Auth/PKCE/session/services, RPCs/schema/RLS/migrations, collector, dependencies, credentials, prior E2E evidence, Issue32/PR35 and notice_all.
- Non-goals: New capability or eligibility decisions, real Auth/data writes, admin bootstrap, collection, deployment, merge.
- Acceptance criteria:
  - AC-1: Missing nickname points to the existing nickname field; existing nickname is shown as complete without an additional data read.
  - AC-2: Verification stays distinct from email confirmation; unverified includes status/application link without assuming no pending application; revoked never promises reapplication; verified never asserts unrestricted Q&A write authorization.
  - AC-3: Notice subscriptions remain discoverable before verification and all states can reach public Q&A.
  - AC-4: Existing profile native POST, fields, logout, authorization/error behavior are unchanged; guidance contains no account/email/token identifiers.
  - AC-5: Offline rendering and profile-composition tests, Harness/typecheck, exact-head CI and independent review pass; browser/hosted limitations are explicit.
  - AC-6: Shared account labels and guide text/links use legible theme colors in light/dark mode, preserving the reviewer --fg override; no form layout or authentication changes.
- Required verification: Node24.11.1/npm11.6.2, DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL empty; targeted rendering tests, typecheck/Harness, final-head full CI/build. No real auth/DB/collection.
- Approval boundaries: Routine MVP implementation and Draft PR authorized. Human merge, operational credentials, actual data changes and deployment remain deferred.
- ExecPlan: none
- Evidence: ../evidence/44-member-onboarding.md

## Checkpoint

- State: ready-for-review
- Branch: feat/44-member-onboarding
- Last remote checkpoint SHA: f2f95d37b5030c5d8672069478f853fb9d86ec5f (confirmed; Draft PR45)
- Last verified commit SHA: f2f95d37b5030c5d8672069478f853fb9d86ec5f (8 tests, types and Harness PASS; independent review found F01 contrast failure)
- Last completed milestone: State-based guidance implemented; 8 offline rendering/composition tests, typecheck and Harness PASS.
- Next exact action: Verify and push F01 contrast fix, then observe corrected-head CI and independent re-review.
- Blockers: Browser tools cannot initialize; hosted and human-dependent steps remain separate.
- Checks still required: Focused verification, exact-head CI and independent review.

## Implementation discoveries

- 2026-10-26: Profile already retrieves account and profile; additional Auth/RPC calls are unnecessary. Account verification alone omits restrictions and cannot authorize community writes.
- 2026-10-26: Independent F01/P2 found inherited light-frame text on the new light guide background (1.09:1). The same existing fallback makes login/signup/profile labels unreadable in light mode. Under the user-authorized MVP completion scope, add the single shared CSS file/AC6 before editing; preserve reviewer foreground override and all form/auth behavior.
