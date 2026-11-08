# Evidence #115: UI/UX journeys

Base: 0a4b056317ce20d1c45619352779f2081dfd2fa8. Implementation evidence will record exact tested commits and actual observations. Existing historical audit observations are design inputs, not post-change PASS.

- Preflight: PASS — original unrelated dirty checkout identified; clean latest-main review checkout reused; branch fix/115-uiux-journeys.
- npm ci: PASS — installed97 pinned packages; initial sandbox attempt failed with npm exit-handler error; retry with network access succeeded. No dependency/lockfile changes.
- Initial automated acceptance: NOT_RUN at initial checkpoint; final commit-specific PASS is recorded below.
- Initial browser acceptance: NOT_RUN at initial checkpoint; scoped synthetic observations are recorded below. Production mutation is outside scope.


- Typecheck during implementation: PASS — latest observed tsc exit0 before subsequent small form/auth edits; not a final-head result.

## Implementation checkpoint after c6b8204 (uncommitted scoped UI diff)

- PASS — Typecheck exit0 after draft-scope, search recovery and confirmation focus changes.
- FAIL — First safe verify: harness/typecheck passed; tests 373/378. Repaired stale VM auth dependency and expected return-path URLs, and updated the intentionally changed search-before-refresh assertion. Collector socket test was blocked by sandbox EACCES on local loopback; rerun requires loopback access. A later focused run found an extra literal color in shadow; replaced it with existing-token color-mix.
- PASS — Hydrated local synthetic form: final confirmation received focus; cancel retained the textarea and masked input; fixture POST counter stayed0 before confirmation. Double-submit pending lock observed. No real account, DB or provider used. Final result and draft journeys still pending.
- NOT_RUN — Hosted account/provider/image proof and real notification permission flows are outside this isolated verification.

## Review checkpoint after 41e9c6 (scoped uncommitted diff)

- PASS — Focused app/signup/mail tests 84/84 before final redirect-envelope additions.
- FAIL — Safe full verify on 41e9c6: 379/381 tests passed; a fixture supplied an empty personal catalog, and the login regression expected the wrong existing safe error code. Both corrected. Loopback cancellation test passed with local socket access. Build did not run after test failure.
- PASS — Synthetic hydrated browser: 390px core course list and search; 320px document width equals client width (305 CSS px excluding scrollbar); add/conflict feedback; internal leave/cancel/focus; guest draft offered after simulated member switch with0 selected until explicit restore; restore produced1 course/3 credits and a simulated409 retained it. Question menu round trip offered explicit restore; title/body/category restored; duplicate submit showed pending. No actual account or provider used.
- PASS — Static detector on changed UI files:0 primary findings,12 advisories; every advisory line exists verbatim in base main. They concern existing legacy typography/radii/backdrop values. No new source waiver or design-system rewrite. Source scan is not a rendered accessibility conformance result.
- PASS — Route inventory:41 page.tsx files;41 now carry page-specific metadata. Baseline full route/action coverage is retained in docs/exec-plans/115-uiux-audit.md.
- NOT_RUN — Independent fresh-context review and hosted role/provider/permission workflows. Draft PR remains the review boundary.

## Final implementation verification

```yaml
recorded_at: 2026-11-08T05:30:20+09:00
subject_commit: 4b134c8758096aa2e0bdf795eefcfce164be5043
environment: Windows; Node24.11.1; npm11.6.2; pglite memory only
check: safe full verify
command: DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL absent NEXT_TELEMETRY_DISABLED=1 npm run verify
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6]
observed: Harness including52 deterministic boundary fixtures, typecheck,383/383 tests and production build passed.
limitations: Deterministic automation plus scoped synthetic browser observations; not a hosted-role or production verification.
```

