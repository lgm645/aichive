# Task #2: Establish Project Harness v1

## Contract

- Issue: https://github.com/lgm645/aichive/issues/2
- Product requirement/decision: Human-approved harness scope; approved product priorities are documentation only in this task.
- Outcome: A fresh contributor can reconstruct and continue work from GitHub without previous AI conversations.
- Base commit: 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef
- Dependencies: Existing Git access; Node 24.11.1; npm and the existing lockfile. No production infrastructure.
- Allowed modification areas: AGENTS.md; .node-version; .agent/PLANS.md; docs/PROJECT_STATE.md; docs/product/SPEC.md; docs/architecture/OVERVIEW.md; docs/database/RULES.md; docs/security/RULES.md; docs/development/WORKFLOW.md; docs/decisions/0001-project-harness.md; harness/tasks/; harness/evidence/; scripts/check-harness.mjs; .github/ISSUE_TEMPLATE/task.yml; .github/pull_request_template.md; .github/workflows/ci.yml. Only necessary factual/metadata corrections in README.md, DEPLOY.md, .gitignore, .env.example, package.json, and package-lock.json.
- Forbidden modification areas: src/**; db/schema.sql; tests/**; .github/workflows/scrape.yml; UI/CSS; vercel.json; next.config.mjs; tsconfig.json; docker-compose.yml; .claude/launch.json; docs/CHATGPT_HANDOFF_2026-09-22.md; dependency versions; secrets; hosting/database configuration.
- Non-goals: Product features, module refactoring, schema changes, migrations, dependency upgrades, real scraping, and production access.
- Acceptance criteria:
  - AC-1: Concise agent instructions and canonical documents describe approved scope, current architecture, database/security rules, and main/released state without conversation dependencies.
  - AC-2: Task, recovery, checkpoint, evidence, branch, optional ExecPlan, and review conventions include all human-approved revisions.
  - AC-3: A narrow checker and Issue/PR/CI templates validate the harness without application refactors or production secrets.
  - AC-4: Harness validation, typecheck, existing tests, and a safe production build have actual recorded outcomes; no historical result is presented as a new PASS.
  - AC-5: Forbidden tracked files and dependency versions are unchanged; no secrets or raw full logs are committed.
  - AC-6: Meaningful milestones are committed, pushed, and confirmed against remote SHAs; the final state receives a fresh-context review.
- Required verification: npm run check:harness; npm run typecheck; npm test; npm run build with DB_DRIVER=pglite, PGLITE_DATA=memory://, and DATABASE_URL unset/empty; scope/lockfile review; remote SHA comparison; fresh-context review.
- Approval boundaries: Stop if a forbidden-area change, product-scope change, new architectural decision, or production access becomes necessary. Commit/push scoped checkpoints is authorized. Do not merge or change hosting/database settings.
- ExecPlan: none; this task has bounded, independent milestones and the contract/checkpoint below provides the continuation sequence.
- Evidence: ../evidence/2-project-harness.md

## Checkpoint

- State: implementing
- Branch: chore/project-harness
- Last remote checkpoint SHA: f6bd187f66a2398c4059da8931b60a4eaad78615 (confirmed verification-evidence milestone; fields describe confirmations known before this record's commit)
- Last verified commit SHA: 8c84f33c4159621b54d02773b91bfb61e2c1df5d (Windows harness/typecheck/7 tests/build and Linux quality CI passed)
- Last completed milestone: Fresh-context review completed; its static-template import finding was reproduced and repaired. Repository harness and twelve disposable fixture checks passed.
- Next exact action: Push the checker repair, obtain the focused read-only review, inspect repair-head CI, update PR #1/evidence, and confirm the final remote checkpoint and CI head.
- Blockers: none
- Checks still required: Focused review of the repair, repair/final-head CI, and final scope/remote confirmation.

## Implementation discoveries

- 2026-10-02: GitHub Issue #2 owns this work. The instruction mentioning Issue #1 refers to an existing PR; verified using GitHub metadata. Task/evidence names therefore use Issue #2.
- Current main and the baseline tag point to 932828fdc44bd4e07e557c70433adb308004496c. This branch initially differs only by the historical handoff document.
- Git transport works. The connected GitHub app cannot resolve this repository, but the existing Git authentication can access its metadata without displaying credentials.
- Current code permits public manual collection and runtime metadata DDL. This task documents the facts without changing the implementation.
- The human authorized a separate read-only fresh-context reviewer. Provide repository, contract, commit range, and evidence without implementation chat history.
- Existing PR #1 targets chore/project-harness -> main and is reused. Required CI is an independent pull-request quality workflow; existing scrape.yml is unchanged.
- The fresh-context reviewer identified a static template-literal dependency-check bypass. The checker now recognizes direct static import/require targets, including import options; application files were not changed.
