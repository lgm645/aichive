# Verification evidence: Issue #3

Task: [3-mvp-product-spec](../tasks/3-mvp-product-spec.md). Current status: Issue #3 COMPLETE / CLOSED(completed); [PR #4](https://github.com/lgm645/aichive/pull/4) squash MERGED to main at 88db922258b0e101933546adf7418025256931dc. Product Spec recording/review is complete, with no further Issue #3 action. Policy approval/completion does not establish feature implementation or release. All dated entries below retain their original snapshots/results/phase limitations; the appended post-merge entry records separate read-only observations. Documentation closeout belongs to [Issue #5](https://github.com/lgm645/aichive/issues/5), [task](../tasks/5-post-merge-project-state.md).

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

## Additional approved policies: read-only resumption

- recorded_at: 2026-10-06T18:02:35+09:00
- subject_commit: 92e0a7c3d75daef214ec25bc272c28c8af5049ca (clean pre-edit assigned branch)
- environment: Windows; Node 24.11.1; npm 11.6.2; documentation/read-only Git and Issue inspection; no application/DB execution
- check: Current branch/remote/tree, required task records, exact approval source and Issue scope
- command: git status --short and --porcelain=v1 --untracked-files=all; git branch --show-current; git rev-parse HEAD and refs/remotes/origin/chore/3-mvp-product-spec; git remote -v; git ls-remote origin refs/heads/main refs/heads/chore/3-mvp-product-spec; git diff --check; read AGENTS/workflow/template/SPEC/task/evidence/PROJECT_STATE/security/database rules and the supplied D08–D17 text; read-only GET of Issue #3 using existing Git authentication; node --version; npm --version
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-6
- observed: Clean chore/3-mvp-product-spec; actual remote/local/tracking heads equal the subject SHA. Remote main remains 2516703500c8f64c58111e024cd7503b05227f6b. Issue #3 is open with the expected title and documentation-only/no-invented-policy constraints. The supplied text approves D-08 through D-13 and D-17 and explicitly defers D-14 through D-16; the contract transitioned before SPEC editing. Runtime versions match the pins. Default sandbox process creation failed during ACL setup; the execution fallback succeeded without exposing credentials or using the historical handoff.
- evidence: Actual Git ref equality; read-only Issue response; complete supplied approval SHA-256 after BOM removal/LF normalization 5df3ecef2ebb914739144a99baba0427a285209618ccab8085b99f1171cb1f12
- limitations: Resumption confirms the previously pushed partial snapshot, not the new uncommitted transcription, final Issue review or feature correctness. No external product URL was fetched or scraped.

## Additional approved policies: source-preserving transcription

- recorded_at: 2026-10-06T18:02:35+09:00
- subject_commit: 92e0a7c3d75daef214ec25bc272c28c8af5049ca plus only uncommitted docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; Node 24.11.1; documentation processing only
- check: New policy bodies preserved; existing approved behavior and the D-05/D-06 corrections unchanged
- command: Focused Node transcription assertions: parse all ten supplied policy blocks; enforce their supplied states/order; compare each output body's content after whitespace/heading/D-ID/first-MVP normalization; compare D-01 through D-07 with the prior SPEC allowing exactly eleven enumerated obsolete-status reference replacements; inspect git diff -- docs/product/SPEC.md
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-3, AC-6, AC-7
- observed: All ten additional policy bodies retain the source requirements, examples, optional clauses and exceptions. Fourteen groups are intended HUMAN_APPROVED and three DEFERRED. The prior D-01 through D-07 section text matches exactly after only eleven named cross-decision status/reference updates; mandatory D-05 expiry/deletion, both Guest denials and other approved behavior are unchanged. Formatting uses SPEC headings, Korean titles and readable paragraphs/lists without fixing schema/framework/API details. Supplied consistency rules are recorded; separate V0 below checks final structure/scope and those rules. Omitted admin evaluator-visibility/abuse-invalidation details and expressly reserved sanction/audit periods remain unfilled.
- evidence: Transcription assertion PASS; SPEC SHA-256 with LF normalization 0387e94fc36e34650c9449d448c2c25a6abd876eacfaefa2a826fe873fac9623; approval fingerprint above
- limitations: This checks preservation of supplied text, not completeness of unprovided policy or independent full-Issue review. Existing seven sections have synchronized references, rather than byte-for-byte identical obsolete statuses. No implementation or Issue completion is established.

## Additional approved policies: checks outside documentation scope

- recorded_at: 2026-10-06T18:02:35+09:00
- subject_commit: 92e0a7c3d75daef214ec25bc272c28c8af5049ca plus the three uncommitted documents
- environment: Documentation-only scope; no services or production access
- check: V1/V2/application/DB verification, new dependency audit, fresh-context full-Issue review, PR/Issue mutation, merge and release
- command: NOT_RUN
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: AC-4, AC-5, AC-8
- observed: Typecheck/tests/build are not applicable to unchanged code/config/runtime. The existing locked npm ci installation is reused; no fresh installation or audit result is claimed. No application/Auth/RLS/admin/schema/migration/infra/timetable implementation, live scraping, PR, Issue update/closure, merge or deployment is performed. Full transcription review remains the next human task; separately scoped implementation and necessary residual policy/design decisions are still required.
- evidence: Contract scope/approval boundaries and SPEC implementation gates
- limitations: Human policy approval is not approval of the new repository transcription or full Issue completion. Historical audit findings retain their original date and are not a current audit claim.

## Additional approved policies: observed V0 and complete scope

