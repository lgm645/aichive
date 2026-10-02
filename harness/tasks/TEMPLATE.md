# Task #<issue>: <title>

## Contract

- Issue: <GitHub Issue URL>
- Product requirement/decision: <canonical reference or approved maintenance outcome>
- Outcome: <observable result>
- Base commit: <full SHA>
- Dependencies: <dependencies or none>
- Allowed modification areas: <explicit paths/areas>
- Forbidden modification areas: <explicit paths/areas>
- Non-goals: <excluded work>
- Acceptance criteria:
  - AC-1: <observable behavior>
- Required verification: <commands/checks, safe environment and expected observations>
- Approval boundaries: <conditions requiring human decision>
- ExecPlan: none | <relative plan path>
- Evidence: <relative path to harness/evidence/<issue>-<slug>.md>

## Checkpoint

- State: implementing | blocked | ready-for-review | complete
- Branch: <assigned branch>
- Last remote checkpoint SHA: <full SHA or none; confirmed before this record update>
- Last verified commit SHA: <full SHA and verification scope, or none>
- Last completed milestone: <observable milestone>
- Next exact action: <specific next step>
- Blockers: <blockers or none>
- Checks still required: <checks or none>

## Implementation discoveries

- <dated fact, source path, consequence; promote durable facts to their canonical owner>

Use the [workflow](../../docs/development/WORKFLOW.md). Do not record device identity, percentages, secrets, or full logs. Acceptance criteria are the contract, checkpoint is continuation state, evidence is observed verification.
