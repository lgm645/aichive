# Verification evidence: Issue #2

Concise observed results only. Task: [2-project-harness](../tasks/2-project-harness.md). Evidence records identify the tested snapshot; later metadata commits do not silently become tested commits.

## Read-only preflight

- recorded_at: 2026-10-02T14:51:50+09:00
- subject_commit: 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef (pre-edit checkout)
- environment: Windows; Node 24.11.1; npm 11.6.2; no DB commands
- check: branch, clean status, runtime, remote refs, Issue identity
- command: git status --short; git branch --show-current; git rev-parse HEAD; git ls-remote origin refs/heads/main refs/heads/chore/project-harness; node --version; npm --version; authenticated read-only GET of Issues 1 and 2
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-5
- observed: Clean chore/project-harness; local/remote HEAD both 36e44e5ef1ae2c6977865e8004e5cdd2afe98bef. Main is 932828fdc44bd4e07e557c70433adb308004496c. Issue #2 owns the harness; #1 is an existing PR. Runtime matches the approved pin.
- evidence: https://github.com/lgm645/aichive/issues/2
- limitations: Application checks were not run in preflight. No production, deployment, or security audit result is asserted. Credentials used for metadata access were not displayed or persisted.

## Documentation remote checkpoint

- recorded_at: 2026-10-02T15:10:39+09:00
- subject_commit: da167960bfc6f4deb2a6d525b3b0a078d34e432b
- environment: Windows; Git; no database commands
- check: scoped documentation checkpoint
- command: git diff --cached --check; git commit; git push origin chore/project-harness; git rev-parse HEAD; git ls-remote origin refs/heads/chore/project-harness
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-5, AC-6
- observed: Thirteen new guidance/task/evidence files committed; local and remote SHAs both da167960bfc6f4deb2a6d525b3b0a078d34e432b. Forbidden-area diff was empty.
- evidence: https://github.com/lgm645/aichive/commit/da167960bfc6f4deb2a6d525b3b0a078d34e432b
- limitations: This milestone did not yet contain the checker/CI or application-check evidence.

## Implementation pre-checks

- recorded_at: 2026-10-02T15:10:39+09:00
- subject_commit: da167960bfc6f4deb2a6d525b3b0a078d34e432b plus the scoped, uncommitted checker/templates/bootstrap changes
- environment: Windows; Node 24.11.1; npm 11.6.2; explicit pglite/memory configuration and no DATABASE_URL
- check: locked installation, checker behavior, scope, and metadata
- command: npm ci --no-audit --no-fund; npm run check:harness; disposable PowerShell fixture checks; non-root lockfile-entry comparison; forbidden-path git diff; git diff --check; git check-ignore --no-index --verbose -- .env.production .env.staging .env.test
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-5
- observed: Existing locked installation succeeded. Harness passes on the repository and valid fixture; missing Outcome, broken local link, tracked environment file, adapter DB import and client DB import are rejected. All non-root locked package entries and forbidden tracked files are unchanged. Environment filename variants are ignored.
- evidence: Focused checks executed locally; fixtures were outside the repository and removed after use.
- limitations: A first Node-based fixture-copy attempt crashed before check results; native PowerShell fixture operations completed all six checks. No fixture helper/raw logs are committed. Typecheck/tests/build and Linux CI are still outstanding at this checkpoint. Existing action v7 tags were verified through authenticated read-only GitHub metadata.

## Implementation remote checkpoint

- recorded_at: 2026-10-02T15:15:11+09:00
- subject_commit: 8c84f33c4159621b54d02773b91bfb61e2c1df5d
- environment: Windows; Git
- check: scoped implementation checkpoint
- command: npm run check:harness; git diff --cached --check; git commit; git push origin chore/project-harness; git rev-parse HEAD; git ls-remote origin refs/heads/chore/project-harness
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-5, AC-6
- observed: Checker/templates/CI/bootstrap and checkpoint records committed; local/remote SHAs both 8c84f33c4159621b54d02773b91bfb61e2c1df5d.
- evidence: https://github.com/lgm645/aichive/commit/8c84f33c4159621b54d02773b91bfb61e2c1df5d
- limitations: Subsequent verification evidence is stored in a later metadata commit.