- recorded_at: 2026-10-06T18:02:35+09:00
- subject_commit: 92e0a7c3d75daef214ec25bc272c28c8af5049ca plus only uncommitted docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md; complete Issue range also compared with 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation reused
- check: Harness/local links/boundaries, exact allowed scope, ordered decision states, source/consistency fidelity, preserved prior policies and whitespace
- command: npm run check:harness; git diff --check; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; focused Node assertions over git branch --show-current, git rev-parse HEAD, git diff --cached --name-only, git diff <resumed/base> --name-only, git status --porcelain=v1 --untracked-files=all, all three documents, git show 92e0a7c3d75daef214ec25bc272c28c8af5049ca:docs/product/SPEC.md and the complete supplied approval text
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-3, AC-4, AC-6, AC-7; AC-5 documentation preparation only
- observed: Harness passed required structure, two task contracts, local links, tracked filenames, direct-import boundaries and 52 deterministic fixtures. Working/full-Issue whitespace checks passed. Both current and complete Issue ranges contain exactly the three allowed documents, with empty index and assigned branch/HEAD unchanged. SPEC has seventeen ordered sections and the contract seventeen ordered four-column rows: fourteen HUMAN_APPROVED, three DEFERRED, no active UNDECIDED group. Every new policy body's normalized content and every supplied cross-decision consistency clause matches the source. The prior D-01 through D-07 match after exactly eleven enumerated reference updates; original targets/priorities and mandatory D-05/D-06 corrections are preserved. All three documents pass newline/trailing-whitespace/conflict checks.
- evidence: Concise local harness/assertion PASS; unchanged SPEC SHA-256 0387e94fc36e34650c9449d448c2c25a6abd876eacfaefa2a826fe873fac9623. Final checkpoint/evidence metadata is rechecked before checkpointing/reporting.
- limitations: Local implementer V0/transcription checks are not independent fresh-context review, required CI, feature behavior, a fresh audit or Issue completion. This result names the resumed commit plus explicit uncommitted diff; no future commit SHA or push result is claimed here.

## Complete policy/deferral recording: meaningful remote checkpoint

- recorded_at: 2026-10-06T18:08:55+09:00
- subject_commit: 18694c2a711acf845d0c3130845550a3563da78c; resumed range from 92e0a7c3d75daef214ec25bc272c28c8af5049ca and complete Issue range from 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; safe memory settings for V0; existing locked installation; Git transport to origin
- check: Exact staged/committed scope, committed V0/fidelity, actual remote recovery and clean state
- command: git add -- docs/product/SPEC.md harness/tasks/3-mvp-product-spec.md harness/evidence/3-mvp-product-spec.md; focused exact-index/no-unstaged/no-untracked assertions; git diff --cached --check; git commit -m "docs: record remaining approved MVP policies and deferrals"; npm run check:harness; git diff --check 92e0a7c3d75daef214ec25bc272c28c8af5049ca; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; focused committed source/scope/state/clean assertions; git push origin chore/3-mvp-product-spec; assert git ls-remote origin refs/heads/chore/3-mvp-product-spec equals git rev-parse HEAD and refs/remotes/origin/chore/3-mvp-product-spec; confirm upstream, clean status and unchanged remote main
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-2, AC-3, AC-4, AC-5 checkpoint, AC-6, AC-7; AC-8 remote-recovery component only
- observed: Index and commit contain exactly the three allowed documents. The actual committed snapshot passes harness with 52 fixtures, scoped/full-Issue whitespace, all ten new policy bodies and all consistency clauses, prior seven policies with exactly eleven reference updates, fourteen HUMAN_APPROVED/three DEFERRED states and clean-tree checks. Push succeeded; remote/local/tracking heads all equal the subject SHA, upstream is origin/chore/3-mvp-product-spec, and remote main remains the full Issue base. No PR, Issue mutation/closure, merge or application implementation occurred. Only task/evidence checkpoint metadata changes in the follow-up.
- evidence: Actual Git ref equality and concise committed PASS; unchanged SPEC LF-normalized SHA-256 0387e94fc36e34650c9449d448c2c25a6abd876eacfaefa2a826fe873fac9623
- limitations: This records remote recovery of the policy transcription, not its full human/fresh-context approval, CI/application verification, Issue completion or implementation authorization. Metadata refers this known meaningful snapshot; its newest resulting HEAD is confirmed from Git refs rather than recorded in an endless self-SHA commit loop.

## Complete policy/deferral checkpoint: metadata-only V0

- recorded_at: 2026-10-06T18:09:57+09:00
- subject_commit: 18694c2a711acf845d0c3130845550a3563da78c plus only uncommitted checkpoint/evidence metadata in harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; pinned Node/npm; safe memory settings; existing locked installation reused
- check: Confirmed remote snapshot reflected in continuation state; unchanged SPEC/decision rows; metadata/full-Issue scope and V0
- command: npm run check:harness; git diff --check; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; focused Node assertions comparing git diff --name-only with the exact two metadata paths, complete three-file ranges, git hash-object docs/product/SPEC.md with HEAD:docs/product/SPEC.md, all seventeen decision rows with the meaningful committed contract, confirmed checkpoint SHA fields, source fidelity and prior-policy preservation
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3, AC-4, AC-5; AC-8 remote-recovery component only
- observed: Only the two metadata documents differ from the meaningful snapshot; SPEC and all decision rows are unchanged. The complete Issue range contains exactly the three permitted documents. Both checkpoint SHA fields name the actually verified/pushed meaningful snapshot; state is ready-for-review, next action is full transcription review, Issue #3 is incomplete and feature implementation remains unauthorized. Harness passed with 52 fixtures, whitespace/conflict/newline and all policy/state/fidelity checks passed.
- evidence: Meaningful snapshot 18694c2a711acf845d0c3130845550a3563da78c; unchanged SPEC SHA-256 0387e94fc36e34650c9449d448c2c25a6abd876eacfaefa2a826fe873fac9623; concise metadata V0 PASS
- limitations: This is the observed metadata diff, not its future commit SHA or independent full-Issue review. One explicit two-file metadata commit/push and final-head V0/ref/clean checks follow before reporting; no additional self-SHA commit is required. No application/CI/audit/merge/release result is claimed.

## Detailed D-01 through D-07: human decision source (not a test result)

