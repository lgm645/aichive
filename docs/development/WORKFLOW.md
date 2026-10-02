# Development workflow

This document owns process and record formats. [AGENTS.md](../../AGENTS.md) is the entry map. Product scope, architecture, database policy, and security policy each have their own canonical documents; read only those relevant to the task.

## Task lifecycle

Idea -> approved product decision when needed -> GitHub Issue -> task contract -> read-only preflight -> optional ExecPlan -> implementation milestone -> verification -> remote checkpoint -> early Draft PR -> repeat milestones -> fresh-context review -> ready PR -> required checks and human approval -> merge -> release verification when applicable.

The Issue owns queue/discussion. `harness/tasks/<issue>-<slug>.md` owns the accepted outcome, scope, acceptance criteria, current checkpoint, and implementation discoveries in separate sections. `harness/evidence/<issue>-<slug>.md` owns observed checks. A plan owns approach, an ADR owns decision rationale, and PROJECT_STATE owns main/released capabilities. Link records instead of copying their facts.

Use the [task template](../../harness/tasks/TEMPLATE.md). Freeze meaningful scope changes until approved; add acceptance criteria before implementing the added behavior. Simple tasks need no ExecPlan; see [plan rules](../../.agent/PLANS.md) for complex tasks.

## Preflight and branches

Inspect status, branch, remote references, task contract, relevant source/schema/workflows and required checks without mutations. Preserve unrelated user changes. Determine safe environment requirements before installs or executable checks.

New branches use `feat/<issue>-<slug>`, `fix/<issue>-<slug>`, or `chore/<issue>-<slug>`. Preserve an explicitly assigned branch, including `chore/project-harness` for Issue #2. One task per branch, one active writer per branch. Coordinate ownership in the Issue/PR; do not record device identity or automatically change Git author identity. Switching accounts does not require a new branch.

Create or reuse a Draft PR after the first useful remote checkpoint. Its body links the contract/evidence and identifies limitations. Drafts may contain WIP/failing checks. Incorporate main without silently rewriting a shared branch. Mark ready only after acceptance verification and review. Merge requires human approval; deployment requires its own authorization. Delete a branch after merge only when remaining recovery/release needs are satisfied.

## Remote checkpoints

Checkpoint after each meaningful implementation milestone OR about 20 minutes of useful implementation work, whichever comes first when practical. Also checkpoint before a risky step, handoff, or session end. WIP commits are allowed.

A checkpoint is complete only after scoped files are committed, the commit is pushed, and the remote SHA is confirmed:

```text
git diff --check
git diff --stat
git add -- <explicit scoped paths>
git commit -m "<scoped milestone>"
git push origin <assigned-branch>
git rev-parse HEAD
git ls-remote origin refs/heads/<assigned-branch>
```

Compare full SHAs. A local commit alone is not remotely recoverable. Never stage credentials, personal DBs, or raw logs.

Keep checkpoint fields current: branch; last confirmed remote checkpoint SHA; last verified commit SHA when applicable; last completed milestone; next exact action; blockers; checks still required. A committed record cannot contain its own resulting Git SHA: its SHA fields describe confirmations known when written. The current remote branch head and PR head are authoritative for the newest snapshot. Carry the confirmed SHA into the next metadata update; do not invent a self-referential SHA or pretend an untested documentation commit was tested.

## Quota and context recovery

If warning time remains, stop at a recoverable point, write the next exact action/failures/outstanding checks, commit scoped WIP, push, confirm the SHA, and leave incomplete work in Draft. Abrupt exhaustion can lose changes after the latest successful push; no policy can recover unpushed work from an inaccessible PC.

A fresh account/PC resumes as follows:

1. Confirm repository/Issue/PR access; clone or fetch and check out the recorded branch.
2. Compare remote/local SHA, base, and status. Do not overwrite unrelated changes.
3. Read AGENTS, the task, relevant canonical documents, optional plan, and commit-specific evidence. No prior chat is needed.
4. Use `.node-version`, install with `npm ci`, and provision local variables independently without copying production credentials.
5. Establish the safe local DB target without printing values; never use production initialization/scraping as bootstrap.
6. Re-run the checks needed for the resumed baseline, update the checkpoint, and execute its next exact action.

## Safe verification

Run from the repository root. No database services, `db:init` CLI, dev server, scraper CLI, or live API calls are needed for the harness checks. The existing database test initializes only in-memory PGlite. Stop any dev server using the same `.next` directory before building.

PowerShell:

```powershell
$env:DB_DRIVER = 'pglite'
$env:PGLITE_DATA = 'memory://'
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
$env:NEXT_TELEMETRY_DISABLED = '1'
npm ci
npm run verify
```