## Windows verification

- recorded_at: 2026-10-02T15:15:11+09:00
- subject_commit: 8c84f33c4159621b54d02773b91bfb61e2c1df5d
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1
- check: required local verification
- command: npm run verify
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-4, AC-5
- observed: Harness validation and typecheck passed; existing tests passed 7/7 with zero failures/skips; Next 16.3.2 production build compiled successfully and retained dynamic feed/refresh/RSS/redirect routes. Tracked working tree remained clean after verification; forbidden files were unchanged.
- evidence: Local observed verification on the stated commit; no full logs committed.
- limitations: No real scraping, API/browser behavior, production database, deployment, capacity, or dependency audit was tested. The existing DB test used only its in-memory database.

## Linux quality CI

- recorded_at: 2026-10-02T15:15:11+09:00
- subject_commit: 8c84f33c4159621b54d02773b91bfb61e2c1df5d
- environment: GitHub Actions ubuntu-latest; pinned Node; explicit pglite/memory:// and empty DATABASE_URL; no production secrets
- check: pull-request quality workflow and individual step conclusions
- command: CI npm ci --no-audit --no-fund; npm run check:harness; npm run typecheck; npm test; npm run build; read-only run/job metadata inspection
- result: PASS
- exit_code: null (GitHub run/job/step conclusions are success)
- acceptance_criteria: AC-3, AC-4
- observed: Run 36972407145 and the quality job completed successfully; installation, harness, typecheck, tests, and build steps each have success conclusions.
- evidence: https://github.com/lgm645/aichive/actions/runs/36972407145
- limitations: This is quality verification, not deployment or production connectivity. Repository required-check settings were not changed.

## Fresh-context review and reproduced finding

- recorded_at: 2026-10-02T15:21:34+09:00
- subject_commit: f6bd187f66a2398c4059da8931b60a4eaad78615; implementation range 36e44e5..8c84f33
- environment: Authorized separate read-only reviewer; no implementation conversation; repository contract/docs/diff/evidence only
- check: Fresh-context scope, recovery, safety, and checker review
- command: Read-only repository review; disposable adapter static-template import fixture
- result: FAIL
- exit_code: 1 (fixture expected rejection, but the original checker accepted the forbidden import)
- acceptance_criteria: AC-3, AC-5, AC-6
- observed: One P2 finding: a no-substitution template literal in dynamic import/require bypassed the direct-dependency guard. The adapter fixture reproduced it. No other actionable findings; forbidden scope and dependency versions remained preserved.
- evidence: Review and reproduction observed locally; no raw logs committed.
- limitations: This records the original finding, not the later repair or final-head review outcome.

## Focused checker repair verification

- recorded_at: 2026-10-02T15:21:34+09:00
- subject_commit: f6bd187f66a2398c4059da8931b60a4eaad78615 plus the scoped uncommitted checker repair
- environment: Windows; Node 24.11.1; disposable fixtures outside the repository
- check: Static import/require guard repair and existing checker behavior
- command: node --check scripts/check-harness.mjs; npm run check:harness; disposable PowerShell fixture checks; git diff --check
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-5
- observed: Checker syntax/repository validation passed. All twelve fixture checks passed, including adapter/client template imports, template requires, and import options. Fixtures were removed; no application files or tracked tests changed.
- evidence: Focused checks observed locally; no fixture helpers/full logs committed.
- limitations: The repair still requires its focused review and Linux CI. Earlier Windows application checks remain attributed to 8c84f33.

## Repair checkpoint, review, CI, and implementation-only scope