- source_date: 2026-10-06, Asia/Seoul
- source: Human-supplied D01–D07 approved policy/detail, two explicit supplements and ten additional consistency requirements; complete request SHA-256 after BOM removal/LF normalization 3cbf7446e9fc46d7d314e0a1f9625987dcc4d8f824c4f438389edd7e10c9f58a
- synchronization: D-01 through D-13/D-17 remain HUMAN_APPROVED; D-14 through D-16 remain DEFERRED. Approved 30-day unprocessed application expiration returns current member verification to unverified, deletes pending proof and permits reapplication; it is separate from rejection/revoke. Withdrawn attribution-bearing nicknames remain reserved; no surviving attribution-bearing public content requires no permanent reservation, with cleanup timing left for later design.
- canonical_record: SPEC D-01 through D-07 contain the previous concise constraints and complete supplied detail; D-03/D-07 carry nickname reservation and D-04/D-05 carry pending-expiration consequences. Task scope and decision rows reflect the same policy. D-08 through D-17 remain the prior approved/deferred record.
- authority_and_limit: These states/additions come from human approval, not executable tests, AI inference or historical code. Their repository transcription still requires review; the actual comparison and V0 results are recorded independently below. No policy approval is fabricated as a test PASS.

## Detailed-policy supplement: read-only preflight

- recorded_at: 2026-10-06T18:14:49+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 (clean pre-edit assigned branch)
- environment: Windows; Node 24.11.1; npm 11.6.2; read-only repository/document/Git inspection
- check: Current repository/branch/remote/index, required canonical records, approval source and pinned runtime
- command: git status --short --branch and --porcelain=v1 --untracked-files=all; git branch --show-current; git rev-parse HEAD and refs/remotes/origin/chore/3-mvp-product-spec; git ls-remote origin refs/heads/main refs/heads/chore/3-mvp-product-spec; git diff --cached --name-only; git diff --check; read AGENTS/workflow/SPEC/task/evidence/security/database rules and complete supplied request; node --version; npm --version
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-5
- observed: Clean chore/3-mvp-product-spec with empty index; local/actual remote/tracking heads equal the subject SHA and remote main remains 2516703500c8f64c58111e024cd7503b05227f6b. Required records and full approval/request were read before edits; runtime matches the pins. The contract transitioned before SPEC and records the explicit stop before Git lifecycle advancement. This source confirms two human-approved additions and no state change for any decision group.
- evidence: Actual ref/status output; runtime output; approval source fingerprint recorded separately above
- limitations: This verifies the pre-edit repository, not the new supplement or product behavior. No new Issue API lookup, CI, production access, installation or audit result is claimed.

## Detailed-policy supplement: observed V0, source and consistency validation

- recorded_at: 2026-10-06T18:23:42+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus only uncommitted docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md; complete Issue diff compared with 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation reused
- check: Harness, exact scope/index/refs, seventeen matching decision states, complete source transcription, prior-policy preservation and the two gap consistencies
- command: npm run check:harness; git diff --check; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; focused Node assertions reading all three documents, the supplied request and git show 155d53262b4c72660653573df12be6d94783bf79:docs/product/SPEC.md, checking git diff <resumed/base> --name-only, git status --porcelain=v1 --untracked-files=all, git diff --cached --name-only, git ls-files --others --exclude-standard, branch/local/tracking/actual remote refs and git rev-list --left-right --count HEAD...origin/chore/3-mvp-product-spec
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-2, AC-3, AC-4, AC-5 documentation preparation, AC-6, AC-7
- observed: Harness passed required structure, two task contracts, local links, tracked filenames/direct-import guards and 52 deterministic fixtures. Working/full-Issue whitespace checks passed. Both diff ranges and all working-tree entries contain exactly the three allowed documents, with empty index/no untracked paths. HEAD, actual origin branch and tracking ref remain the subject SHA; ahead/behind is 0/0 and no new commit/push occurred. SPEC/contract contain seventeen ordered matching states: fourteen HUMAN_APPROVED, three DEFERRED, no active UNDECIDED row. All seven detailed bodies and ten new consistency requirements match the source after whitespace/heading/D-ID/first-MVP normalization. Prior concise constraints match after exactly three approved gap edits; D-08 through D-17 and their previous consistency/gates are unchanged. Explicit assertions confirm D-03/D-07 reserved nicknames, no-content exception and later cleanup timing, plus D-04/D-05 expiration/unverified/proof-deletion/reapplication and rejection distinction. The two Guest denials and original 7-day/90-day retention constraints remain preserved. All three documents pass newline/trailing-whitespace/conflict checks.
- evidence: Concise harness/assertion PASS; SPEC LF-normalized SHA-256 f7712be6bb513b6ed554ab5c640d5b15491db53f709a53f7dbd4d18e3edef6ad; separate approval-source fingerprint above. Final checkpoint/evidence metadata is rechecked before reporting.
- limitations: These are executed documentation assertions and V0 results, not tests proving product-policy truth or future runtime behavior. The supplement is uncommitted and not in the remote SHA. Human/full-Issue fresh-context review, CI, application correctness and Issue completion are not established.

## Detailed-policy supplement: manual cross-decision review

- recorded_at: 2026-10-06T18:23:42+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus the same uncommitted three-document diff
- environment: Documentation/source review only; no application execution
- check: D-01 through D-07 against preserved D-08 through D-17 policy meanings
- command: Manual comparison of supplied approval, preserved concise constraints, detailed SPEC sections, decision table and both consistency sections; focused diff/heading/policy-location reads
- result: PASS
- exit_code: null (manual documentation review)
- acceptance_criteria: AC-2, AC-3, AC-6, AC-7
- observed: Reviewed separate email/member verification and application/account/restriction concepts; 30-day expiration differs from rejection/revoke/periodic expiration and keeps mandatory proof deletion. Nickname reservation follows retained public attribution while no-attribution cleanup timing remains unspecified. Guest public read and Member subscriptions remain distinct from verified contributions; D-09/D-11 self-evaluation denials remain applicable. D-07 evidence-attachment exception matches D-08; validity/accuracy is separate from abuse reports; revisions, acceptance, helpful evaluation, open questions and withdrawn archive/acceptance rules remain aligned. Reviewer-only proof access and capability/restriction/audit constraints remain consistent with D-17; timetable/course/snapshots remain DEFERRED. Existing stronger privacy/history/retention/denial constraints were retained rather than weakened by descriptive detail. No unprovided admin-evaluator access, abuse-invalidation rule, exact sanction/audit period or technical implementation was supplied.
- evidence: SPEC D-01 through D-17, both consistency sections, preserved prior-text assertions and updated contract
- limitations: Implementer review is not the workflow's independent fresh-context/human completion review. No product decision itself is reported as an executable test result; unspecified future cases remain unspecified.