- PASS — Prior complete verify at42c11b5 also passed383 tests/build. Follow-up e752c4e passed86 focused UI/auth tests and build. Final4b134c8 adds pending-control snapshot protection, and the final full verify above includes that regression. One intermediate sandbox-only build failed Windows junction creation with os error5; retry with local build access passed. No dependency or lockfile changes.
- PASS — Hydrated browser snapshots at42c11b5 and the final presentation at e752c4e:320/390 mobile course rows show code/instructor/time/credits;1280 desktop table retained;768 and1280 document/client widths matched (753/1265 CSS px excluding scrollbar);320 matched305. Add/remove/undo restored1 course/3 credits, and simulated409 retained the working course. The guest-to-member simulation required explicit restore before adding the guest course. Question menu round trip restored title/body/category and a simulated failure retained them.
- PASS — Final common-form simulation before4b134c8: final confirmation was focused with POST counter0; double activation sent exactly1 POST; coded failure focused the alert and retained textarea/masked synthetic input, with the submit control re-enabled. The final pending-input freeze was verified by the added deterministic control-state assertions, not another browser run. No real credential or file was used.
- PASS — Final source review covered the full118-file PR range against0a4b056. Most route-only edits add metadata. Checked native body allowlists/303 fallback, exact page+fragment and cookie transport, unchanged service authority/version gates, account/guest isolation, no hidden-field/file/password draft serialization, optional scope failure without guest downgrade, and read-only notice contracts. Corrected comment eligibility copy and pending-edit divergence. This is the implementer's source review, not independent fresh-context approval.
- PASS — Forbidden-path comparison: no changes in auth/qna/notices/admin/platform feature services, SQL/migrations, package manifest or lockfile. The original fix/48 checkout still has its original unrelated dirty paths and was not edited by this task.
- NOT_RUN — Hosted login/mail delivery/recovery, actual verification proof upload/reviewer actions, real sanctions/content moderation/subscriptions, push permission/delivery, physical-device touch, screen reader and in-flight BFCache restore. Independent review remains outstanding.
- NOT_RUN — Final PR-head CI at evidence-writing time; it is tracked on Draft PR #116 separately from local verification. No merge or deployment.
- FAIL — Evidence-only checkpoint eeba2a1 used a descriptive task State outside the harness enum. Corrected to ready-for-review; application code remains identical to fully verified4b134c8. This is a documentation-schema repair.
- PASS — check:harness after the State correction: required structure,52 contracts, local links, tracked filenames and52 deterministic dependency fixtures passed. Full application verification remains the4b134c8 result above.

## Authorized follow-up checkpoint (578f18b plus scoped diff)

- PASS — Preflight: clean local branch matches open Draft PR #116 at578f18b; its GitHub Harness quality run42411563604 completed successfully. Issue #115 remains open.
- PASS — Intermediate typecheck after shared loaded-list filters, bounded list-return composition and operator recovery UI.
- PASS — Focused app/auth regressions90/90 after correcting the new test's expectation to canonical percent-encoded Korean query text. Earlier89/90 failure was an assertion encoding mismatch, not unsafe navigation.
- NOT_RUN — Full follow-up verify/browser and field feedback integration; current checkpoint is WIP. No provider/DB/DTO policy change.

## Follow-up validation on 132d654 plus the field and recovery diff

- PASS — Node 24.11.1 and npm 11.6.2. `npm run check:harness` and `npm run typecheck` passed. Focused `node --import tsx --test tests/app/*.test.ts tests/auth/signup.test.ts tests/auth/recovery-form.test.ts` passed 96/96. The tests cover field-code mapping, form recovery after an interrupted page restore, search and paging link rendering, safe native/JSON destinations, and operator recovery links.
- FAIL — Sandboxed `npm run verify` on the intermediate follow-up diff passed the harness, typecheck, and 390 of 391 tests. The collector cancellation test hit EACCES on local loopback, as in the previous sandbox attempt. The command stopped before build.
- FAIL — A separate sandboxed `npm run build` reached the Windows junction creation step and was denied by the sandbox with OS error 5. The webpack alternative also failed without a useful diagnostic. Production build verification remains outstanding for this diff.
- PASS — Impeccable source detector on changed UI files returned zero primary findings and nine advisories. This was a source scan.
- BLOCKED — `node scripts/ui-journey-preview.cjs` with host local socket access was not executed because automatic approval review reported a usage limit. Keyboard focus, responsive layout, and preservation of a typed value through interactive filter changes remain to be observed in the browser. The synthetic fixture uses local demo data.
- PASS — Scoped source review confirmed existing service gates and POST field names, and found no changes in SQL, feature service implementations, dependencies, or notification DTOs.

