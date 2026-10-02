# Optional execution plans

Use an ExecPlan for cross-module changes, migrations/rollback, authorization design, uncertain external integrations, substantial refactors, or several dependent milestones spanning sessions. A small contained task uses its task contract alone.

Create `docs/exec-plans/<issue>-<slug>.md` only when needed. Link it from the task contract. Do not add empty directories or placeholder plans.

An ExecPlan must let a fresh contributor proceed using the checkout and linked canonical documents, without old conversations. Include:

1. Purpose and task-contract link.
2. Verified starting facts and relevant file/interface map.
3. Task-specific approach, alternatives if material, and dependencies.
4. Ordered milestones with observable outcomes and verification commands.
5. Risks, safe retries, rollback, and approval boundaries.
6. Changes to the approach and their reasons.

The task contract owns acceptance criteria and current checkpoint; the plan owns sequencing/approach; `harness/evidence/<issue>-<slug>.md` owns observed verification. Link instead of copying those records. Revise the plan when discoveries change the approach, and promote durable decisions to the appropriate canonical document on review/merge.

See the [workflow](../docs/development/WORKFLOW.md) and [task template](../harness/tasks/TEMPLATE.md).