## Detailed-policy supplement: actions not performed

- recorded_at: 2026-10-06T18:23:42+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus the three uncommitted documents
- environment: Documentation-only phase; no services/production access
- check: V1/V2/runtime/DB checks, installation/audit/remediation, staging/commit/push and lifecycle advancement
- command: NOT_RUN
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: AC-4, AC-5, AC-8
- observed: Typecheck/tests/build are not applicable to unchanged code/config/runtime. No new npm ci or audit, dependency remediation, API/UI/Auth/RLS/admin/schema/migration/infra/timetable implementation or live scraping was run. No staging, commit/push, PR, Issue update/closure, merge or deployment was performed. The human requires this report and stop before further lifecycle work, overriding routine checkpoint timing. Previous remote recovery applies to the prior snapshot only.
- evidence: Current contract approval boundaries, unchanged commit refs and empty index
- limitations: This supplement still needs human review and later authorized remote recovery; Issue #3 is incomplete and feature implementation remains unauthorized.

## D-04/D-09 supplements: human decision source (not a test result)

- source_date: 2026-10-06, Asia/Seoul
- source: Latest human-supplied request approving exactly the D-04 state-axis clarification and D-09 evaluator-withdrawal policy; complete request SHA-256 after BOM removal/LF normalization e4b8f3c089eb5d7e9e9d59331056da793adac99f1b864de8ff1b1f3ae7a27f61
- synchronization: D-01 through D-13/D-17 remain HUMAN_APPROVED; D-14 through D-16 remain DEFERRED; no D-18 or UNDECIDED group. Separate member verification, application processing and operational restriction; applicant cancellation is not revocation. Preserve normal D-09 evaluations, revision aggregates and original evaluation times after evaluator withdrawal, without new public evaluator identity. Exact post-withdrawal linkage/retention and confirmed-abuse invalidation detail remain later design.
- canonical_record: SPEC D-04/D-05 and related D-02/D-06/D-17 state references; added D-09 withdrawal block; synchronized task rows/scope/checkpoint. Preserve the existing detailed uncommitted policy record and D-11/DEFERRED bodies.
- authority_and_limit: HUMAN_APPROVED is supplied human authority, not a test outcome. Transcription still requires human review. Existing 30-day/7-day/90-day limits, nickname reservation and other policies are retained; no implementation or Git lifecycle advancement is authorized.

## D-04/D-09 supplements: read-only preflight

- recorded_at: 2026-10-06T19:24:55+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus the already present uncommitted three-document policy record, before this supplement
- environment: Windows; Node 24.11.1; npm 11.6.2; read-only document/Git inspection
- check: Latest working policy/source, branch/index/scope, actual remote/tracking/local heads and pins
- command: Read AGENTS/workflow/current SPEC/task/evidence/security/database rules and full latest request; git status --short --branch and --porcelain=v1 --untracked-files=all; git diff --cached --name-only; git diff --check; git rev-parse HEAD and origin/chore/3-mvp-product-spec; git ls-remote origin refs/heads/main refs/heads/chore/3-mvp-product-spec; node --version; npm --version; read-only Node SHA-256 of the LF-normalized working documents/source
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1, AC-4 preflight, AC-5
- observed: Assigned branch resumed with exactly three unstaged modified documents, empty index and no untracked paths. Local/actual remote/tracking heads equal the subject SHA; main remains 2516703500c8f64c58111e024cd7503b05227f6b. Pre-edit SPEC fingerprint is f7712be6bb513b6ed554ab5c640d5b15491db53f709a53f7dbd4d18e3edef6ad; prior Task/Evidence fingerprints are d176868d52f2e905a5e6bf1ba8aae6ff0c0eedf437b53db8de43b88fdce10e24 and dd06a0789726cd05f474790d51c0c1290eec1ddf49e76fda094cc96b01acd73e. Contract scope transitioned before SPEC. The 19:24:55 timestamp records this entry; inspection began earlier in this turn.
- evidence: Actual status/ref/runtime output and pre-edit fingerprints; separate human source above
- limitations: This is inspection evidence, not new harness/product-runtime verification. No new Issue API lookup, dependency installation/audit, commit or push occurred.

## D-04/D-09 supplements: observed V0 and consistency validation

