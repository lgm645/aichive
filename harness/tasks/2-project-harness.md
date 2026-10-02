# Task #2: Establish Project Harness v1

## Contract

- Issue: https://github.com/lgm645/aichive/issues/2
- Product requirement/decision: Human-approved harness scope; approved product priorities are documentation only in this task.
- Outcome: A fresh contributor can reconstruct and continue work from GitHub without previous AI conversations.
- Base commit: 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef
- PR review base: origin/main at 932828fdc44bd4e07e557c70433adb308004496c; evaluate the complete origin/main...HEAD range, including approved pre-harness additions. The implementation base above does not limit PR scope.
- Approved pre-harness artifact: docs/CHATGPT_HANDOFF_2026-09-22.md was deliberately added in 36e44e5 as a historical/bootstrap artifact and is approved to remain in PR #1. Its contents are immutable during harness work. It is optional historical context, excluded from mandatory reading and current source-of-truth status.
- Current repair scope: Fix only the transparent-AST-wrapper and .js/.jsx scan findings from reviewed HEAD f435f30e4717807cb0e4b7fb00b2eb620e3bb516. Allowed files: scripts/check-harness.mjs; this task contract; harness/evidence/2-project-harness.md; docs/development/WORKFLOW.md only for enforced-rule clarification. No product/application changes.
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
- Required verification: All retained fixtures plus independent disposable adversarial cases for transparent import/require wrappers, .ts/.tsx/.js/.jsx coverage, forbidden roots/descendants, normalized relative paths, and allowed server/client imports; npm run check:harness; npm run typecheck; npm test; npm run build; npm run verify with DB_DRIVER=pglite, PGLITE_DATA=memory://, and DATABASE_URL unset/empty; git diff --check origin/main...HEAD; complete 24-file PR scope/lockfile and historical-immutability review; commit/push, remote SHA and final-head CI confirmation; then stop for a separate fresh-context review. Do not claim READY_TO_MERGE.
- Approval boundaries: Stop if a forbidden-area change, product-scope change, new architectural decision, or production access becomes necessary. Commit/push scoped checkpoints is authorized. Do not merge or change hosting/database settings.
- ExecPlan: none; this task has bounded, independent milestones and the contract/checkpoint below provides the continuation sequence.
- Evidence: ../evidence/2-project-harness.md

## Checkpoint

- State: ready-for-review
- Branch: chore/project-harness
- Last remote checkpoint SHA: ce83c2a8c75247a3ede420a4fbd069083543f81b (confirmed wrapper/JavaScript repair milestone; fields describe confirmations known before this record's commit)
- Last verified commit SHA: ce83c2a8c75247a3ede420a4fbd069083543f81b (all required Linux CI steps passed; same checker blob passed 52 retained/29 adversarial/15 existing disposable cases and required safe Windows commands)
- Last completed milestone: The two supplied IMPORTANT checker findings are repaired and the repair is remotely recoverable. Required local verification and commit-specific CI passed; complete approved PR scope remains exactly 24 files.
- Next exact action: A separate fresh-context reviewer audits fetched origin/main...the newest remote chore/project-harness HEAD with the complete 24-file contract and evidence. Stop implementation after final remote/CI confirmation; do not merge or claim READY_TO_MERGE.
- Blockers: none
- Checks still required: Confirm the later evidence-only checkpoint's remote SHA and final-head CI; separate final fresh-context review and human decision. The implementer has not established merge readiness. No merge authorization is granted.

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
- 2026-10-02: The audit of f435f30 found transparent-expression wrapper bypasses and omitted .js/.jsx scanning. The repair normalizes dynamic import/require callee and argument ASTs and shares extension selection between production scanning and retained fixtures. The checker remains limited to direct static-literal targets; computed/aliased/transitive targets are outside its v1 checks.
