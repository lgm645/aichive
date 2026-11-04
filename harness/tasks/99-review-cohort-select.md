# Task #99: Campus UI accents and verification review

## Contract

- Issue: https://github.com/lgm645/aichive/issues/99
- Product requirement/decision: Apply the reviewed notice, Q&A, profile, push and administrator mockups. Use the approved header copy and label cohort choices as 학번.
- Outcome: The app shows clear selection and action accents. Reviewers select 20학번 through 99학번 and confirm a revocation before submitting it.
- Base commit: 47125a1a32169d247405f13866cad89888377f26
- Dependencies: Existing App Router pages, design tokens, verification actions and Web Push API.
- Allowed modification areas: Shared header, notices, Q&A, profile, notifications and verification reviewer presentation. Scoped preview, verification and design records.
- Forbidden modification areas: Data migration, authorization, proof access, API or approval policy changes, and real account mutations during verification.
- Non-goals: Changing historical cohort data, adding settings beyond the approved controls, or introducing a new palette.
- Acceptance criteria:
  - AC-1: The native dropdown starts empty and offers each cohort from 20 through 99 exactly once.
  - AC-2: A selection submits the existing approval operation with the chosen two-digit cohort and the original reviewer form fields.
  - AC-3: The shared header uses the approved tagline. Notice and Q&A selections remain recognizable in both themes and the applied notice filters remain visible while collapsed.
  - AC-4: The profile highlights an available verification action. Notification settings use a device switch and independent notification type checkboxes with confirmed state.
  - AC-5: The review breadcrumb links back to the queue. Cancellation leaves the form unsubmitted and confirmation uses the existing revoke operation.
- Required verification: Synthetic light/dark, mobile and desktop render and interaction checks. Required PR CI in the safe memory environment, then a public release smoke check.
- Approval boundaries: The user authorized applying the reviewed mockups, merging the resulting PR and deploying to Production.
- ExecPlan: none
- Evidence: ../evidence/99-review-cohort-select.md

## Checkpoint

- State: ready-for-review
- Branch: fix/99-review-cohort-select
- Last remote checkpoint SHA: 6b17def6aac1307c0d7994c4a737182ebbe62856
- Last verified commit SHA: 6b17def6aac1307c0d7994c4a737182ebbe62856 plus the scoped UI changes, verified with synthetic browser interactions and local checks.
- Last completed milestone: Applied and verified the approved header, accent, profile, push and review controls.
- Next exact action: Check the updated PR #100 head, merge after required CI, and verify the Production release.
- Blockers: none
- Checks still required: Required PR CI and public release smoke check.

## Implementation discoveries

- The membership verification reviewer detail owns the editable cohort field. The approval form already sends `cohort` as a numeric string to the existing action.