- recorded_at: 2026-10-06T19:28:03+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus only the uncommitted SPEC/task/evidence diff, including prior detailed-policy changes; full Issue range compared with 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation reused
- check: Harness/fixtures, pre-existing working-text preservation, latest source, decision states, state/retention/withdrawal/restriction consistency, exact scope/index/refs and whitespace
- command: npm run check:harness; inline Node assertions reading the three documents and human source, reversing the thirteen enumerated SPEC edits and comparing the pre-edit LF SHA-256, comparing the complete new D-09 body after formatting-only normalization, reversing enumerated task metadata edits and comparing earlier Evidence history; seventeen SPEC headings/task rows; D-04/D-05/D-06/D-09/D-11/D-17 clause assertions; git diff --check and git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; git diff <resumed/base> --name-only; git status --porcelain=v1 --untracked-files=all; git diff --cached --name-only; git ls-files --others --exclude-standard; git rev-parse HEAD/origin branch; git ls-remote origin assigned branch/main; git rev-list --left-right --count HEAD...origin/chore/3-mvp-product-spec
- result: PASS
- exit_code: 0 (harness and focused assertion command)
- acceptance_criteria: AC-1 through AC-7 documentation checks; AC-8 full-review/remote-recovery requirements remain outstanding
- observed: Harness passed required structure, two task contracts, local links, tracked filenames/direct-import boundaries and 52 deterministic fixtures. All prior uncommitted SPEC text outside thirteen enumerated state clarifications/additions is retained; prior Task/Evidence text/history is preserved outside listed metadata updates. The complete D-09 approval body is recorded with formatting/D-ID normalization only. Seventeen matching groups remain fourteen HUMAN_APPROVED, three DEFERRED, zero UNDECIDED; no D-18. D-04 current member state and application processing are distinct from restriction; applicant cancellation is distinct from revoke. D-05 still mandates 30-day unprocessed expiry/proof deletion/reapplication, approval-decision/rejection-notification 7-day deletion, prompt applicant-cancellation deletion and existing withdrawal audit maximum 90 days. D-09 normal withdrawn-evaluator assessments, aggregates and original times remain with their revisions consistently with unchanged D-11; evaluator identity remains private and exact post-withdrawal linkage/retention is left for later design. Existing meaningful-revision rules and confirmed-abuse/D-17 detail gates are retained. Current/full-Issue whitespace checks pass. Both diff ranges and working status contain exactly three allowed paths; index is empty and no untracked path exists. Local/tracking/actual remote remain the subject SHA, ahead/behind 0/0; remote main is unchanged.
- evidence: Actual concise harness/52-fixture and focused assertion PASS; SPEC LF SHA-256 61f6ff956e219383df1537c2c7faaf4df00fa29f5feb617a81f87a3a34bf0f31. Final checkpoint/evidence metadata is rechecked before the report.
- limitations: These are documentation checks on the explicitly identified uncommitted diff, not product-runtime tests, independent full-Issue review or a remote checkpoint containing this supplement. Human approval itself is not an executable PASS. No code/config/schema/dependency changed; V1/V2, installation/audit/remediation, services, implementation, staging/commit/push, PR, Issue update/closure, merge and deployment are NOT_RUN. Issue #3 remains incomplete.

## D-04/D-09 supplements: manual policy consistency review

- recorded_at: 2026-10-06T19:28:03+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus the same three uncommitted documents
- environment: Documentation/source review only
- check: Human-supplied fourteen consistency requirements against canonical SPEC and current Task Contract
- command: Manual comparison of the supplied state/event examples, proof lifecycle, D-09 withdrawal/identity/abuse/revision qualifiers, unchanged D-11 and D-06/D-17 boundaries; targeted section/line reads and preservation assertion output
- result: PASS
- exit_code: null (manual documentation review)
- acceptance_criteria: AC-2, AC-3, AC-5 through AC-7
- observed: Approval, rejection, expiration, applicant cancellation and later existing-verification revocation have distinct product meanings; no state machine merges restriction with verification. All required D-05 timing/mandatory-deletion consequences remain intact. Normal historical evaluation preservation neither reveals withdrawn evaluator identity nor requires keeping manipulated evaluations; confirmed-abuse handling remains separate later D-17 moderation/accountability detail. Exact account linkage, pseudonymization/unlink timing, internal-identifier retention and FKs are not selected. D-09's existing three labels, eligibility/non-self rule, one evaluation/change/cancel, current-revision reset and privacy remain unchanged. D-14 through D-16 remain DEFERRED; no new group or policy default. Contract/checkpoint and Evidence distinguish human approval from validation and point to human review before Git continuation.
- evidence: Approved source fingerprint, preserved working-text checks and SPEC/Task Contract cross-references
- limitations: Implementer documentation review is not independent fresh-context/human completion review. No feature implementation or new Git checkpoint is authorized; stop uncommitted/unpushed for human review.

## Review-ready checkpoint: supplied HUMAN REVIEW acceptance (not executable V0)

- source_date: 2026-10-06, Asia/Seoul
- source: Human review and checkpoint authorization; complete request LF-normalized SHA-256 5837c55566afec29908821ca38752e48f3e977aef70136b39f5351ebfdf11bc4
- reviewed_subject: Resumed 155d53262b4c72660653573df12be6d94783bf79 plus the full uncommitted three-document policy record; SPEC LF SHA-256 61f6ff956e219383df1537c2c7faaf4df00fa29f5feb617a81f87a3a34bf0f31
- human_review: PASS reported by the human for transcription fidelity/consistency, fourteen HUMAN_APPROVED/three DEFERRED/zero UNDECIDED groups; D-04 member/application/restriction distinction, cancellation versus revoke, D-05 mandatory expiry/deletion/reapplication, D-03/D-07 withdrawn-attribution nickname reservation, D-09 withdrawal/revision/time preservation and identity privacy/later linkage, SPEC/task/evidence consistency. No human-review blocker remains.
- authorized_action: Re-run actual V0, then explicitly stage/commit/push exactly the three approved documents; after confirmed remote recovery, record/verify/commit/push only task/evidence confirmation metadata. Product policy and decision rows remain frozen.
- authority_and_limit: Human review acceptance is a supplied review fact, not an executable V0 test or independent fresh-context review. Issue #3 remains incomplete; feature implementation is unauthorized. Do not begin fresh-context review, PR, Issue update/closure, merge or deployment. Earlier uncommitted-stop entries are historical and superseded only for these explicitly authorized Git steps.

## Review-ready checkpoint: final pre-commit V0

