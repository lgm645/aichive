# AICHIVE contributor guide

GitHub is shared state. Start from the assigned Issue and its `harness/tasks/<issue>-<slug>.md` contract; inspect branch, remote SHA, and working tree before editing. Previous AI conversations are never required.

## Repository map and reading

- [Product specification](docs/product/SPEC.md): approved users, priorities, non-goals; read for behavior/scope changes.
- [Main/released state](docs/PROJECT_STATE.md): implemented baseline and limitations; read for orientation, never store branch progress here.
- [Architecture](docs/architecture/OVERVIEW.md): current entry points and dependency boundaries; read for cross-area changes.
- [Database rules](docs/database/RULES.md): read before changing schema, persistence, identifiers, or data behavior.
- [Security rules](docs/security/RULES.md): read before authorization, secrets, external integrations, or infrastructure work.
- [Development workflow](docs/development/WORKFLOW.md): task, checkpoints, evidence, recovery, review, and completion rules.
- [ExecPlan rules](.agent/PLANS.md): read only for complex work. Small tasks need no planning document.
- Accepted decisions live in `docs/decisions/`. The old handoff is historical, not current authority.

## Invariants

- Respect the task's allowed/forbidden areas. Stop for required scope, architecture, or production-access approval.
- Use `feat/<issue>-<slug>`, `fix/<issue>-<slug>`, or `chore/<issue>-<slug>`; preserve an explicitly assigned branch.
- Checkpoint after a meaningful milestone or about 20 minutes of useful work, whichever comes first when practical: scoped commit, push, confirm remote SHA. WIP is allowed.
- Keep the task checkpoint current: branch, last confirmed remote SHA, last verified SHA, completed milestone, next exact action, blockers, outstanding checks. Do not record device identity.
- Keep notice source/external IDs stable, preserve `first_seen_at`, distinguish publication dates from event/deadline dates, and preserve existing feed/link/cooldown contracts unless the task changes them.
- AICHIVE development and future production are isolated from notice_all production. Never use production credentials or databases for verification.
- Never commit secrets, personal DBs, or raw full logs. Evidence is concise observed `PASS`, `FAIL`, `NOT_RUN`, or `BLOCKED`, associated with a commit.

## Verification and review

Use the runtime in [.node-version](.node-version), `npm ci`, and the safe environment described in the workflow. Run `npm run check:harness`, `npm run typecheck`, `npm test`, and `npm run build` when required by the task. `npm run verify` combines those checks; it requires the safe environment too. Neither CI nor verification runs real scraping.

Review acceptance criteria, forbidden areas, dependency boundaries, and commit-specific evidence. Completion requires observed behavior and review, not file existence or percentage estimates. Merge and release are separate states.
