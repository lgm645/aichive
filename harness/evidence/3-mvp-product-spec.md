# Verification evidence: Issue #3

Task: [3-mvp-product-spec](../tasks/3-mvp-product-spec.md). Current phase: remote checkpoint of the human-reviewed D-01 through D-07 in [SPEC](../../docs/product/SPEC.md), including the accepted D-05/D-06 corrections. Meaningful snapshot 94a646314450464b17c541e51364e64e91f8359d is verified and pushed. D-08 through D-17 remain UNDECIDED and Issue #3 remains in progress; implementation is not authorized. Earlier local-review/no-push records remain dated historical observations. Current checkpoint results below identify their own actual snapshot; no earlier result becomes a new PASS and no self-referential metadata SHA is invented.

## Read-only repository and Issue preflight

- recorded_at: 2026-10-03T03:33:53+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b (clean pre-edit checkout)
- environment: Windows; Node 24.11.1; npm 11.6.2; no DB or application commands
- check: Required documents, assigned branch, base, working tree, remote refs, Issue identity/scope
- command: Read AGENTS.md, docs/development/WORKFLOW.md, harness/tasks/TEMPLATE.md, docs/product/SPEC.md, docs/PROJECT_STATE.md, and relevant architecture/security/database rules; git status --short --branch; git branch --show-current; git rev-parse HEAD; git remote -v; git ls-remote origin refs/heads/main refs/heads/chore/3-mvp-product-spec; read-only GET of Issue #3 and comments using existing Git authentication; node --version; npm --version
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-3, AC-5
- observed: The assigned branch was clean at the full subject SHA; remote main matched and the assigned remote branch was absent. Issue #3 was open, titled chore: define AICHIVE MVP product specification, and prohibited application/schema/infrastructure implementation and invented policies. No comments, assignee, prior Issue #3 contract, or policy answers were found. SPEC approves target users and priorities only. Runtime versions match repository pins.
- evidence: https://github.com/lgm645/aichive/issues/3; canonical references in the task contract
- limitations: The default Windows sandbox could not start a process due to its ACL setup; read-only inspection succeeded with the approved execution fallback. The GitHub connector returned 404; existing Git-authenticated lookup succeeded without printing/saving credentials. This is preflight evidence, not harness/application verification or product approval.

## Locked dependency installation

- recorded_at: 2026-10-03T03:38:41+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus the uncommitted harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1
- check: Install existing locked dependencies for V0
- command: Set the workflow's safe environment; npm ci
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-4
- observed: Installed 61 packages successfully. The tracked manifest/lockfile remained unchanged. Installation reported two high and one critical dependency findings, inspected separately below.
- evidence: Local exit status and scoped working-tree inspection
- limitations: Successful installation is not a clean audit or application verification; no dependency upgrades were applied.

## Dependency findings and scope triage