- recorded_at: 2026-10-06T19:42:40+09:00
- subject_commit: 155d53262b4c72660653573df12be6d94783bf79 plus only uncommitted SPEC/task/evidence; full Issue range compared with 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1; existing locked installation
- check: V0 harness/fixtures, frozen reviewed SPEC/decision rows, required cross-decision consistency, exact scope/index/refs and whitespace
- command: npm run check:harness; inline Node assertions reading SPEC/task/evidence, comparing frozen SPEC/decision-row/history fingerprints, seventeen headings/rows and D-04/D-05/D-06/D-09/D-11/D-17 clauses; git diff --check; git diff --cached --check; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; git diff --name-only <HEAD/base>; git status --porcelain=v1 --untracked-files=all; git diff --cached --name-only; git ls-files --others --exclude-standard; branch/HEAD/tracking/actual remote/main and ahead/behind checks
- result: PASS
- exit_code: 0 (harness and executed compact assertion invocation)
- acceptance_criteria: AC-1 through AC-7 documentation/checkpoint preparation; AC-8 completion review remains pending
- observed: Harness passed required structure, two contracts, links/tracked filename/direct-import guards and 52 deterministic fixtures. Approved SPEC LF/raw SHA-256 remains 61f6ff956e219383df1537c2c7faaf4df00fa29f5feb617a81f87a3a34bf0f31, and all decision rows are unchanged. Seventeen matching groups remain 14 HUMAN_APPROVED/3 DEFERRED/0 UNDECIDED. D-04 state/cancellation/revoke/restriction, D-05 mandatory 30-day/7-day retention and reapplication, D-09 withdrawal/revision/time/privacy/later linkage, unchanged D-11 withdrawal and D-06/D-17 separation pass the focused assertions. Human review remains separate from executable checks; old Evidence history is retained. Working/full-Issue scopes are exactly the three allowed documents, index empty, no untracked paths. Current/staged/full-Issue whitespace checks pass. Local/tracking/actual remote still equal the resumed SHA, ahead/behind 0/0; main remains the Issue base. This evidence metadata is rechecked before staging.
- evidence: Actual harness/52-fixture and compact assertion PASS; frozen SPEC fingerprint above
- limitations: The first oversized assertion invocation could not start on Windows (CreateProcess OS error 206), so that attempt was NOT_RUN, not a document-test failure or PASS. Removing unused payload brought the invocation to 17,502 characters; the same document checks then executed and passed. No policy/schema/config/dependency changed. Commit/stage/push confirmations are recorded only after observation in the follow-up. Fresh-context review, CI, implementation, audit/remediation, PR, Issue mutation, merge and deployment are NOT_RUN.

## Review-ready checkpoint: observed commit and remote confirmation

- recorded_at: 2026-10-06T19:45:43+09:00
- subject_commit: 52bfdbdb70668efb8a8fe1b994a5d957030c8a8a (meaningful human-reviewed Product Spec checkpoint; no policy changes during checkpoint recording)
- environment: Windows; pinned Node/npm; safe memory settings; existing locked installation
- check: Final pre-stage/staged scope, meaningful commit V0, push, ref equality and clean recovery
- command: Final npm run check:harness and focused policy/metadata/index/scope/ref assertions; git add -- docs/product/SPEC.md harness/tasks/3-mvp-product-spec.md harness/evidence/3-mvp-product-spec.md; git diff --cached --name-only and --check; git commit -m "docs: finalize approved AICHIVE MVP product specification"; committed npm run check:harness and assertions; git diff-tree --no-commit-id --name-only -r HEAD; git push origin chore/3-mvp-product-spec; git rev-parse HEAD and origin/chore/3-mvp-product-spec; git ls-remote origin assigned branch/main; git status --porcelain=v1 --untracked-files=all; empty-index/untracked/ahead-behind and full-Issue git diff --check assertions
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1 through AC-7 checkpoint/documentation components; AC-8 remote-recovery component only
- observed: Staged and committed paths were exactly SPEC/task/evidence, parent 155d53262b4c72660653573df12be6d94783bf79. Committed V0 passed harness and 52 fixtures; frozen SPEC/decision rows, all 17 states, required consistency and whitespace/scope checks passed. Push succeeded; local HEAD, tracking ref and actual remote all equal the subject SHA, ahead/behind 0/0. Tree clean, index empty, no untracked paths; main unchanged at 2516703500c8f64c58111e024cd7503b05227f6b. Human review PASS remains a separate supplied acceptance record. This follow-up changes only task/evidence confirmation and continuation metadata, preserving canonical policy.
- evidence: Actual commit/push and concise committed-V0/ref-check outputs; SPEC LF SHA-256 61f6ff956e219383df1537c2c7faaf4df00fa29f5feb617a81f87a3a34bf0f31
- limitations: These confirmations identify the meaningful snapshot before its minimal metadata follow-up; no future/self SHA is invented. Fresh-context review, CI, Issue completion, PR, merge, deployment and implementation are not established or started. Follow-up V0/staging/push is recorded only after execution; final actual branch head is reported to the human without another self-SHA commit.

## Review-ready checkpoint: metadata V0

- recorded_at: 2026-10-06T19:47:31+09:00
- subject_commit: 52bfdbdb70668efb8a8fe1b994a5d957030c8a8a plus only uncommitted harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; pinned Node/npm; safe memory settings; existing locked installation
- check: Known-confirmation metadata, frozen policy, exact two-file diff/full-Issue three-file scope, V0 and continuation
- command: npm run check:harness; git diff --check; git diff --cached --check; git diff --check 2516703500c8f64c58111e024cd7503b05227f6b; focused Node assertions comparing working SPEC with reviewed fingerprint and meaningful committed SPEC, unchanged seventeen decision rows, prior Evidence history, exact working/full-Issue scope, empty index/no untracked paths, confirmed SHA fields, human-review versus executable-validation separation, next exact action and local/tracking/actual remote refs
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3 through AC-7; AC-8 recovery preparation only
- observed: Metadata differs only in the two permitted task/evidence documents. SPEC fingerprint and decision rows remain unchanged; 14 HUMAN_APPROVED/3 DEFERRED/0 UNDECIDED groups and required policy consistency hold. Both checkpoint SHA fields name the actually verified/pushed meaningful snapshot; next exact action is fresh-context review of the complete Issue #3 Product Spec scope. Harness passed with 52 fixtures; current/staged/full-Issue whitespace and scope/ref checks passed. Branch heads remain the meaningful SHA with empty index/no untracked paths before follow-up staging. Final metadata record is rechecked in the staged candidate before commit.
- evidence: Concise metadata harness/52-fixture and focused assertion PASS; known meaningful SHA above
- limitations: This tests the identified metadata diff, not a future/self SHA. Follow-up commit/push/final-head equality is verified and reported after execution without another self-reference commit. Fresh-context review, PR, Issue completion/closure, merge, deployment and feature implementation remain unstarted/unauthorized in this phase.

