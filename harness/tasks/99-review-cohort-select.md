# Task #99: Verified cohort selection in membership review

## Contract

- Issue: https://github.com/lgm645/aichive/issues/99
- Product requirement/decision: The reviewer selects the cohort confirmed in the applicant's proof. The approved display uses labels such as `26학번`.
- Outcome: The membership review approval form offers 20학번 through 99학번 as a required choice.
- Base commit: 47125a1a32169d247405f13866cad89888377f26
- Dependencies: Existing native verification approval form and reviewer permissions.
- Allowed modification areas: Verification review detail presentation and scoped task, evidence, and capability records.
- Forbidden modification areas: Data migration, authorization, proof access, approval service behavior, and Production writes.
- Non-goals: Changing historical cohort data or applying the separate color and UI proposals.
- Acceptance criteria:
  - AC-1: The native dropdown starts empty and offers each cohort from 20 through 99 exactly once.
  - AC-2: A selection submits the existing approval operation with the chosen two-digit cohort and the original reviewer form fields.
- Required verification: Synthetic render and form check, then required PR CI in the safe memory environment.
- Approval boundaries: Merge and Production deployment require authorization under the repository workflow.
- ExecPlan: none
- Evidence: ../evidence/99-review-cohort-select.md

## Checkpoint

- State: ready-for-review
- Branch: fix/99-review-cohort-select
- Last remote checkpoint SHA: none
- Last verified commit SHA: 47125a1a32169d247405f13866cad89888377f26 plus the scoped #99 form change, verified in the synthetic browser and type check.
- Last completed milestone: Replaced the number field with 80 native options and verified both boundaries and the empty state.
- Next exact action: Push the scoped change and confirm required PR CI on its head.
- Blockers: none
- Checks still required: Required PR CI.

## Implementation discoveries

- The membership verification reviewer detail owns the editable cohort field. The approval form already sends `cohort` as a numeric string to the existing action.
