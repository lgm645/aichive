# Task #2: Establish Project Harness v1

## Contract

- Issue: https://github.com/lgm645/aichive/issues/2
- Product requirement/decision: Human-approved harness scope; approved product priorities are documentation only in this task.
- Outcome: A fresh contributor can reconstruct and continue work from GitHub without previous AI conversations.
- Base commit: 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef
- PR review base: origin/main at 932828fdc44bd4e07e557c70433adb308004496c; evaluate the complete origin/main...HEAD range, including approved pre-harness additions. The implementation base above does not limit PR scope.
- Approved pre-harness artifact: docs/CHATGPT_HANDOFF_2026-09-22.md was deliberately added in 36e44e5 as a historical/bootstrap artifact and is approved to remain in PR #1. Its contents are immutable during harness work. It is optional historical context, excluded from mandatory reading and current source-of-truth status.
- Current repair scope: scripts/check-harness.mjs; this task contract; harness/evidence/2-project-harness.md; relevant harness/process documentation when necessary; PR scope description. No product/application changes.
- Dependencies: Existing Git access; Node 24.11.1; npm and the existing lockfile. No production infrastructure.
- Allowed modification areas: AGENTS.md; .node-version; .agent/PLANS.md; docs/PROJECT_STATE.md; docs/product/SPEC.md; docs/architecture/OVERVIEW.md; docs/database/RULES.md; docs/security/RULES.md; docs/development/WORKFLOW.md; docs/decisions/0001-project-harness.md; harness/tasks/; harness/evidence/; scripts/check-harness.mjs; .github/ISSUE_TEMPLATE/task.yml; .github/pull_request_template.md; .github/workflows/ci.yml. Only necessary factual/metadata corrections in README.md, DEPLOY.md, .gitignore, .env.example, package.json, and package-lock.json.
- Forbidden modification areas: src/**; db/schema.sql; tests/**; .github/workflows/scrape.yml; UI/CSS; vercel.json; next.config.mjs; tsconfig.json; docker-compose.yml; .claude/launch.json; docs/CHATGPT_HANDOFF_2026-09-22.md; dependency versions; secrets; hosting/database configuration.
- Non-goals: Product features, module refactoring, schema changes, migrations, dependency upgrades, real scraping, and production access.
- Acceptance criteria:
  - AC-1: Concise agent instructions and canonical documents describe approved scope, current architecture, database/security rules, and main/released state without conversation dependencies.
  - AC-2: Task, recovery, checkpoint, evidence, branch, optional ExecPlan, and review conventions include all human-approved revisions.
  - AC-3: A narrow checker and Issue/PR/CI templates validate the harness without application refactors or production secrets.
  - AC-4: Harness validation, typecheck, existing tests, and a safe production build have actual recorded outcomes; no historical result is presented as a new PASS.
  - AC-5: All 24 files in the complete PR are intentionally approved: 23 harness/bootstrap documentation/tooling changes plus the immutable pre-harness historical artifact. Forbidden tracked files and dependency versions are unchanged by harness work; no secrets or raw full logs are committed.
  - AC-6: Meaningful milestones are committed, pushed, and confirmed against remote SHAs; the final state receives a fresh-context review.
- Required verification: npm run check:harness -- --fixtures and disposable checker fixtures covering exact forbidden directory roots and descendants; npm run check:harness; npm run typecheck; npm test; npm run build with DB_DRIVER=pglite, PGLITE_DATA=memory://, and DATABASE_URL unset/empty; git diff --check; complete origin/main...HEAD scope/lockfile review and historical-artifact immutability; remote SHA comparison; fresh-context final audit.
- Approval boundaries: Stop if a forbidden-area change, product-scope change, new architectural decision, or production access becomes necessary. Commit/push scoped checkpoints is authorized. Do not merge or change hosting/database settings.
- ExecPlan: none; this task has bounded, independent milestones and the contract/checkpoint below provides the continuation sequence.
- Evidence: ../evidence/2-project-harness.md

## Checkpoint

- State: implementing
- Branch: chore/project-harness
- Last remote checkpoint SHA: 6d0b983df72ba332dc5756c6905e3c896a3457b4 (confirmed before this repair; fields describe confirmations known before this record's commit)
- Last verified commit SHA: 6d0b983df72ba332dc5756c6905e3c896a3457b4 (prior final-head Linux CI passed; later final audit identified scope attribution and directory-root guard issues)
- Last completed milestone: Root guard repair passed 24 retained boundary fixtures, 15 disposable checks, and safe harness/typecheck/7 tests/build verification. The complete 24-file PR scope, historical immutability, and unchanged dependency versions were verified.
- Next exact action: Commit/push the four authorized repair files, confirm remote SHA and repair-head CI, record commit-specific results, then stop for a separate final-head audit.
- Blockers: none
- Checks still required: Remote repair checkpoint and repair/final-head CI confirmation; separate final-head merge-readiness audit and human approval. Required local repair checks passed on the explicit uncommitted snapshot in evidence. No merge authorization is granted.

## Complete approved PR scope

Evaluate `git diff origin/main...HEAD`, not only the implementation range beginning at 36e44e5. The PR contains exactly these 24 intentionally approved paths:

- `.agent/PLANS.md`
- `.env.example`
- `.github/ISSUE_TEMPLATE/task.yml`
- `.github/pull_request_template.md`
- `.github/workflows/ci.yml`
- `.gitignore`
- `.node-version`
- `AGENTS.md`
- `DEPLOY.md`
- `README.md`
- `docs/CHATGPT_HANDOFF_2026-09-22.md` — approved pre-harness/bootstrap historical artifact from 36e44e5; immutable, optional, and non-authoritative.
- `docs/PROJECT_STATE.md`
- `docs/architecture/OVERVIEW.md`
- `docs/database/RULES.md`
- `docs/decisions/0001-project-harness.md`
- `docs/development/WORKFLOW.md`
- `docs/product/SPEC.md`
- `docs/security/RULES.md`
- `harness/evidence/2-project-harness.md`
- `harness/tasks/2-project-harness.md`
- `harness/tasks/TEMPLATE.md`
- `package-lock.json` — root Node engine metadata only; dependency versions unchanged.
- `package.json` — approved runtime/package-manager and harness command metadata only.
- `scripts/check-harness.mjs`

## Implementation discoveries

- 2026-10-02: GitHub Issue #2 owns this work. The instruction mentioning Issue #1 refers to an existing PR; verified using GitHub metadata. Task/evidence names therefore use Issue #2.
- Current main and the baseline tag point to 932828fdc44bd4e07e557c70433adb308004496c. This branch initially differs only by the historical handoff document.
- Git transport works. The connected GitHub app cannot resolve this repository, but the existing Git authentication can access its metadata without displaying credentials.
- Current code permits public manual collection and runtime metadata DDL. This task documents the facts without changing the implementation.
- The human authorized a separate read-only fresh-context reviewer. Provide repository, contract, commit range, and evidence without implementation chat history.
- Existing PR #1 targets chore/project-harness -> main and is reused. Required CI is an independent pull-request quality workflow; existing scrape.yml is unchanged.
- The fresh-context reviewer identified a static template-literal dependency-check bypass. The checker now recognizes direct static import/require targets, including import options; application files were not changed.
- 2026-10-02: The final merge-readiness audit identified incomplete PR scope attribution and an exact-directory-root bypass. Human approval explicitly includes the historical artifact in the complete 24-file PR without permitting edits. Repair review must use origin/main...HEAD; a separate final-head audit remains required after pushing.