## D-05 review fix: independent review disposition and human authorization (not executable V0)

- source_date: 2026-10-06, Asia/Seoul
- reviewed_subject: b8cd79e4d1c47317cff47f94144c600414ca17e5; full Issue range from 2516703500c8f64c58111e024cd7503b05227f6b
- review_verdict: REVIEW PASS WITH MINOR/NOTES; BLOCKER 0 / MAJOR 0 / MINOR 1 / NOTE 2
- review_source: Completed independent read-only review of canonical repository records/Git history; the human follow-up confirms the verdict and authorizes this fix. Follow-up request LF-normalized SHA-256 31559b69d227594905ecbaf59afd9c72dafa596a346848ce3b63f8c1c83fa70b
- MINOR_1: D-05 summary/detail wrongly assume approved/rejected proof is already deleted at withdrawal within the seven-day deadline. Correct the time relationship only; preserve approval-decision-plus-7-days and rejection-notice-plus-7-days, with no immediate approved/rejected withdrawal deletion rule or new deadline. Pending withdrawal proof remains an immediate deletion target.
- NOTE_1: D-09/D-11/D-17 evaluator admin access and confirmed-abuse invalidation details remain intentional later policy; no new access/capability/procedure.
- NOTE_2: Nickname cleanup timing, withdrawn evaluator linkage/retention, meaningful-revision technical detection and exact sanction/audit periods remain intentional later design; no schema/identifier/pseudonymization/period choice.
- authority_and_limit: Review judgement and human clarification authorization are separate from executable validation. Only SPEC/task/evidence may change; commit/push follows actual passing validation. Re-review, PR, merge, Issue close, dependency remediation and feature implementation are not authorized.

## D-05 review fix: observed read-only preflight

- recorded_at: 2026-10-06T20:08:54.366+09:00
- subject_commit: b8cd79e4d1c47317cff47f94144c600414ca17e5 (clean pre-edit checkout)
- environment: Windows; Node 24.11.1; npm 11.6.2; read-only Git/document inspection
- check: Assigned branch, clean scope/index, actual remote/tracking/local heads, current D-05 and workflow/constraint records
- command: Read current SPEC/task/evidence/workflow/AGENTS/security/database rules and supplied review-fix request; git status --porcelain=v1 --untracked-files=all; git branch --show-current; git rev-parse HEAD origin/chore/3-mvp-product-spec origin/main; git diff --cached --name-only; git ls-remote origin assigned branch/main; node --version; npm --version
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1
- observed: Assigned branch is chore/3-mvp-product-spec; local/tracking/actual remote equal the subject SHA. Tree clean, index empty, no untracked paths. Main remains 2516703500c8f64c58111e024cd7503b05227f6b. Runtime matches pins. Current contract was transitioned before the two D-05 replacements.
- evidence: Actual concise ref/status/runtime output; current review disposition/source above
- limitations: This is preflight only, not current-fix V0 or commit/push evidence. Existing locked installation is reused; no installation/audit, services/production access, Issue API update, PR or re-review. Approved execution fallback is reused for the previously observed Windows ACL sandbox limitation.

## D-05 review fix: observed pre-commit V0 and preservation checks

- recorded_at: 2026-10-06T20:11:19.957+09:00
- subject_commit: b8cd79e4d1c47317cff47f94144c600414ca17e5 plus only uncommitted docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md; full Issue range compared with 2516703500c8f64c58111e024cd7503b05227f6b
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; NEXT_TELEMETRY_DISABLED=1; existing locked installation
- check: V0/52 fixtures, exact D-05 clarification, unchanged other policies/decision rows, D-04/D-05 state/retention, review disposition and complete/current file scope
- command: npm run check:harness -- --fixtures; focused inline Node assertions reconstructing SPEC from reviewed HEAD with exactly the two approved replacements, LF SHA-256, complete unchanged D-04/D-09/D-11/D-14 through D-16 sections and decision rows, 17 ordered states, D-04 state/D-05 retention clauses, unchanged historical Evidence and exact next action; git branch --show-current; git diff --name-only/current full-Issue range; git diff --cached --name-only; git ls-files --others --exclude-standard; git diff --check/current staged full-Issue range; manual SPEC diff review
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1 through AC-7 bounded documentation checks; AC-8 re-review remains pending
- observed: Harness and all 52 listed deterministic fixtures passed. SPEC differs by exactly the two authorized withdrawal passages; every other product-policy byte is preserved after LF normalization. D-04/D-09/D-11/D-14 through D-16 and all task decision rows are unchanged; states remain 14 HUMAN_APPROVED/3 DEFERRED/0 UNDECIDED. Mandatory 30-day expiry/unverified/deletion/reapplication, approval-decision and rejection-notice seven-day deadlines, prompt applicant-cancellation deletion, immediate pending-withdrawal deletion target, audit maximum 90 days, proof/audit separation and reviewer-only access remain intact. Both NOTES stay later design with no new policy. Historical Evidence is preserved. Working/full-Issue scope is exactly the three allowed documents; index empty, no untracked files and whitespace checks pass.
- evidence: Actual concise fixture/assertion PASS; SPEC LF SHA-256 38442fd82d22efbcbbde0b1052bf1bf7dd3a2162a730a7cd7687f0d5762184c5
- limitations: This identifies the reviewed HEAD plus explicit uncommitted diff, not a future commit or push. Final evidence/continuation metadata is rechecked before commit. V1/V2/CI are NOT_RUN for unchanged code/config/runtime; no installation/audit/remediation, services/scraping, feature implementation, PR/Issue mutation, merge/deployment or fresh-context re-review. Historical dependency-audit FAIL remains unresolved in separate scope.

## D-05 review fix: observed committed V0 and remote checkpoint