## Follow-up verification on 2e0cc2a04a581eafa2d10bb1dac32205eac92b59

- PASS — Safe `npm run verify` with Node 24.11.1, npm 11.6.2, DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL absent and NEXT_TELEMETRY_DISABLED=1. Local socket and Windows junction access were approved on retry. Harness, typecheck, 393/393 tests and production build exited 0.
- PASS — Hydrated synthetic browser at 127.0.0.1:4178. Empty required fields focused the linked summary and its nickname link focused the control. Simulated nickname duplication preserved both values and the original help id alongside the error id in aria-describedby. A simulated invalid-evidence response linked to the file control. File bytes were not selected or uploaded in this check.
- PASS — Synthetic moderation queue showed one of two loaded rows after filtering. Reset restored the previously typed reason for the hidden row. Detail and back links restored query 가람, status pending, and page 2. The browser confirmed separate recovery choices for forbidden and conflict outcomes. Actual authenticated operator data and mutations were not used.
- PASS — 320, 390, and 1280 viewport samples on the synthetic queue. Client and scroll widths matched at 305, 375, and 1265 CSS px excluding the scrollbar. This records layout samples and accessibility tree observations. Screen-reader speech and physical touch remain NOT_RUN.
- PASS — Remote branch and Draft PR #116 head matched 2e0cc2a. Earlier automatic review usage and sandbox issues were resolved for the final verification above. GitHub Harness quality was in progress at the time of observation.

## Existing-session baseline and PR status on 2026-11-08 KST

- PASS — Read-only browser observation on the production alias `aichive-eight.vercel.app`. The existing session displayed completed member verification and loaded the administrator menu, member review queue, notice source management, Q&A moderation, and member warning/restriction management. The member review queue displayed its no-pending-applications state.
- PASS — From the populated Q&A moderation list, a case opened and the dedicated return link restored the list. The public notice title search produced zero results for a synthetic query, and returning to the original URL restored the unfiltered list. The browser was left at the original notice URL.
- NOT_RUN — Authenticated acceptance of the PR changes. The production alias did not expose the loaded-list search or status filter on the populated moderation list, and its deployed SHA was not verified. Production observations do not count toward AC-7 through AC-10. No account, proof, moderation, restriction, or collection action was submitted.
- PASS — Draft PR #116 head 474e8f793cab6ce50196dfc3aafc25df7944b1d1 passed [GitHub Harness quality](https://github.com/lgm645/aichive/actions/runs/42424233609). Vercel reported a successful Preview build. A signed-in isolated Preview session was unavailable.

## Isolated hosted operator Preview on 2026-11-08 KST