- recorded_at: 2026-10-02T15:25:42+09:00
- subject_commit: 2bf65f4c6cbd3ce07e6bef7d8d336f0400910eba
- environment: Windows Git/scope checks; authorized read-only reviewer; GitHub Actions with isolated memory DB configuration
- check: Remote repair checkpoint, finding resolution, all required CI steps, and final approved scope
- command: git push; git rev-parse HEAD; git ls-remote; focused read-only review of f6bd187..2bf65f4; read-only CI run/job metadata; base/head file allowlist and non-root lockfile/dependency-range comparison; git diff --check
- result: PASS
- exit_code: null (Git/scope checks exited 0; reviewer approved; all required CI steps concluded success)
- acceptance_criteria: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6
- observed: Local/remote repair SHAs match. Focused review approved with no actionable findings in its reviewed range. Run 36973340995 passed install, harness, typecheck, tests, and build. The 23 paths changed since implementation base 36e44e5 were checked; this was incomplete PR scope and excluded the approved earlier historical artifact. Dependency versions/ranges and non-root locked entries were unchanged. Working tree was clean before this evidence update.
- evidence: https://github.com/lgm645/aichive/actions/runs/36973340995
- limitations: The scope observation above is not a complete-PR approval; the final audit correction and 24-file scope verification are recorded below. The reviewer performed static review, not duplicate execution. These records do not claim that their later metadata commit has already passed CI; confirm the latest PR head separately. Human merge approval, required-check settings, deployment, real scraping, and production access are outside this task.

## Final-audit directory-root finding reproduced

- recorded_at: 2026-10-02T16:19:59+09:00
- subject_commit: 6d0b983df72ba332dc5756c6905e3c896a3457b4
- environment: Windows; Node 24.11.1; disposable repository outside the checkout
- check: Exact client directory-root rejection before repair
- command: Disposable PowerShell checker fixture with src/lib/index.ts exporting getNotices and a use-client src/app/harness-root/page.tsx importing ../../lib
- result: FAIL
- exit_code: 1 (fixture expected rejection; original checker exited 0)
- acceptance_criteria: AC-3, AC-5
- observed: The original checker accepted the forbidden src/lib directory root. The human also corrected the earlier implementation-only scope claim: the complete PR has 24 approved files, including the immutable pre-harness/bootstrap historical artifact.
- evidence: Locally reproduced exact case; no raw logs or fixture source committed under src/tests.
- limitations: This records the original finding. Approval to retain the historical file does not permit edits or promote it to current authority.

## Directory-root repair local verification

- recorded_at: 2026-10-02T16:19:59+09:00
- subject_commit: 6d0b983df72ba332dc5756c6905e3c896a3457b4 plus the four authorized uncommitted repair files; checker blob 44215c285db46fa265d1077d6071cf1ed4c6fcdd
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1
- check: Final root guard, retained/disposable fixtures, required safe application checks, and whitespace
- command: node --check scripts/check-harness.mjs; npm run check:harness -- --fixtures; disposable PowerShell fixture checks; npm run verify (runs check:harness, typecheck, test, build); git diff --check
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-3, AC-4, AC-5
- observed: All 24 retained AST fixtures and 15 disposable checks passed. Exact src/lib, src/sources, and src/scraper roots and descendants are rejected; permitted server/UI/sibling cases remain allowed. Normal harness/CI checks now execute the retained fixtures automatically. Typecheck passed, tests passed 7/7 with no failures/skips, and the safe production build succeeded.
- evidence: Retained deterministic fixtures are in scripts/check-harness.mjs; temporary fixture copies were removed. Only the four declared repair files changed.
- limitations: This is an explicitly identified uncommitted snapshot, not a claim of checks already run on its future commit. No production DB access, real scraping, or deployment occurred.

## Complete PR scope and immutable artifact verification

- recorded_at: 2026-10-02T16:19:59+09:00
- subject_commit: origin/main 932828fdc44bd4e07e557c70433adb308004496c...6d0b983df72ba332dc5756c6905e3c896a3457b4 plus the four authorized uncommitted repair files
- environment: Windows; Git and read-only file/lock metadata inspection
- check: All approved paths in the complete PR, historical provenance/immutability, forbidden areas, and dependency versions
- command: git fetch origin main chore/project-harness; git diff --name-only origin/main...HEAD; compare to the 24-path task allowlist; git log origin/main..HEAD -- docs/CHATGPT_HANDOFF_2026-09-22.md; git rev-parse 36e44e5:docs/CHATGPT_HANDOFF_2026-09-22.md; git hash-object docs/CHATGPT_HANDOFF_2026-09-22.md; complete-PR forbidden-path and dependency-entry/range comparisons; git diff --check origin/main...HEAD
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-5
- observed: All 24 complete-PR paths match the explicitly approved contract list. The historical file was added only by 36e44e5 and retains blob e0ecf5b8dca3e2dc7dfe43f88a976af67b905416. It is approved pre-harness/bootstrap context, immutable, excluded from mandatory reading, and non-authoritative. Application/configuration forbidden paths, dependency ranges, and non-root locked entries are unchanged against origin/main.
- evidence: The contract contains the complete path list; historical Git blob equality and full-range scope comparison observed locally.
- limitations: Scope verification is not an independent final merge-readiness audit. The separate reviewer must inspect the new final remote HEAD after this repair is pushed.

