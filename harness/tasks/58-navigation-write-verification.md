# Task #58: navigation visibility and write verification plan

## Contract

- Issue: https://github.com/lgm645/aichive/issues/58
- Product requirement/decision: Existing authenticated member navigation and feature-scoped moderation authorization; no new policy decision.
- Outcome: Guest-only account links disappear on authenticated account flows, moderator link only appears after verified server-side account and capability checks; separate realistic staged write QA plan.
- Base commit: `799c2d385cab57317c62e6e17ad1bd1164f4b859`
- Dependencies: Existing server auth, `reportingAccess`, Q&A moderator page authorization; no new DB privileges.
- Allowed modification areas: `src/app/(auth)/form.tsx`, selected authenticated `src/app/account/**/page.tsx`, `src/app/qna/layout.tsx`, scoped `tests/app/`, this task/evidence, `docs/development/WRITE_FLOW_VERIFICATION_PLAN.md`.
- Forbidden modification areas: DB migrations/grants, `src/auth/` and `src/qna/moderation.ts` permission internals, real account roles, deployed environments, `notice_all`, Issue #32/PR #35, notice collector/secrets.
- Non-goals: Executing live POSTs, creating users, promoting accounts, changing Q&A backend policy, deployment, enabling or testing administrator mutations.
- Acceptance criteria:
  - AC-1: Profile and authenticated account frames do not show guest-only login/signup/password-reset links; guest/error frames retain them.
  - AC-2: Q&A moderation navigation is absent for guests, ordinary users and capability-read failures, present only for a verified eligible moderator; underlying page authorization unchanged.
  - AC-3: Deterministic regression tests cover both allowed and denied states.
  - AC-4: Staging-only write verification plan names actor/state/route/test data/denial/read-back/irreversibility/approval gates.
- Required verification: `npm run check:harness`, `npm run typecheck`, `npm test`, `npm run build`, ideally `npm run verify`; safe in-memory environment per `docs/development/WORKFLOW.md`. Real browser write tests: NOT_RUN pending separate staging approval.
- Approval boundaries: PR merge, any deployment and any staging/production write need separate explicit authorization.
- ExecPlan: none (narrow UI change)
- Evidence: `../evidence/58-navigation-write-verification.md`

## Checkpoint

- State: implementing
- Branch: `fix/58-authenticated-navigation-write-checks`
- Last remote checkpoint SHA: `260751c52d7495d0a0c0e1133975087b0f8351a5` (confirmed GitHub file-write response)
- Last verified commit SHA: none — CI awaiting final PR head
- Last completed milestone: code and initial regression tests committed to branch.
- Next exact action: obtain GitHub CI results on final PR head, review failures, fix if needed, confirm remote SHA and leave PR pending human merge approval.
- Blockers: none for code verification; live write tests await staging environment and explicit approval.
- Checks still required: harness, typecheck, all tests, production build, fresh-context review, authorized post-deploy smoke test.

## Implementation discoveries

- 2026-10-27 signed-in browser observation: server denied non-moderator access, but unguarded Q&A layout displayed moderator link; no backend auth change needed.
- 2026-10-27 account profile successfully rendered guest-only navigation despite authenticated page state; authenticated frames already have verified session evidence to pass a boolean without new auth query.
- Empty Q&A archive and immutable first-answer behavior prohibit cleanup assumptions for production write smoke testing.