- recorded_at: 2026-10-03T03:38:41+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b (unchanged tracked dependency files)
- environment: Windows; npm 11.6.2; registry audit of the existing lockfile; no application/DB execution
- check: Current dependency audit prompted by installation findings
- command: npm audit --json; extract vulnerability counts, package severity, and advisory links without retaining raw full logs
- result: FAIL
- exit_code: 1
- acceptance_criteria: AC-4 (record actual verification limitations; no dependency-fix scope)
- observed: The registry reported three affected packages: direct next at critical severity, transitive sharp at high, and transitive undici at high. next includes three RCE advisories; sharp concerns its libheif dependency; undici includes multiple HTTP/WebSocket/TLS advisories. Audit reports fixes available. Scope triage: existing runtime-dependency remediation belongs in a separate security/dependency task, with no upgrade or accepted exception in Issue #3's contract-preparation phase.
- evidence: [Next.js advisory](https://github.com/advisories/GHSA-p293-qw3h-jr36), [sharp advisory](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c), [undici advisory](https://github.com/advisories/GHSA-w293-vg96-wgc3)
- limitations: No deployed environment, exploitation preconditions, full remediation plan, exception owner/expiry, or fix is established. No clean-audit or release-safety claim is made; these findings do not change the product decision list or authorize forbidden-file edits.

## Initial contract V0 and scoped review

- recorded_at: 2026-10-03T03:38:41+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus only the uncommitted harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1
- check: Contract structure/links, deterministic boundaries, exact file scope, whitespace, and initial-phase acceptance review
- command: npm run check:harness; git diff --check; git diff --no-index --check -- /dev/null harness/tasks/3-mvp-product-spec.md; git diff --no-index --check -- /dev/null harness/evidence/3-mvp-product-spec.md; Node assertions over git status --porcelain=v1 --untracked-files=all and the two files; manual review against AC-1 through AC-5
- result: PASS
- exit_code: 0 (harness and focused assertions; the two no-index commands returned 1 for new-file differences, with no whitespace diagnostics)
- acceptance_criteria: AC-1, AC-2, AC-3, AC-4, AC-5 preparation; human review remains pending
- observed: Harness reported required structure, two task contracts, valid local links, tracked-filename/import guards, and 52 deterministic boundary fixtures PASS. The only working-tree entries were the two allowed untracked Markdown files; tracked files were unchanged. Both files passed trailing-whitespace/newline/conflict-marker assertions. Seventeen unique decision groups cover the requested policies and are globally UNDECIDED. The contract separates initial review from later approved SPEC work, names downstream implementation gates, and records the no-push workflow override.
- evidence: Local concise harness output and focused assertions; proposed contract contains the complete decision table and checkpoint
- limitations: Passing V0 does not approve the contract/policies, prove application correctness or absence of every secret, or establish final Issue completion. This is the base plus uncommitted documentation, not a tested new commit. Human review, later-phase verification, and remote recovery remain pending.

## Initial phase application and release checks

- recorded_at: 2026-10-03T03:33:53+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus the proposed uncommitted harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; documentation-only scope; no DB/application execution
- check: Typecheck, automated application tests, build, remote checkpoint, fresh-context completion review, merge, deployment
- command: NOT_RUN
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: AC-4, AC-5; AC-6 through AC-8 remain future-phase criteria
- observed: Typecheck/tests/build are not applicable to this documentation-only V0 phase. The human requested a local initial contract and a stop for review; no commit, push, Issue update, PR, merge, deployment or final specification review has been performed.
- evidence: Current-phase contract boundaries and checkpoint
- limitations: Human review and product decisions remain pending. No approved MVP policy, remotely recoverable Issue #3 checkpoint, feature correctness, or merge readiness is established. Observed V0 and dependency-audit results are recorded separately above.

## Partial specification: approval fidelity review

- recorded_at: 2026-10-03T05:43:05+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus uncommitted docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; documentation review only; no application/DB execution
- check: Supplied human-approved D-01 through D-07 against the complete canonical specification diff
- command: Read the latest human-supplied approval text and the four required repository records; git diff -- docs/product/SPEC.md; read the updated contract; manually compare each approved group and its qualifiers
- result: PASS
- exit_code: null (manual source-fidelity review; the diff/read commands exited 0)
- acceptance_criteria: AC-1, AC-2, AC-3, AC-5 (current partial-phase contract)
- observed: The contract authorized SPEC before editing. Seven dedicated SPEC sections record release inclusion/deferral, email/password and account lifecycle, profile identity/privacy, manual verification and eligibility/states, proof retention, actor/ownership/restriction/private-data permissions, and Q&A creation/edit/history/deletion/report/moderation/withdrawal/open lifecycle. This initial snapshot's optional interpretation of unprocessed-proof expiry/deletion was subsequently corrected by human review: the approved policy is maximum 30 days of retention, then application expiry and mandatory original-proof deletion if still unprocessed. The 7-day approval-decision/rejection-notice triggers, possible-immediate cancellation deletion and withdrawal audit maximum 90 days with deletion or unlinking are unchanged. Examples and deferred session/nickname interval/storage/RLS/admin specifics remain unexpanded. No D-08 through D-17 policy was approved or begun.
- evidence: docs/product/SPEC.md sections D-01 through D-07 and the ten-row UNDECIDED table; reviewed SPEC SHA-256 c58428f57720658a3b2688ed217a422f825105e73e45d12a07e7e94777b13ae2
- limitations: This is the earlier implementer review, not final independent full-Issue or application verification. Subsequent human review found the weakened D-05 expiry/deletion and two ambiguous D-06 Guest cells; its initial PASS did not detect these issues. The human-review correction and its separate V0 record below supersede those interpretations. The reviewed SHA here identifies the earlier snapshot, not the corrected SPEC.

## Partial specification: observed V0 checks

- recorded_at: 2026-10-03T05:43:05+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus only the three uncommitted documents named above
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; unchanged locked installation from initial npm ci reused
- check: Harness structure/links/boundaries, decision rows/statuses, complete allowed scope, whitespace and unchanged branch/base
- command: npm run check:harness; git diff --check; focused Node assertions reading the three documents and git status --porcelain=v1 --untracked-files=all, git diff 2516703500c8f64c58111e024cd7503b05227f6b --name-only, git rev-parse HEAD and git branch --show-current; git diff --stat; git status --short --branch
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-3, AC-4, AC-5 preparation (human review pending)
- observed: Harness passed with two task contracts, local links, tracked-filename/direct-import checks and 52 deterministic boundary fixtures. The contract has D-01 through D-17 exactly once in order, each with four table cells; first seven are HUMAN_APPROVED and last ten UNDECIDED. SPEC has seven approved sections and exactly ten UNDECIDED rows, with no later approved policy section. Whitespace/newline/conflict-marker checks passed for all three documents. Status contains only modified SPEC and the two existing untracked task/evidence drafts; all other tracked files, assigned branch and full base SHA are unchanged. No commit/push occurred.
- evidence: Concise local harness PASS and focused assertions; full three-file allowlist in the updated contract. Final checkpoint/evidence metadata is rechecked before reporting.
- limitations: These are uncommitted documentation results, not a new verified commit, CI result, complete secret scan or feature-correctness claim. No new npm ci or audit result is claimed. Issue #3 remains incomplete and implementations depending on undecided policies remain gated.

## Partial specification: checks and actions outside this phase

- recorded_at: 2026-10-03T05:43:05+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus the three uncommitted documentation files
- environment: Documentation-only phase; no services or production access
- check: Typecheck/tests/build, dependency audit, remaining product decisions, full-Issue review, remote checkpoint, merge and deployment
- command: NOT_RUN
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: AC-4, AC-5; AC-6 through AC-8 remain later full-Issue criteria
- observed: V1/V2 are not applicable because code/config/runtime are unchanged. The human authorized recording only D-01 through D-07 and required a review stop before commit/push. D-08 review and D-08 through D-17 decisions were not started. The prior dependency audit retains its earlier dated FAIL and is not a fresh audit here. Full-Issue review, remote checkpoint, merge and deployment were not performed.
- evidence: Partial-phase contract approval boundaries and checkpoint
- limitations: Partial-phase ready-for-review does not mean Issue #3 complete or merge-ready. No new feature, schema/migration/Auth/RLS/admin/infrastructure implementation or deployment is established. Next product task after human review and explicit continuation is D-08 human decision review.

## Human review: two policy-recording findings

- recorded_at: 2026-10-03T05:55:39+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus the pre-correction three-document draft; SPEC SHA-256 with LF normalization d714d4af87eb2dcc956a53cca0561c7008f615bf3537ede692e017a5202df668
- environment: Human documentation review; no application/DB execution
- check: D-05 mandatory 30-day expiry/deletion and D-06 explicit Guest denials
- command: Human review of the three documents; focused read of the pending-proof row and two Guest cells
- result: FAIL
- exit_code: null (human review findings)
- acceptance_criteria: AC-3
- observed: The pre-correction pending-proof row made deletion optional despite the approved maximum retention of 30 days. Two Guest cells described profile management and verification application as login-member features without an explicit denial. The human supplied the exact mandatory expiry/deletion and login-required denial corrections; no other policy or D-08 decision was requested.
- evidence: Human review specifying the two corrections on 2026-10-03; affected SPEC rows under D-05/D-06
- limitations: These are two documentation findings, not runtime failures. Earlier implementer fidelity PASS did not detect them; the corrected snapshot is verified separately below.

## Human-review corrections: observed V0

- recorded_at: 2026-10-03T05:55:39+09:00
- subject_commit: 2516703500c8f64c58111e024cd7503b05227f6b plus only uncommitted docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation reused
- check: Exact requested SPEC replacements, unchanged other policies/actor cells, harness, whitespace and three-file scope
- command: npm run check:harness; git diff --check; focused Node comparison against the pre-edit SPEC with only the three approved line replacements, normalized SHA-256, contract/SPEC decision-row assertions, all-three-document whitespace/newline/conflict assertions, git status --porcelain=v1 --untracked-files=all, git diff 2516703500c8f64c58111e024cd7503b05227f6b --name-only, git rev-parse HEAD and git branch --show-current; focused corrected-row read; git status --short --branch
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-4, AC-5 preparation (human review remains pending)
- observed: D-05 now requires maximum 30-day temporary retention, application expiry and original-proof deletion if still unprocessed after 30 days. Both Guest profile management and verification application now say 불허(로그인 필요). The full normalized SPEC matched exactly those three replacements; every other SPEC policy and Member/Verified Member cell was unchanged. Harness passed structure/links/tracked-filename/direct-import checks and 52 deterministic fixtures. Contract and SPEC retain seven HUMAN_APPROVED and ten UNDECIDED groups. All-document whitespace checks and exact three-file scope passed. Branch/HEAD remain chore/3-mvp-product-spec at the full base SHA; no commit/push occurred.
- evidence: Corrected SPEC SHA-256 with LF normalization a0001043261274c9fc69bfe68de0c8beb1c5adb05058648d8ae14b6493da5e1d; concise local PASS output and corrected D-05/D-06 rows. Contract/evidence metadata is rechecked before reporting.
- limitations: V0 validates this uncommitted documentation snapshot, not application behavior or final full-Issue review. No V1/V2, audit, remaining-policy review or implementation is performed. D-08 through D-17 and their implementation gates remain unchanged; Issue #3 is incomplete.

## Human-approved partial specification: meaningful remote checkpoint

- recorded_at: 2026-10-03T06:02:39+09:00
- subject_commit: 94a646314450464b17c541e51364e64e91f8359d; full scoped range from base 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation reused; Git transport to origin
- check: Human acceptance, fresh V0, explicit staged scope, committed verification, actual remote recovery and clean state
- command: git status --short --branch; git diff --check; npm run check:harness; focused three-file/empty-index/policy/status assertions; git add -- docs/product/SPEC.md harness/tasks/3-mvp-product-spec.md harness/evidence/3-mvp-product-spec.md; assert git diff --cached --name-only is exactly those three paths; git diff --cached --check; git commit -m "docs: record approved MVP policies D-01 through D-07"; npm run check:harness; git diff --check HEAD^; git push --set-upstream origin chore/3-mvp-product-spec; git ls-remote origin refs/heads/chore/3-mvp-product-spec; git rev-parse HEAD and refs/remotes/origin/chore/3-mvp-product-spec; inspect upstream and clean status
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-3, AC-4, AC-5 (checkpoint phase)
- observed: The human explicitly accepted the partial recording and both corrections before authorizing this checkpoint. Fresh preflight passed the exact three-file allowlist, empty index, unchanged approved SPEC and seven HUMAN_APPROVED/ten UNDECIDED groups. Explicit staging included only the three documents; commit 94a646314450464b17c541e51364e64e91f8359d has the requested title and exactly three files. Committed V0 passed, including 52 deterministic boundary fixtures. Push created the actual remote branch; remote/local/tracking heads all equaled the subject SHA, upstream was origin/chore/3-mvp-product-spec and the tree was clean before the necessary task/evidence metadata follow-up. No PR, Issue closure, merge or feature implementation occurred.
- evidence: Actual Git ref equality and concise local PASS outputs; approved SPEC Git blob 6f82eb75883e13db9c24b15617440c8875b92db3 and LF-normalized SHA-256 a0001043261274c9fc69bfe68de0c8beb1c5adb05058648d8ae14b6493da5e1d
- limitations: This completes remote recovery for the approved partial snapshot, not Issue #3 or a release. Metadata follows the known-confirmation convention and may name this meaningful snapshot rather than its own future SHA. No CI/application/full-Issue review result is claimed; D-08 through D-17 remain undecided and gated.

## Remote checkpoint: minimal metadata follow-up verification

- recorded_at: 2026-10-03T06:06:36+09:00
- subject_commit: 94a646314450464b17c541e51364e64e91f8359d plus only uncommitted checkpoint/evidence metadata in harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation reused
- check: Actual push reflected in continuation metadata; immutable approved SPEC/decision rows; exact metadata/full-range scope and V0
- command: npm run check:harness; git diff --check; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; focused assertions over current/complete diff names, status, empty index, meaningful HEAD, git hash-object docs/product/SPEC.md and decision rows compared with git show 94a646314450464b17c541e51364e64e91f8359d:harness/tasks/3-mvp-product-spec.md
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-4, AC-5
- observed: Only task/evidence metadata changed after the first confirmed push. The full range still contains exactly the approved three documents; SPEC retains blob 6f82eb75883e13db9c24b15617440c8875b92db3 and every decision row matches the meaningful snapshot. The contract records its actual remote/verified SHA, completed human review, Issue #3 in progress, implementation prohibition and next exact D-08 human decision review. Earlier no-push language is marked as historical/superseded. Harness passed including 52 fixtures; current/full-range whitespace and all-file conflict/newline checks passed.
- evidence: Confirmed meaningful remote SHA 94a646314450464b17c541e51364e64e91f8359d; concise metadata V0 PASS; exact two-file follow-up and three-file full-range guards
- limitations: This identifies the tested metadata diff, not its own future commit SHA. One explicitly scoped metadata commit/push and final committed-head V0, actual remote/local/tracking equality and clean-state confirmation follow before reporting; the newest head is reported from Git refs without another self-SHA commit. No PR, Issue closure, merge, application checks or feature implementation is authorized.