- PASS — User approved the separate Preview, the Free organization, and two test-only accounts with existing operator capabilities. Supabase quoted USD 0 monthly for a separate Seoul project. Its fresh Auth and Storage schemas, zero initial app accounts, and distinct project reference were checked before applying the existing migrations. The remote ledger matched the first 51 canonical migration files through `20261104092335_qna_my_posts`.
- BLOCKED — Automatic approval rejected `20261104102958_activity` for adding a notification and push subsystem with device endpoints, push keys, and a worker secret. The activity schema remained absent and the later migration suffix was not applied. This Preview was scoped to authenticated operator reads.
- PASS — Vercel returned READY for `dpl_G5B7RSA7UdY4nkuPfYJu2dM7utEV`, with the Preview alias pointing to the exact commit `ab1b1a17c0172b9bdf8b27442b8d2f1858fc2202`. The six environment variables were assigned to Preview for `fix/115-uiux-journeys` only. The app used the separate project and collection was disabled.
- PASS — Two synthetic Auth users signed in through the Preview and saved test profiles. The existing administrator initialization procedure registered both in the isolated project. Read-back confirmed two active app accounts and eight grants covering four existing capabilities per account. The basic operator session opened all four operating lists and showed a search box, filter, and empty result count on each.
- The two synthetic accounts used the same generated temporary password in the test session.
- PASS — In Q&A moderation, a keyword and status were applied and cleared, including their URL parameters. A deliberately absent synthetic case showed recovery guidance, and the recovery link restored the list's keyword and status. The browser was left on the logged-in Preview moderation list.
- NOT_RUN — Filtering populated cases, preserving their unsent input, and cancelling a populated action's confirmation. The isolated queues were empty. Real moderation, proof, sanction, notification delivery, and collection operations were outside this observation.

## Populated authenticated moderation and mobile retest on 2026-11-08 KST

- PASS — The user authorized synthetic fixtures and browser checks. Preflight matched the branch-only Preview at `228444901743018588bc49c1b7c1e000528ba64c` and the separate test project, whose roster contained only its two synthetic accounts. Seeded three tagged questions and cases (pending, reviewing, and an action-taken case supporting one reviewing reconsideration) in that project.
- PASS — Authenticated Preview on `2284449`: pending filter changed the display from four entries to one, a nonmatching search displayed zero with recovery guidance, and reset restored all four. A hidden reconsideration card retained its unsent memo. Keyword, state, and page 1 survived a successful case-detail round trip. On empty required reason, the summary received focus, linked to the invalid field, and kept the internal memo. The final confirmation received focus. Cancel kept both entries and restored focus to its trigger.
- FAIL then PASS — On `2284449`, a wrapped inline validation-summary link at CSS 320 and 390 pixels missed its center click and left focus in the summary. The fix at `97bc5170334159804a9109f6c43f82da895e8ef9` changed it to a block link with a minimum click area. The exact READY Preview (`dpl_4truKRyqkH55eBzJSYagkdCbz6uK`) showed a 48px target at both widths. Center clicks hit the link, focused the visible textarea, and produced no horizontal overflow. Cancel and filtered list recovery also passed at both widths. An external `returnTo` on the fixed Preview fell back to the local moderation list.
- PASS — The before-and-after report and reconsideration fingerprints (statuses and versions) matched and both event counts remained zero. The three cases and one reconsideration remain available in the isolated Preview.
- PASS — Safe `npm run verify` on `97bc517` with Node 24.11.1, npm 11.6.2, and in-memory PGlite passed Harness, typecheck, all 393 tests, and production build. The Impeccable source scan of `globals.css` had zero primary findings and nine advisories on existing lines.
- PASS — Scoped author review covered list and action navigation, field feedback and confirmation, and the exact CSS diff. The PR changes no canonical migrations, database schema, feature-service code, or dependency manifest. The current change passes `git diff --check`. The cumulative PR diff has existing blank-line-at-EOF warnings.
- NOT_RUN — Independent review, physical-device interaction, a populated second-page traversal in the hosted Preview, and final state-changing operator submissions. The earlier isolated browser fixture supplied page-2 recovery evidence.

## Independent review corrections on 4b80c99