## Committed directory-root repair checkpoint and CI

- recorded_at: 2026-10-02T16:23:23+09:00
- subject_commit: cd02056c19eace6ed1eba9d070350c5a1d5a74a9; complete PR range origin/main 932828fdc44bd4e07e557c70433adb308004496c...subject_commit
- environment: Windows Git/scope checks; GitHub Actions pinned Node with pglite/memory:// and empty DATABASE_URL
- check: Remote recovery, commit-specific required CI, complete GitHub/local PR scope, and clean working tree
- command: git commit; git push; git rev-parse HEAD; git ls-remote; git diff --check origin/main...HEAD; authenticated read-only PR files and CI run/job metadata
- result: PASS
- exit_code: null (Git checks exited 0; CI job and every required step concluded success)
- acceptance_criteria: AC-2, AC-3, AC-4, AC-5, AC-6 remote-checkpoint requirement
- observed: Local and remote SHAs match cd02056c19eace6ed1eba9d070350c5a1d5a74a9. Run 36978195816 passed locked install, harness (including retained boundary fixtures), typecheck, tests, and build. GitHub reports exactly 24 changed files matching the contract list and base 932828f. The repair commit changed only the four authorized files; working tree was clean and complete-PR diff check passed.
- evidence: https://github.com/lgm645/aichive/actions/runs/36978195816
- limitations: Later changes to task/evidence metadata require their own final-head CI. This is verification and scope evidence, not the independent final merge-readiness audit.

## Separate final-head merge-readiness audit

- recorded_at: 2026-10-02T16:23:23+09:00
- subject_commit: cd02056c19eace6ed1eba9d070350c5a1d5a74a9; the reviewer must audit the newest remote HEAD after this evidence-only update is pushed
- environment: Separate fresh-context reviewer requested by the human; not run by the implementer in this repair turn
- check: Complete-PR zero-BLOCKER/zero-IMPORTANT final audit
- command: NOT_RUN; hand off origin/main...final remote HEAD with the complete 24-file scope
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: AC-6 final-review requirement
- observed: The two supplied scope/root-guard findings are resolved by the repair and observed checks. No additional BLOCKER/IMPORTANT finding was identified during implementation verification; an independent final verdict has not been established.
- evidence: Updated task contract and PR scope/evidence links are the handoff.
- limitations: Stop after confirming the final push and report so a separate reviewer can audit the new HEAD. No merge or deployment authorization is granted.

## Wrapper and JavaScript/JSX findings independently reproduced

- recorded_at: 2026-10-02T17:17:26+09:00
- subject_commit: f435f30e4717807cb0e4b7fb00b2eb620e3bb516
- environment: Windows; Node 24.11.1; disposable repository outside the checkout; no application execution
- check: Independent adversarial file fixtures against the reviewed checker
- command: Disposable PowerShell adversarial suite invoking the real checker once per source-file case
- result: FAIL
- exit_code: 1
- acceptance_criteria: AC-3
- observed: 19 of 29 cases failed their expected rejection: 15 transparent-wrapper variants and four .js/.jsx cases were accepted. All five reported call forms were reproduced. Direct root/descendant checks and representative allowed cases retained their prior behavior.
- evidence: Case-specific exit/own-source diagnostic assertions observed locally; fixture copies removed.
- limitations: This records defects in the reviewed HEAD, not the repair result. No raw logs or temporary helpers are committed.

## Wrapper and four-extension repair local verification

