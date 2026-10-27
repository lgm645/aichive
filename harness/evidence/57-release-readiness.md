# Evidence #57: Notice operations and deployed MVP readiness

Subject: main `799c2d385cab57317c62e6e17ad1bd1164f4b859`; inspection on 2026-10-27 KST. Repository changes are documentation only; authorized collector credential shutdown is recorded separately.

## Starting observations

- PASS: latest main equals PR #56 squash; main quality run [40426743129](https://github.com/lgm645/aichive/actions/runs/40426743129) success. Reviewed PR head `a783acd58f5f344cbdd9b767a11a8b771e66d24f` quality run 40425872635 success and submitted independent review PASS; automatic review summary is separately still running.
- PASS: [diagnostic run 40427336808](https://github.com/lgm645/aichive/actions/runs/40427336808), attempt 1, exact main: diagnostic=true, DB_READY, COLLECTOR_BATCH_READONLY_DIAGNOSTIC_READY.
- PASS: [live run 40428811645](https://github.com/lgm645/aichive/actions/runs/40428811645), attempt 1, same main: diagnostic=false, DB_READY, eleven source successes, 160 new rows. Completed 2026-10-27 09:50:59 KST.
- PASS: read-only Hosted aggregate agrees: 174 stored notices across eleven sources; Auth users 2. Auth sessions 2 are existing sessions and will not be modified.
- PASS: GitHub in-progress runs 0; collector DB sessions 0 at inspection.
- NOT_RUN: cleanup and full deployed public checks at this initial checkpoint. No new scraper, workflow dispatch, account or notice mutation performed.

| Source ID | Stored notices |
| --- | ---: |
| aic | 12 |
| cse | 15 |
| knu-haksa | 14 |
| knu-main | 9 |
| knussw | 15 |
| kosaf | 10 |
| library | 23 |
| see | 32 |
| seeai | 13 |
| startup | 15 |
| volunteer | 16 |

## Storage consistency and temporary access cleanup

- recorded_at: 2026-10-27 (Asia/Seoul)
- subject_commit: 799c2d385cab57317c62e6e17ad1bd1164f4b859
- environment: isolated Hosted aichive-demo, management aggregate/catalog queries only
- check: canonical IDs, first-seen ordering, account/subscription counts, collector shutdown
- command: aggregate SELECTs on public.notices, auth_private.accounts, notice_private.subscriptions, pg_roles and pg_stat_activity; guarded `ALTER ROLE aichive_notice_collect_haksa NOLOGIN PASSWORD NULL`
- result: PASS
- exit_code: null (connector operations)
- acceptance_criteria: [AC-2, AC-3]
- observed: current noncanonical IDs 0; first_seen_at > scraped_at rows 0; all 14 prior Haksa rows have first_seen before the diagnostic. No active GitHub collection run or DB collector session before cleanup. Guard checked exact role, no elevated flags and connection limit 1. Shutdown succeeded; later query confirms can_login=false, sessions=0, notices=174, accounts=2, subscriptions=8.
- limitations: no pre-run full-content fingerprints; full content preservation is NOT_VERIFIED. Existing two Auth sessions were not terminated. No user/notice rows or RLS policies were changed. A read-only follow-up first used incorrect public account/subscription table names and failed with 42P01; corrected private-schema aggregate passed without any mutation.

## Secret deletion access blocker

- recorded_at: 2026-10-27 (Asia/Seoul)
- subject_commit: 799c2d385cab57317c62e6e17ad1bd1164f4b859 (operational observation, no code change)
- check: remove temporary repository Secret and verify absence
- result: BLOCKED
- exit_code: null
- acceptance_criteria: [AC-3]
- observed: browser previously showed only AICHIVE_NOTICE_COLLECTOR_DATABASE_URL as a repository Secret and no environment Secrets. User explicitly approved irreversible deletion after seeing the review screen. An initial automatic-approval usage-cap failure prevented the click. Later getTab attempts returned `Local browser use is disabled in Work settings`, including after the user's intent to enable it. No delete action completed; its value was never read.
- next action: once browser access is enabled, reopen repository Actions Secrets, delete this exact Secret, confirm the dialog and observe its absence. Do not ask for the same approval again. Existing NOLOGIN/password removal already prevents reuse of the old collector credential.

## Deployed public observations

- recorded_at: 2026-10-27 (Asia/Seoul)
- subject_commit: collector/data receipts at 799c2d385cab57317c62e6e17ad1bd1164f4b859; exact deployed web SHA NOT_VERIFIED
- environment: https://aichive-eight.vercel.app, anonymous in-app browser
- check: public source pages and Q&A empty state
- result: PASS for observed subset only
- exit_code: null
- acceptance_criteria: [AC-4]
- observed: navigated all eleven source links and counted rendered notice-detail links; each count agrees with the table above. Public /qna displayed its explicit no-questions state. Earlier public /api/refresh rendered ok:false/code:REFRESH_DISABLED; HTTP status was not directly captured.
- limitations: no school links followed, no collector requests initiated. Search title was filled, but a source select locator failed before submission; search result correctness is NOT_RUN, not an application FAIL. Detail, pagination, guest private-route denial, hosted RSS and mobile checks remain NOT_RUN after browser access became disabled. No authenticated journey or Q&A mutation was performed.

## Local documentation preparation

- recorded_at: 2026-10-27 (Asia/Seoul)
- subject_commit: base 799c2d385cab57317c62e6e17ad1bd1164f4b859 plus Task #57 documentation diff
- environment: Windows, Node 24.11.1, npm 11.6.2
- check: pinned dependency installation
- command: npm ci --ignore-scripts --no-audit --no-fund
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-6]
- observed: 80 packages installed; no live scraper or database bootstrap executed. Runtime versions match .node-version/packageManager.
- limitations: harness/diff, final-head CI and fresh-context review still required; installation is not application acceptance. An initial combined documentation patch was rejected by automatic review for potentially mixing branch progress into PROJECT_STATE; it did not apply. The revised snapshot excludes cleanup/checkpoint/next-action state, which remains in task/evidence files.

## V0 checkpoint validation

- recorded_at: 2026-10-27T10:40:09+09:00
- subject_commit: base 799c2d385cab57317c62e6e17ad1bd1164f4b859 plus Task #57 documentation diff
- environment: Windows, Node 24.11.1, npm 11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, telemetry off
- command: npm run check:harness
- result: FAIL
- exit_code: 1
- acceptance_criteria: [AC-6]
- observed: Task #55 checkpoint State contained explanatory prose instead of one of the four allowed values. Corrected it to blocked; the milestone separately states merged/live success and the remaining operator acceptance. No checker or application code changed.

- Subsequent corrected-diff check: PASS, exit 0, same safe runtime; required structure, 27 task contracts, local links, tracked filenames/import boundaries and 52 deterministic dependency fixtures passed. `git diff --cached --check` also PASS (exit 0); exactly seven allowed Markdown files are staged. Source, tests, workflows, manifests and SQL are unchanged. No secret values, raw logs or personal DBs are included.
- Final-head CI and fresh-context review: NOT_RUN. Browser access/GitHub connector availability prevents creating the Draft PR and inspecting its checks in this session. Do not mark ready from local V0 alone.

## Remote documentation checkpoint

- recorded_at: 2026-10-27 (Asia/Seoul)
- subject_commit: 8b5b8aa619ea69e514cb579ffc694992a5bc18d0
- environment: Windows, Node 24.11.1/npm 11.6.2, explicit memory PGlite; no DATABASE_URL
- check: remote recoverability and exact-checkpoint V0
- command: git push -u origin chore/57-release-readiness; git rev-parse HEAD; git ls-remote origin refs/heads/chore/57-release-readiness; npm run check:harness; git diff --check; git status --short
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-5, AC-6]
- observed: local and remote full SHAs agree; exact committed tree passes harness (27 contracts, 52 fixtures), diff check and clean-worktree inspection. Worktree Git metadata required sandbox escalation; only seven scoped Markdown files were committed. No app/runtime/schema change or merge/deployment occurred.
- limitations: this receipt/checkpoint/plan update is a later metadata-only commit. Final-head CI and independent fresh-context review remain unobserved. Browser attempts still return disabled; Secret removal, remaining public journeys and Draft PR creation remain BLOCKED. Existing deletion approval is not missing.