- FAIL — Independent review of `6a04893fbf7032f5dee52bc76981b63555acc163` returned changes requested in the review chat. It recorded six P2 and two P3 findings and observed file-control overflow in a 320px fixture.
- PASS — Local browser: the question editor stayed locked while an earlier draft was offered. Explicitly discarding it allowed the new title and body to survive a round trip. A native logout POST in a second tab invalidated restoration in the original tab. The server-route test checked that both native and enhanced successful logout rotate the browser marker and failure leaves it unchanged.
- PASS — Local browser: logging in from the nondefault semester presented that semester's guest draft on the default workspace. The member workspace initially contained zero imported courses. Choosing the offered semester and restore recovered the selected course and the intentionally blank name. Storage validation still bounds the editor value and saving still uses the original name validator.
- PASS — The controlled delayed-success test kept inputs and the submit button locked through navigation, rejected a second POST, and reset on cached-page restoration. The local browser reached the intentionally delayed destination with one POST. Browser access to the departing document during its pending navigation was unavailable, so the controlled test supplies the post-response lock observation.
- PASS — Simulated action and server-render probes confirmed report-receipt back navigation with search and page, deletion success on the original My Posts view and page, sanction retry with the action kind and detail page preserved, and filtered reviewer-list recovery from a missing application. The response regression rejects duplicate outer `returnTo` values.
- PASS — Local browser: a supported source decision without a source linked its error to the source select; rejection allowed the empty source and preserved the public reason on confirmation cancel. A CSS 320px fixture measured a 305px client and scroll width, with the file input inside its label.
- PASS — Safe `npm run verify` passed Harness, typecheck, 396/396 tests and production build with pinned Node and memory PGlite. The Impeccable scan of affected surfaces had zero primary findings and nine advisories. Scoped diff review found no provider authorization, feature service, schema, or dependency changes.
- NOT_RUN — Independent re-review of the corrected head, physical-device interaction, and live provider logout or withdrawal on the corrected code.

## Same-page success follow-up on 628b6d9