- recorded_at: 2026-10-02T17:17:26+09:00
- subject_commit: f435f30e4717807cb0e4b7fb00b2eb620e3bb516 plus the four authorized uncommitted repair files; checker blob 6bc0ac0496cf49ccd85ef86467595680bf5e8d70
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1
- check: Retained/independent regression coverage, allowed behavior, required verification, and complete PR scope
- command: node --check scripts/check-harness.mjs; npm run check:harness -- --fixtures; 29-case independent adversarial suite; 15-case existing disposable suite; npm run check:harness; npm run typecheck; npm test; npm run build; npm run verify; git diff --check origin/main...HEAD; git diff --check; complete 24-path allowlist, forbidden-path, immutable-blob and dependency comparisons
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-3, AC-4, AC-5
- observed: All 52 retained fixtures (28 additions), 29 independent adversarial cases, and 15 existing disposable checks passed. Dynamic import/require use one AST unwrapping helper for both callees and arguments. Production and retained fixtures share extension selection for .ts/.tsx/.js/.jsx. Individual and combined verification passed; tests passed 7/7 with no failures/skips and both safe builds succeeded. Complete PR remains exactly 24 approved paths, with historical blob e0ecf5b8dca3e2dc7dfe43f88a976af67b905416, forbidden areas, and dependency versions unchanged.
- regression_additions: Parenthesized dynamic string/template imports; as-const/type-assertion/non-null/satisfies arguments; parenthesized/as/type-assertion/non-null/satisfies/instantiated require callees and as-const arguments; nested wrappers; .js/.jsx forbidden and allowed cases; normalized forbidden roots/descendants and allowed sibling/UI paths; unsupported text-file exclusion.
- evidence: Exact named cases are retained in [the checker](../../scripts/check-harness.mjs); independent fixtures created real temporary source files, checked their own diagnostics/exit codes, and were removed.
- limitations: This is the stated uncommitted snapshot, not a future-commit PASS. The checker covers direct static string/no-substitution template targets, not computed targets, aliases/symbol identity, or transitive dependencies. No production DB access, scraping, or deployment occurred. A separate final-head review remains required.

## Committed wrapper/JavaScript repair and CI

- recorded_at: 2026-10-02T17:22:05+09:00
- subject_commit: ce83c2a8c75247a3ede420a4fbd069083543f81b; complete origin/main 932828fdc44bd4e07e557c70433adb308004496c...subject_commit range
- environment: Windows Git checks; GitHub Actions pinned Node with isolated pglite/memory:// and empty DATABASE_URL
- check: Commit-specific required quality checks, remote checkpoint, complete PR scope, and verified checker integrity
- command: git commit; git push; git rev-parse HEAD; git ls-remote; git diff --check origin/main...HEAD; git rev-parse HEAD:scripts/check-harness.mjs; read-only CI run/job and PR metadata
- result: PASS
- exit_code: null (Git checks exited 0; CI job and all required steps concluded success)
- acceptance_criteria: AC-2, AC-3, AC-4, AC-5, AC-6 checkpoint requirement
- observed: Local/remote SHAs match ce83c2a8c75247a3ede420a4fbd069083543f81b. Run 36983514588 passed locked installation, harness including retained fixtures, typecheck, tests, and build. GitHub reports 24 PR files; the repair changed only four authorized files. Working tree is clean and checker blob remains 6bc0ac0496cf49ccd85ef86467595680bf5e8d70.
- evidence: https://github.com/lgm645/aichive/actions/runs/36983514588
- limitations: This is verified repair evidence, not READY_TO_MERGE. Later evidence-only metadata needs final-head CI confirmation; the separate final fresh-context review is not run here.

## Final review after wrapper/JavaScript repair

- recorded_at: 2026-10-02T17:22:05+09:00
- subject_commit: ce83c2a8c75247a3ede420a4fbd069083543f81b; reviewer must use the newest remote HEAD after this metadata update is pushed
- environment: Separate fresh-context reviewer requested by the human
- check: Final complete-PR review and merge-readiness decision
- command: NOT_RUN; stop and hand off complete origin/main...final remote HEAD
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: AC-6 final-review requirement
- observed: Both supplied checker defects are repaired and required checks passed. No final independent review or READY_TO_MERGE decision is asserted by the implementer.
- evidence: Updated task/evidence with the retained named fixture inventory in scripts/check-harness.mjs.
- limitations: Direct literals only; no computed-target, alias/symbol-identity, or transitive analysis. Production access, scraping, deployment, and merge remain outside this repair.
