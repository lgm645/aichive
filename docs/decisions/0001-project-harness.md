# ADR 0001: Repository-native Project Harness v1

Status: accepted by the human on 2026-10-02. Issue: https://github.com/lgm645/aichive/issues/2.

## Context

Two contributors use several Codex accounts/PCs during a month-long hackathon. Quota exhaustion can interrupt work. GitHub must provide enough state for continuation without prior conversations.

## Decision and rationale

Use a concise root AGENTS map, canonical product/architecture/database/security/process documents, one Issue-linked task contract, separate concise verification evidence, and optional ExecPlans. Main/released state is separate from branch checkpoints. Existing source architecture evolves toward a modular monolith through future feature tasks; harness setup performs no module refactor.

Human revisions establish feature/fix/chore branch prefixes, practical milestone-or-20-minute remote checkpoints, SHA-based continuation metadata without device identity, a narrow checker, minimal existing-document corrections, and isolated AICHIVE infrastructure. Exact operational rules belong in the [workflow](../development/WORKFLOW.md), approved behavior in the [specification](../product/SPEC.md), and module direction in [architecture](../architecture/OVERVIEW.md).

## Alternatives and consequences

- Conversation-only handoff is unavailable to a fresh account.
- A global CURRENT/GOALS/context/build-log stack duplicates owners and creates contention; use Issues, task records, and canonical documents.
- Mandatory plans for every task impose unnecessary overhead; reserve plans for complex work.
- Separate feature services are not justified for this team/timeframe; keep logical boundaries within the repository.

WIP is remotely recoverable only after a confirmed push. Unpushed changes can still be lost. Record maintenance is part of a milestone; CI can enforce structure and simple boundaries but cannot establish deployment, complete security, or product correctness. New consequential decisions require human approval and their own ADR rather than silently extending this one.