- PASS — The initial corrections and evidence head `7e9ae8b` passed [GitHub Harness quality](https://github.com/lgm645/aichive/actions/runs/42489267887) before this follow-up.
- PASS — The final code also handles a successful destination with the same path and query and a fragment. The controlled regression observed the correct answer fragment and a forced reload while the controls stayed locked. The 22 focused tests passed. [HTML navigation algorithm](https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate-to-a-fragment)
- PASS — Final safe `npm run verify` on `628b6d983df42948f5b68de8ccd9e1d276882071` passed Harness, typecheck, 397/397 tests and production build. Browser coverage for the preceding corrections is recorded above.

## Residual re-review corrections on 2026-11-09 KST

- FAIL — Independent re-review of `702b9da564c7702a867470f3d618ad1f047d1af8` resolved seven original items but reproduced a stale in-memory timetable write during delayed refresh. It also found conditional source errors persisting after rejection was selected and an invalid My Posts return view.
- PASS — The correction at `ae90a4037cfa7b338f37f02f731454c88b0b3c01` uses a latched editor session guard. Local browser tests deliberately held the refresh response. After session change detection, the old timetable fields and save button were replaced by a recovery notice. Before any detection event, clicking the still-enabled save button also showed that notice and produced zero timetable POSTs. An equivalent question submission produced zero question POSTs.
- PASS — The same local browser correction cleared the source summary link, inline error, and `aria-invalid` when the decision changed from supported to rejected. The source stopped being required, the public reason remained, and confirmation cancellation worked.
- PASS — A probe of the actual deletion route with simulated delete service tested both native 303 and enhanced JSON responses. An invalid `view=typo` fell back to `/qna` with `question_deleted`. Valid question and answer views retained their tab, page 2, and success code.
- PASS — The final guard at `7b1d3c3f75bc5f87f70d949f6cd263510c1e6847` also checks autosave before writing session drafts. Focused guard tests cover account and guest editors, invalidation events, and detection immediately before a write. Safe `npm run verify` passed Harness, typecheck, 399/399 tests, and production build with Node 24.11.1, npm 11.6.2 and explicit memory PGlite. The touched-surface Impeccable scan had zero primary findings and zero advisories.
- PASS — Author review and the scoped diff check found no changes to service authorization, providers, canonical SQL, data schemas, RLS, or dependencies. The isolated local fixture server was stopped after observations.
- NOT_RUN — Independent re-review of these corrections, a corrected-code hosted Auth-provider session cycle, and physical-device touch. The staged operator Preview still excludes the previously rejected activity and push migration.

## Answer-type error correction on 2026-11-09 KST

- FAIL — Independent review of `9e682beb905b8d1d0a91c95cd67db83e411053b3` reproduced two stale summary links after official-answer validation followed by an opinion selection. The fields no longer existed, native validity was true, and Enter left focus on the broken link. Experience-period errors also persisted. No data loss or duplicate POST was observed.
- PASS — On the scoped uncommitted correction over that HEAD, `node --import tsx --test tests/app/form-feedback.test.ts tests/app/resilient-form.test.ts tests/app/field-validation.test.ts` passed 11/11. Regressions retain body errors/help associations, recheck newly mounted required fields, and preserve server errors while mounted controls are disabled.
- FAIL then PASS — Initial typecheck found a missing return annotation in the new test fixture's validity getter. After the annotation, pinned npm ci installed 97 packages, the 11 focused tests passed again, and typecheck exited 0.
- PASS — Corrected actual AnswerForm in isolated Chrome 156 at 390/320 CSS px: official/experience to opinion removed all obsolete links and the empty validation banner; written body remained. A remaining empty-body error retained aria-invalid and a working keyboard focus link. Returning to official re-enforced both required fields. Two synchronous submits sent one local mock POST; server failure guidance and body survived the next type change. Document client/scroll widths matched at 375/375 and 305/305. No provider or DB used.
- PASS — Existing synthetic enhanced logout/withdraw success/failure draft behavior, injected persisted-pageshow recovery, and same-route answer-fragment reload passed. The touched-file Impeccable scan returned no findings. Scoped React review checked effect settling, retained mounted controls and error/help associations; git diff --check passed.
- NOT_RUN — Final full verify and final-head CI at this implementation checkpoint. No provider, database, schema, dependency or production changes are included. Physical-device touch and actual provider-session cycles remain unverified.
- PASS — Safe `npm run verify` on `8c822827bb0353195b7a605ac24ab4a9a06be6b9`, Windows, Node 24.11.1 / npm 11.6.2, DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL absent and telemetry disabled: Harness (52 dependency fixtures), typecheck, 402/402 tests and production build, exit 0. The new test file is discovered by the existing recursive runner. Scope review found no service/provider/schema/RLS/dependency changes. Both isolated fixture servers were stopped after observations.
- NOT_RUN — Independent re-review of the repaired code, physical-device touch and actual provider-session cycles. Final evidence-only HEAD CI is checked separately from the tested code SHA; no merge or manual deployment is authorized by this correction.

## Merge authorization on 2026-11-09 KST

- PASS — [Harness quality 42516402613](https://github.com/lgm645/aichive/actions/runs/42516402613) completed successfully on full HEAD `348874cf0ba1c6b8afe7be0ad163822eef4e79af`. Vercel deployment `dpl_6r9A4LnueABtAC3H4WCspTacMNCX` was READY on that exact SHA. The intervening diff from tested code `8c822827bb0353195b7a605ac24ab4a9a06be6b9` contained only task/evidence records.
- PASS — User explicitly requested merge after receiving corrected-code results and the remaining physical-device/provider verification limits. GitHub reported mergeable/CLEAN, all checks successful, and no submitted reviews or inline review threads. No new independent reviewer approval is inferred. The branch-protection API returned HTTP 403 with the private-repository plan limitation; no rule bypass or repository setting change was attempted.
- NOT_RUN — CI for the following merge-readiness documentation update and actual merge at this pre-merge checkpoint. The update adds the workflow-required main capability snapshot and records this authorization; runtime code, providers, SQL, schema, RLS and dependencies are unchanged. Manual deployment, production data operations, Issue closure and branch deletion are outside this merge request.