## Resumed operational and deployed observations — 2026-10-27T16:38:00+09:00

Subject web main: `e7dd35e7d27ac48aba2e0c273eeee2e8aa66ec44`. Documentation base is now that main, incorporated by merge `a0808ab63dda537aaa61e280b3c31cb698a30be5` into the existing Task #57 branch. No shared history was rewritten. Earlier failures and blocked checks above remain valid for their original times.

| Check / criteria | Result and direct observation |
| --- | --- |
| Main and deployment (AC-1/5) | **PASS**: PR #61 merged at c497d317f0039b5d00ffb6b1328afb7f025f65a7; PR #59 merged at e7dd35e7d27ac48aba2e0c273eeee2e8aa66ec44. [Main CI 40448529878](https://github.com/lgm645/aichive/actions/runs/40448529878) completed success. That main has successful [Vercel status](https://vercel.com/aaa124/aichive/HjodWXMa65513CMYwRZkHx9oyW8e). Alias DOM does not independently expose a build SHA. |
| Temporary Secret (AC-3) | **PASS**: GitHub Actions Secrets UI shows `This repository has no secrets` and no environment Secrets. CLI `gh secret list --repo lgm645/aichive --json name` independently returns `[]`. This proves current absence, not which actor completed deletion. No value was read, copied or restored. |
| Scheduled collection (AC-3/5) | **PASS**: GitHub workflow metadata for `.github/workflows/scrape.yml` reports `disabled_manually`. No enable/dispatch/credential creation was performed. Earlier role shutdown receipt remains the DB evidence; no live DB re-query in this review. |
| All-notices terminal (AC-4) | **PASS**: rendered table with 50 current-page notices, 11 supported sources and page 1. Screenshot visually confirms terminal table, filters and header. These are page counts, not total-record counts. |
| Search and detail (AC-4) | **PASS**: UI title search `해동` returns four matching notices. Detail `/notices/detail/cse%3A29486` shows matching scholarship title, published 2026-10-26 and the expected CSE original-link URL; original site was not fetched. One automation click timed out; direct navigation to the previously observed detail link succeeded. |
| Existing-session account (AC-4/5) | **PASS (read only)**: profile displays a signed-in, member-unverified account, completed nickname setup, verification guidance and logout control; login/signup guest links absent. No nickname, email, account identifier or screenshot of private profile retained in repository evidence. No credential entry/logout/form submission. |
| Personal feed/subscriptions (AC-4/5) | **PASS (read only)**: existing authenticated personal terminal feed renders; source list shows existing subscribed and unsubscribed controls. No subscription button pressed. This does not prove fresh login or subscription mutation. |
| Q&A navigation (AC-4/5) | **PASS (read only)**: Q&A renders explicit no-questions state; member verification required for writing; moderator review link absent in the observed ordinary/unverified session. This is not an anonymous-session result or server denial test. |
| Narrow-layout check (AC-4/5) | **PASS for observed width only**: menu, stacked search controls and terminal rows rendered; measured `documentElement.clientWidth === scrollWidth === 469`, so no document horizontal overflow. Requested viewport override was 390x844, but effective CSS width was 469: do not claim exact 390px/device coverage. Override reset afterward. |
| Fresh anonymous/login recheck | **BLOCKED**: later IAB access returned disabled in Work settings. Prior public observations remain historical; no fresh sign-in, confirmation email, password recovery or logout was executed. |
| Write journeys and privileged actions | **NOT_RUN**: signup/profile/subscription/question/answer/feedback writes need the [isolated plan](../../docs/development/WRITE_FLOW_VERIFICATION_PLAN.md) and explicit target approval. No real proof, admin grant, new scrape, DB change, merge or deployment. |