POSIX:

```sh
npm ci
DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL='' NEXT_TELEMETRY_DISABLED=1 npm run verify
```

Explicit driver/memory settings override any Next-loaded local database configuration. Do not print environment dumps. The combined verify script is not a production connectivity check.

| Level | Verification | Applicability |
| --- | --- | --- |
| V0 | Scoped diff, harness structure/links/contracts, suspicious tracked filenames, simple compatible import boundaries | Every task |
| V1 | Typecheck and existing automated tests | Code/config changes |
| V2 | Production build and relevant deterministic integration checks | Runtime/build changes |
| V3 | Isolated browser/feature smoke checks or explicitly permitted source checks | Relevant behavior tasks |
| V4 | Authorized deployment and post-deployment evidence | Releases |

`npm run check:harness`, `npm run typecheck`, `npm test`, and `npm run build` are individual entry points; `npm run verify` combines them. Existing tests enumerate two files explicitly; a future task adding tests must update discovery if needed. Harness CI runs V0-V2 using the pin and explicit memory DB settings with no production secrets. A local Windows result and Linux CI result are separate evidence.

Every harness check, including CI, runs deterministic, in-memory boundary fixtures for exact forbidden directory roots and descendants. Use `npm run check:harness -- --fixtures` to list each fixture result. These fixtures share the checker guard and do not write or execute application source files.

Boundary checking scans `.ts`, `.tsx`, `.js`, and `.jsx` under `src`. Direct dynamic `import()` and `require()` targets remain static string/no-substitution template literals after transparent parentheses and TypeScript wrappers are removed from callees/arguments. Relative paths are normalized before matching roots/descendants. This remains a direct literal-import guard, not variable/concatenation evaluation, alias/symbol resolution, or transitive dependency analysis.

Dependency advisories are triaged in scoped follow-up work. Do not upgrade dependencies or claim a current audit PASS from historical output. Whether an audit becomes a required check is a reviewed policy decision; any exception follows [security rules](../security/RULES.md).

## Evidence format

Use `harness/evidence/<issue>-<slug>.md`. Each concise record includes:

```yaml
recorded_at: <ISO timestamp with timezone>
subject_commit: <full SHA, or base SHA plus explicit uncommitted-diff description>
environment: <OS, Node, npm, DB mode; no device identity>
check: <name>
command: <exact command or focused command sequence>
result: PASS | FAIL | NOT_RUN | BLOCKED
exit_code: <number or null>
acceptance_criteria: [AC-1]
observed: <actual concise observation; never an intended result>
evidence: <CI/review link or short redacted excerpt>
limitations: <what remains unestablished>
```

For NOT_RUN/BLOCKED, state the reason; do not invent output/exit codes. Keep failed attempts when they explain a meaningful limitation or repair. Do not commit raw full logs, large CI output, secrets, or credentials. Keep enough summary to understand the result after external logs expire.

The tested code SHA may precede a later evidence-only commit. Record this distinction and inspect intervening diffs; required CI must run on the final PR head. A checker PASS alone does not prove application correctness or absence of secret content.

## Fresh-context review and Definition of Done

Give the reviewer only the repository, Issue/task contract, base/head commits, relevant canonical documents and evidence. Do not require implementation conversations. Review the diff, acceptance criteria, forbidden areas, input/data/authorization implications and dependency boundaries; reproduce important checks or record limitations. Findings live in the PR/review artifact and evidence links, not a second global build log. Fix findings and recheck affected criteria.

Evaluate the complete PR range against its fetched target branch, for example `git diff origin/main...HEAD`. An implementation-only base cannot exclude earlier commits already in the PR. Classify any approved pre-task artifact explicitly and verify its immutability when required. In PR #1, the historical handoff from 36e44e5 is approved pre-harness/bootstrap context; it remains immutable, optional reading, and outside the current source of truth. Its complete approved file list belongs in the [task contract](../../harness/tasks/2-project-harness.md).

Verification completion requires acceptance criteria evidenced or explicitly dispositioned, required checks passing, allowed areas respected, limitations recorded, documentation updated, review findings resolved, and remotely recoverable work. A merge-ready PR updates PROJECT_STATE only for changes to main behavior, never temporary feature progress. Verification completion, merge, and release are distinct states. No percentage estimates and no completion merely because files exist.

Branch protection and hosting controls are not implemented by committing YAML. A maintainer must configure required checks and review policy separately. The existing collection workflow remains an operational workflow, not the quality gate; do not run or configure it during harness verification.