- recorded_at: 2026-10-06T20:14:30.958+09:00
- subject_commit: 934a3a70ffba163cd6a5e9b6ccf70320b1268d68 (review-fix commit; parent b8cd79e4d1c47317cff47f94144c600414ca17e5)
- environment: Windows; Node 24.11.1; npm 11.6.2; workflow safe memory settings; existing locked installation; Git transport to origin
- check: Final working/staged/committed scope and V0, push, actual ref equality and clean recovery
- command: Final inline preservation/state/retention/history/continuation and exact-scope assertions; confirm unchanged remote branch/main; git add -- docs/product/SPEC.md harness/tasks/3-mvp-product-spec.md harness/evidence/3-mvp-product-spec.md; staged assertions and npm run check:harness; git commit -m "docs: clarify verification proof retention on withdrawal"; committed assertions and npm run check:harness; git push origin chore/3-mvp-product-spec; git rev-parse HEAD origin branch; git ls-remote origin assigned branch/main; git status --porcelain=v1 --untracked-files=all; git rev-list --left-right --count HEAD...origin/chore/3-mvp-product-spec
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1 through AC-7; AC-8 remote-recovery component only
- observed: Staged/committed scope was exactly SPEC/task/evidence. Actual fix commit passed V0 and 52 deterministic fixtures plus exact two-replacement/all-other-policy preservation, D-04/D-05 state/30-day/7-day/90-day invariants, unchanged D-09/D-11/D-14 through D-16 and decision rows, historical Evidence and whitespace/scope guards. Push succeeded. Local/tracking/actual remote heads all equal the subject SHA; tree clean, index empty, no untracked files, ahead/behind 0/0. Main remains 2516703500c8f64c58111e024cd7503b05227f6b. No NOTE policy was supplied or changed.
- evidence: Actual concise staged/committed V0 and assertion PASS plus commit/push/ref outputs; SPEC LF SHA-256 38442fd82d22efbcbbde0b1052bf1bf7dd3a2162a730a7cd7687f0d5762184c5
- limitations: This is confirmed recovery of the D-05 clarification, not fresh-context re-review or Issue completion. The following metadata commit cannot predict its own SHA; final actual head is verified/reported from refs. V1/V2/CI, installation/audit/remediation, application/schema/infra work, live scraping, PR/Issue mutation, merge and deployment remain NOT_RUN.

## D-05 review fix: observed metadata V0

- recorded_at: 2026-10-06T20:15:36.035+09:00
- subject_commit: 934a3a70ffba163cd6a5e9b6ccf70320b1268d68 plus only uncommitted harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md
- environment: Windows; Node 24.11.1; npm 11.6.2; workflow safe memory settings; existing locked installation
- check: Minimal confirmed-checkpoint metadata, frozen SPEC/decision rows and history, exact two-file/full-Issue scope, V0 and continuation
- command: npm run check:harness; inline Node exact-two-replacement/SPEC-hash/all-other-policy/state/retention/history/next-action and metadata-scope assertions; git diff --check/current staged full-Issue range; git diff --stat
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-3 through AC-7; AC-8 recovery record only
- observed: Metadata changes exactly task/evidence. SPEC equals the fix commit with unchanged LF SHA-256 38442fd82d22efbcbbde0b1052bf1bf7dd3a2162a730a7cd7687f0d5762184c5; every other product policy and decision row remains preserved, with 14 HUMAN_APPROVED/3 DEFERRED/0 UNDECIDED. D-04/D-05 state/30-day/7-day/90-day invariants and historical Evidence remain intact. Both NOTES stay later design. Harness passed with 52 fixtures; whitespace/scope/empty-index/no-untracked guards passed. Both checkpoint SHA fields identify the actually verified/pushed fix. Next exact action is fresh-context re-review after the D05 MINOR clarification.
- evidence: Actual concise metadata harness/assertion PASS and two-file diff; known confirmed fix SHA above
- limitations: This names the fix plus identified metadata diff, not a future/self commit SHA. Final metadata candidate is rechecked before commit and actual push/ref/clean results reported after execution. Re-review/PR/Issue completion/merge/deployment/feature implementation remain unstarted.

## Post-merge closeout: observed main and lifecycle

- recorded_at: 2026-10-06T21:06:55.849+09:00
- subject_commit: 88db922258b0e101933546adf7418025256931dc (inspected main squash commit, before current-state documentation edits)
- environment: Windows; Node 24.11.1/npm 11.6.2; read-only Git/GitHub metadata and document comparisons; no DB/application commands
- check: PR #4 / Issue #3 completion, canonical three documents on main, final decision states, unchanged application scope and need for current-state documentation closeout
- command: Authenticated read-only GET pulls/4, issues/3 and git/ref/heads/main; git status --porcelain=v1 --untracked-files=all; git branch --show-current; git rev-parse HEAD/main/origin/main; git ls-remote origin refs/heads/main; inline Node comparisons of git show <subject>:docs/product/SPEC.md, harness/tasks/3-mvp-product-spec.md and harness/evidence/3-mvp-product-spec.md against pre-edit local files, all seventeen decision headings/states; git diff --name-only 932828fdc44bd4e07e557c70433adb308004496c <subject> -- src db
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-8 (post-merge lifecycle observation only, separate from historical executable verification)
- observed: PR #4 is MERGED at the subject SHA and Issue #3 is CLOSED(completed). Pre-mutation main/local/tracking/actual GitHub main match with clean tree/empty index/no untracked paths. All three canonical documents exist on main and match their pre-edit worktree content after LF normalization. D01-D13/D17 are HUMAN_APPROVED (14), D14-D16 DEFERRED (3), UNDECIDED 0. No src/db application implementation was introduced by Issue #3; inspected main retains the existing application baseline. Current PROJECT_STATE and lifecycle introductions/continuations still describe pre-merge state and require separate documentation closeout.
- evidence: https://github.com/lgm645/aichive/pull/4; https://github.com/lgm645/aichive/issues/3; [Issue #5 evidence](5-post-merge-project-state.md)
- limitations: This new entry observes the main snapshot; it does not rerun historical V0 on squash main, change old PASS/FAIL/NOT_RUN, establish a fresh audit/current severity/remediation, or verify feature behavior, required checks or deployment. The closeout diff remains separate and uncommitted; historical review NOTES and product gates are unchanged.