Local screenshot evidence was retained for Secret absence, the terminal desktop and narrow layout; screenshots contain no credential values. Repository evidence is this concise observation record, not raw screenshots/logs.

## Documentation verification and review checkpoint

- Subject: `a0808ab63dda537aaa61e280b3c31cb698a30be5` plus the seven allowed Task #57 documentation updates described above.
- Windows Node 24.11.1 / npm 11.6.2; PGlite memory, DATABASE_URL removed, telemetry off.
- Offline sandbox reinstall **FAIL**, exit 1, because its isolated cache lacked `whatwg-mimetype`; online pinned `npm ci --ignore-scripts --no-audit --no-fund` retry **PASS**, exit 0 (80 packages). Dependency versions and lockfile are unchanged.
- Review scope: only seven contracted Markdown files differ from latest main; no source/test/config/schema/workflow change. Historical failure receipts retained. Main snapshot contains merged/deployed facts only; branch progress remains here and in the task.
- Safe `npm run check:harness` and `git diff --check`: **PASS**, exit 0 (29 task contracts / 52 boundary fixtures). The seven-file documentation scope was inspected against current main; no private data or credential values added.
- Final-head CI and submitted review: pending; no completion or merge inferred. PR #63's independent branch/checks do not establish this documentation head's CI result.
