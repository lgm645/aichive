# Task #7: Remediate blocking dependency vulnerabilities

## Contract

- Issue: https://github.com/lgm645/aichive/issues/7
- Product requirement/decision: Human-approved dependency security gate remediation before Auth / Account / Profile work; [security rules](../../docs/security/RULES.md), [workflow](../../docs/development/WORKFLOW.md), and unchanged canonical [SPEC](../../docs/product/SPEC.md).
- Outcome: Resolve the observed Next Windows RCE blocker and the scoped sharp/undici/source-map-js advisories with minimal patch resolution; establish reproducible installation and application regression evidence; create a pushed checkpoint and stop before separate fresh-context review.
- Base commit: f68acfe6cc376da031d35413227bbc616b6d7767
- Dependencies: Clean main precondition confirmed: local/tracking/actual GitHub main equal the base, ahead/behind 0/0, empty index/no untracked files, PR #6 MERGED and Issue #5 CLOSED(completed). Node 24.11.1/npm 11.6.2. Fresh full and production audits rerun on this base for this task, exit 1 with 1 Critical/3 High affected packages and 16 advisories.
- Allowed modification areas: Exactly package.json, package-lock.json, harness/tasks/7-dependency-remediation.md, harness/evidence/7-dependency-remediation.md. Dependency-required Next/SWC/sharp native artifacts and transitive resolution may change in the lockfile. Minimal application/config compatibility changes are conditional on a demonstrated dependency-patch necessity, must be justified in Evidence, and require an explicit updated file list before staging; feature behavior remains forbidden.
- Forbidden modification areas: Unrelated dependency upgrades, new direct sharp/undici/source-map-js dependencies, unnecessary overrides/resolutions, major migration, src/** feature changes, db/**/schema/migrations/RLS, tests implementation, Supabase/auth integration, docs/product/SPEC.md, docs/PROJECT_STATE.md, prior Task/Evidence/history, scripts/check-harness.mjs, .github/**, credentials/environments, infrastructure/deployment. No production access or real scraping.
- Non-goals: Auth/Profile Issue/branch/preparation/implementation; product policy or housekeeping changes; fresh reviewer work in the author session; PR creation/merge/release/deployment; npm audit fix --force.
- Acceptance criteria:
  - AC-1: Start from the confirmed clean main and create Issue #7 plus its human-approved fix/7-dependency-remediation branch. Requested security prefix was superseded by explicit human choice because the existing harness only accepts feat/fix/chore; keep the checker unchanged.
  - AC-2: Resolve next 16.3.2 to the minimum complete same-minor target 16.3.6, sharp 0.35.3 to at least 0.35.5, undici 7.29.0 to at least 7.29.1, and source-map-js 1.2.1 to at least 1.2.2. Confirm paths/directness/runtime classification and no unrelated upgrades or major changes.
  - AC-3: npm ci succeeds using the resulting package manifests. Compare installed/locked versions, inspect the full installed tree and the baseline extraneous @emnapi/runtime / @img/sharp-wasm32 through clean installation; do not manually delete packages to manufacture a PASS.
  - AC-4: Fresh npm audit --json and npm audit --omit=dev --json show A. BLOCKING = 0. All observed Next advisories and scoped findings are resolved or explicitly re-triaged; no new untriaged High/Critical. Any remaining finding has its real applicability and limitations recorded.
  - AC-5: Actual typecheck, existing application tests and in-memory DB integration, production build, harness and all 52 fixtures pass on Windows. Lint/additional integration commands are run only if they exist. Confirm patched Windows SWC/sharp resolution and attempt a bounded isolated loopback smoke without scraping, production access, or persistent DB data.
  - AC-6: Exact changed-file scope and git diff --check pass; product policy, application source, schema/config and unrelated lock entries remain preserved unless an explicitly evidenced compatibility amendment is needed. No unknown files are staged.
  - AC-7: Record observed checks against base plus explicit candidate fingerprints or a tested commit; commit/push only scoped files, confirm local/tracking/actual remote equality and clean tree. Stop with next exact action fresh-context independent review of dependency remediation.
- Required verification: Safe environment DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, NEXT_TELEMETRY_DISABLED=1. npm ci; npm ls next sharp undici source-map-js --all --json plus npm ls --all --json; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; git diff --check; exact package/lock/scope comparisons and guarded remote checkpoint. No lint script exists in the baseline; no separate integration script exists, while npm test includes in-memory DB integration. A localhost start/native smoke is supplementary and must identify its limits.
- Approval boundaries: The human request authorizes Issue, branch, these scoped patches, clean install/checks and checkpoint commit/push. Stop for unexpected main state, unrelated/major upgrade, a scope/architecture change not covered by the conditional compatibility allowance, secrets/production access, or unresolved security blocker. Required-check failure prevents the requested ready checkpoint. No feature preparation until separate fresh-context dependency review PASS.
- ExecPlan: none; bounded four-package patch remediation with the milestone plan below.
- Evidence: ../evidence/7-dependency-remediation.md

## Checkpoint

- State: ready-for-review
- Branch: fix/7-dependency-remediation
- Last remote checkpoint SHA: 40aaa3466ab72501bd5ed21b86be327cbf995ef6 (scoped remediation commit actually pushed; local/tracking/actual remote equality and clean tree confirmed before this Task/Evidence-only metadata follow-up; current branch refs own any newer metadata head)
- Last verified commit SHA: 40aaa3466ab72501bd5ed21b86be327cbf995ef6 (committed four-file scope and unchanged tested manifest fingerprints confirmed; candidate install/audit/typecheck/tests/build/native/runtime results map to identical committed package content; final staged V0/52 fixtures and whitespace PASS)
- Last completed milestone: Minimal four-file remediation committed as 40aaa3466ab72501bd5ed21b86be327cbf995ef6, pushed to origin/fix/7-dependency-remediation and confirmed local/tracking/actual remote equality with a clean worktree. Fresh full/production audits have zero findings; installed targets, typecheck, 7 tests including in-memory DB integration, production build, both harness modes/52 fixtures and native/isolated runtime smoke PASS. This minimal two-record follow-up records the known checkpoint without changing package manifests.
- Next exact action: fresh-context independent review of dependency remediation
- Blockers: none in the verified candidate; A. BLOCKING = 0. Separate fresh-context review is still required before feature preparation. The two reproducible optional-package extraneous labels are recorded as an installation limitation, not concealed or treated as a resolved tree warning.
- Checks still required: Separate fresh-context independent review of dependency remediation. The Task/Evidence-only follow-up must pass its scoped V0/fixture/whitespace checks before commit/push; final refs are reported after observation. Lint/separate integration scripts do not exist; deployed/CI/exploit and feed-page checks remain unestablished. No feature preparation or PR authorization is implied.

## Milestone plan

1. Baseline: confirm main/GitHub lifecycle, fresh audit graph, scope and Issue/branch/records.
2. Resolution: request exact Next 16.3.6 with a raised manifest security floor; refresh only scoped transitive packages through their existing parent constraints. Inspect the generated lock diff before installing. Avoid direct transitive dependencies and overrides.
3. Validation: clean npm ci; inspect versions/native libraries/extraneous tree; re-audit full/production; run existing typecheck/tests/build/harness/fixtures and guarded loopback smoke.
4. Checkpoint: preserve baseline FAIL and actual later results, fingerprint the verified candidate, stage exact allowed files, commit/push/confirm refs, then optionally a minimal Task/Evidence confirmation commit. Do not claim a record's own resulting SHA in that record.

## Rollback and stop conditions

- Preserve the base manifests for comparison. If normal resolution introduces unrelated/major changes, regenerate only this task's manifest/lock candidate; do not reset unrelated files or production data.
- If clean install or required checks fail, retain concise FAIL evidence and repair within approved scope; do not create a review-ready checkpoint with failing required checks.
- If remediation cannot remove A findings within approved patches, stop before feature work and report the blocker and minimum additional approval needed.
- A later rollback of a reviewed/merged patch requires its own security triage; reverting to the vulnerable baseline is not a safe release.

## Implementation discoveries

- 2026-10-07: Fresh base audits agree with the approved gate: four affected production-tree packages, sixteen advisories. Next Windows RCE applies to the Windows App Router setup without Cache Components. Deployment exposure and exploit reproduction are not claimed.
- 2026-10-07: scripts/check-harness.mjs:68 accepts only feat/fix/chore. Human explicitly selected fix/7-dependency-remediation; no checker scope expansion is authorized or needed.
- 2026-10-07: Existing parent constraints permit sharp 0.35.5, undici 7.29.1 and source-map-js 1.2.2 as patches. Registry confirms Next 16.3.6 exists with Node >=20.9.0; its optional sharp constraint is ^0.35.4. Current Node 24.11.1 meets the target engine requirements.
- 2026-10-07: The lock records next 16.3.2, sharp 0.35.3, undici 7.29.0 and source-map-js 1.2.1; npm ls confirms those installed versions. Source-map-js is in the production graph but used by PostCSS tooling. The npm undici package and Node's bundled global fetch implementation are separate.

+- 2026-10-07: npm install next@16.3.6 --save-prefix='^' --package-lock-only --ignore-scripts --no-audit --no-fund raised only the next manifest floor to ^16.3.6 and resolved sharp 0.35.5 normally. Only scoped dependency families changed.
- 2026-10-07: npm update undici source-map-js --package-lock-only --ignore-scripts --no-audit --no-fund selected source-map-js 1.2.2 but undici 7.30.0. The exact-target guard rejected that candidate before installation. To retain the minimum patch without adding a repository direct dependency or override, npm generated undici@7.29.1's canonical lock entry in an isolated temporary prefix; only that entry replaced the candidate's undici entry. The temporary prefix was removed under an absolute-path guard. npm ci validated the resulting complete lockfile.
- 2026-10-07: npm ci --no-audit --no-fund succeeded, installing 61 packages. Both audits returned 0 with zero vulnerabilities. Windows SWC 16.3.6 loaded during the successful production build; sharp 0.35.5 produced a synthetic 2x2 PNG using libheif 1.23.5/librsvg 2.63.2.
- 2026-10-07: Clean installation still produces npm ls extraneous labels for @img/sharp-wasm32 0.35.5 and its @emnapi/runtime 1.11.3 dependency. Both are optional lock entries with matching installed versions; npm explain shows the fallback's disconnected tree and its runtime child. This limitation remains visible, neither manually deleted nor represented as an extraneous-free tree.
- 2026-10-07: Existing 7 tests including in-memory DB integration, typecheck, production build, both harness modes and 52 fixtures PASS. Isolated next start on 127.0.0.1 with memory PGlite returns 200 for GET /api/refresh and 404 for an unknown route; no POST, scraping, feed schema seeding or production access. The owned process is confirmed stopped. No application/config compatibility modification was needed.

Use the [workflow](../../docs/development/WORKFLOW.md). Main/released state remains unchanged until review and merge; this task owns branch progress.
