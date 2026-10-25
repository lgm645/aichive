# Evidence — Recovery form submission guard

[Task](../tasks/38-recovery-submit-guard.md) · [Issue #38](https://github.com/lgm645/aichive/issues/38)

## Reused local verification

The original subject was fcf411efefbdc8516f023a3be1f9ff43cc03caa3 plus only the three app files below. Its tracked base tree is identical to current main e96d5d1881fdfc2d9f45dee448210ad1ebf099db. On 2026-10-25 the handoff compared the files against the successful local verification manifest; all matched. This is reuse of observed evidence, not a claim that checks were rerun on a new commit.

| File | SHA256 of the verified local file |
| --- | --- |
| src/app/(auth)/recovery-form.tsx | b831f7d574c3c80fc451ca6b76a98adb955c9e65c1bc80d1af67e4c1774f26dd |
| src/app/(auth)/forgot-password/page.tsx | 584d2c327759be28671afebf67f6f4642f09fe219586ef348d674bddff27638b |
| tests/auth/recovery-form.test.ts | 01887f1fec0695c7895280c2dca954a431c9301c463918bef4c6279b6d66e24f |

~~~yaml
recorded_at: 2026-10-25T10:03:26+09:00
subject_commit: fcf411efefbdc8516f023a3be1f9ff43cc03caa3 plus the three hash-identified app files
environment: Windows; Node 24.11.1; npm 11.6.2; PGlite memory; empty live DB/Auth settings; telemetry off; external transports blocked
check: existing local implementation validation
command: node scripts/check-harness.mjs; node node_modules/typescript/bin/tsc --noEmit; node scripts/test.mjs; node node_modules/next/dist/bin/next build
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
observed: harness and typecheck passed; full suite 210/210 across 54 files; production build passed
evidence: retained local check summaries and preservation manifest; raw logs and temporary tools intentionally excluded
limitations: final persisted-pageshow refinement was checked with the focused 3-test suite, browser suite, typecheck and build; unrelated full-suite results were reused
~~~

The initial build was blocked by Windows sandbox junction creation; the same safe environment completed the build with the required local permission. This was not resolved by changing app/build configuration or contacting Auth.

~~~yaml
recorded_at: 2026-10-25T10:03:26+09:00
subject_commit: same hash-identified three-file diff
environment: isolated temporary headless Chromium; all browser routes fulfilled/aborted in memory; real installed SDK with mock transport; no live server
check: offline behavior, guard and shutdown verification
command: node --import tsx --test tests/auth/recovery-form.test.ts; external verify-fix.cjs; external guard-selftest.cjs; external control-channel-selftest.cjs
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
observed: focused form 3/3; browser/guard/shutdown 21/21; existing recovery guard 18/18; control channel 18/18
evidence: concise retained local test summaries; no temporary harness or raw log is part of this PR
limitations: memory simulations do not establish hosted recovery E2E success or the historical browser trigger
~~~

Single click, Enter, rapid double-click, same-tick requestSubmit twice, and clicks/Enter during a delayed request each produced one SDK/mock-provider call. The second same-tick submit was prevented. Success, SDK failure, HTTP error, connection failure, pending presentation, and fresh-document readiness were observed. The tests distinguish the pre-existing generic recovery response from actual SDK/provider success; this fix does not change that server contract.

The external harness additionally rejected duplicate recovery requests before the SDK, correlated HTTP/SDK IDs, retained a delayed first result, and explicitly reported an unfinished operation at its five-second observation deadline. Those temporary harness changes are excluded from this app PR.

## Handoff preservation and pending gates

~~~yaml
recorded_at: 2026-10-25T10:12:27+09:00
subject_commit: e96d5d1881fdfc2d9f45dee448210ad1ebf099db plus the same three-file diff and task/evidence documents
environment: local Git and read-only content comparison; no Auth or hosted DB operation
check: main relation, user work, prior artifacts and allowed upload scope
command: git status --short; git fetch origin main; git diff origin/main HEAD; file SHA256 comparison
result: PASS
exit_code: 0
acceptance_criteria: [AC-4, AC-5]
observed: main/base trees match; only the approved three app files existed as user work; 96 earlier evidence files and .env.local match; existing fix tools/logs retained outside Git
evidence: local handoff preservation snapshot; the complete PR diff will be restricted to the three app files and these two documents
limitations: hosted data was not queried; account preservation is by performing no live requests or writes
~~~

- Exact-head GitHub CI: NOT_RUN at this pre-commit checkpoint.
- Independent fresh-context review: NOT_RUN at this pre-commit checkpoint.
- Real recovery/Auth/email/password requests, hosted DB/configuration changes, migrations, scraping and deployment: NOT_RUN by scope.
- Existing signup E2E PASS evidence is preserved; no recovery E2E result is replaced by these offline checks.

## Initial committed CI and independent review

- Subject: 42974718837a1889ae995a7d7bfe5b3ba4651223, [Draft PR #39](https://github.com/lgm645/aichive/pull/39).
- Exact-head [Harness quality run 114](https://github.com/lgm645/aichive/actions/runs/40149908464): PASS, observed completed/success. This verifies the initial commit, not the later accessibility follow-up.
- A separate reviewer received only the repository, contract/evidence, and base/head range. It independently observed focused tests 3/3, harness/52 fixtures, diff checks, file hashes and preserved Auth/migration trees. It found one P2 issue, F-01: the pending status was created inside the busy form, potentially deferring the announcement.
- F-01 fix: keep an initially empty status region outside the form, set aria-atomic=true, and update its text while pending. Extend tests to require initial presence, sibling placement, pending text and reset. No submit-handler or server logic changed.
- Basis: [WAI-ARIA busy semantics](https://www.w3.org/TR/wai-aria-1.2/#aria-busy) and [W3C ARIA22](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22). The review was code/semantics based; actual assistive-technology speech was not tested.

~~~yaml
recorded_at: 2026-10-25T17:51:33+09:00
subject_commit: 42974718837a1889ae995a7d7bfe5b3ba4651223 plus F-01 component/test and scoped documentation changes
environment: Windows; Node 24.11.1; isolated headless Chromium; no live app server; all browser routes fulfilled/aborted in memory
check: focused accessibility fix and unchanged submit behavior
command: node --import tsx --test tests/auth/recovery-form.test.ts; node node_modules/typescript/bin/tsc --noEmit; external status-region-browser.cjs; git diff --check
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
observed: focused tests 3/3 and typecheck passed; browser Enter, rapid-click and same-tick submits each emitted exactly one POST followed by 303; the same pre-existing status node updated outside the busy subtree; fresh document reset; network attempts zero
evidence: retained concise follow-up browser result; temporary script and log remain outside Git
limitations: exact follow-up commit CI and re-review remain pending; no screen-reader speech test or real recovery E2E
~~~

## Resolved review and final-head handoff

- Reviewed code commit: a22e9d9ee8cd45fadc603d2f8f3e2de805466fc6. Local and remote SHA matched after push. The full base-to-head range still contains only the five allowed files.
- [Independent review record](https://github.com/lgm645/aichive/pull/39#pullrequestreview-5642350849): F-01 resolved; no new actionable findings. The separate reviewer independently repeated focused tests (3/3), harness/52 fixtures, diff/scope checks, and Git-object comparisons for Auth/session/server/proxy code and all 44 migrations. It read Issue #38 and confirmed the exact PR head/base.
- The reviewer did not independently rerun the external browser suite or validate screen-reader speech. Review is not human merge approval and does not establish hosted recovery E2E success.
- Preservation recheck: all 96 earlier evidence files, 31 minimal-fix artifact files and .env.local retain their recorded hashes. No live Auth/DB request or data mutation was made.
- This final handoff update changes only the task/evidence documents. The implementation and tests remain those reviewed at a22e9d9ee8cd45fadc603d2f8f3e2de805466fc6. The current PR head's CI and documentation-delta review will be linked in [PR #39](https://github.com/lgm645/aichive/pull/39); earlier code-commit CI must not be substituted for that final-head result.
- Draft status and the merge boundary remain: wait for explicit human merge approval. Do not resume the actual recovery E2E.
