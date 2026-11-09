# Evidence: Task #119

Base: f0a7c171f72da1201be63847d3adf219c27b3591. The initial safe local verify covered application checkpoint 7b0b173b5cb50d8ba79bb4c69b145bc73494423d. Linux CI and the independent review cover final application checkpoint d19437a6ac871936da10bd521dd8b2ca331e0109. The subsequent checkpoint changes documentation only. Hosted login, mail delivery and operator actions remain outside the synthetic evidence.

## Safe local verification

- recorded_at: 2026-11-09T06:13:58+09:00
- subject_commit: 7b0b173b5cb50d8ba79bb4c69b145bc73494423d (application diff under test; preview metadata later extended)
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL removed; NEXT_TELEMETRY_DISABLED=1
- check: install and V0-V2
- command: npm ci; npm run verify
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-5]
- observed: npm ci installed 97 packages; harness passed with 54 task contracts/52 dependency fixtures; typecheck passed; 98 files/407 tests passed with 0 failures/skips; Next production build completed. No real scraping or hosted provider calls ran.
- limitations: Local result is separate from Linux CI. Later CSS-only specificity/password-wrap refinement is checked by a new build and rendered observations; final-head CI remains required.

## Focused regression and source inventory

- recorded_at: 2026-11-09T06:13:58+09:00
- subject_commit: 7b0b173b5cb50d8ba79bb4c69b145bc73494423d plus preview/design documentation diff
- environment: same safe local environment
- check: account entry, feedback, complete page inventory
- command: npm run check:harness; node --import tsx --test tests/app/auth-entry-ui.test.ts tests/app/entry-flow.test.ts tests/app/resilient-form.test.ts; rg --files src/app
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3]
- observed: 17 focused tests passed; safe same-destination login/signup, denied external/protocol-relative next, distinct pending/error props, duplicate-submit lock, input retention and BFCache recovery covered. Exactly 41 page.tsx routes were matched to the disposition table.
- limitations: Native/server markup fixtures do not establish hydration or mail delivery. The initial focused run caught an obsolete exact /signup assertion after adding next; it was updated to assert the preserved valid source destination and explicit denied destinations. Its fixture prop warnings were removed by consuming presentation-only props in the stub.

## Mechanical source detector

- recorded_at: 2026-11-09T06:13:58+09:00
- subject_commit: 7b0b173b5cb50d8ba79bb4c69b145bc73494423d
- environment: installed Impeccable skill 4.8.0; no design hook
- check: changed TSX anti-pattern scan, once in this session
- command: impeccable.cmd detect --json src/ui/resilient-form.tsx src/ui/password-field.tsx src/app/(auth)/login/page.tsx src/app/(auth)/email-request-form.tsx src/app/notices/shared.tsx src/app/notices/sources/[id]/page.tsx
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-5]
- observed: JSON []; zero source findings. Result saved in .impeccable/review/119/detector.json.
- limitations: Source scan does not establish computed contrast, physical touch, full screen-reader conformance, or quality of every unchanged file. No live script injection or second scan ran. Subsequent CSS-only corrections do not change the scanned TSX.

## Synthetic browser observations

- recorded_at: 2026-11-09T06:13:58+09:00
- subject_commit: 7b0b173b5cb50d8ba79bb4c69b145bc73494423d plus preview/CSS follow-up
- environment: connected Whale Chromium; loopback static source preview 4177 and interactive synthetic fixture 4178; no copied account/session credentials
- check: responsive reading and changed interactions
- command: documented browser controls against synthetic pages; native form submit to /fixture/action only
- result: PASS
- exit_code: null
- acceptance_criteria: [AC-3, AC-4]
- observed: 390px signup and 320px dark login read without horizontal overflow; native inputs use 16px. At 320px/200% the actual root font was corrected from the fixture's browser-default-dependent 24px to 32px; navigation wraps and password controls reflow. Content widths are 371/301/1261px in 390/320/1280px frames after the native scrollbar, with scrollWidth equal to clientWidth where measured. Escape removes confirmation and returns focus to the original action without losing body text; confirmation repeats the action name. One synthetic failure returns focus to the visible alert, retains body/password and unlocks controls. Source reset was observed at the same source with empty q, four items and page size 30 retained.
- limitations: Browser viewport overrides/full-page/clip screenshots repeatedly timed out or retained stale dimensions. Exact-width same-origin iframe fixtures and settled normal screenshots were used instead; initial blank captures were replaced before review. This is CSS viewport/keyboard evidence, not physical-device/touch evidence. Static preview forms are not hydrated; interactive confirmation uses the actual shared client component. Real login/signup/email/proof/operator writes and full screen-reader checks remain NOT_RUN.

## Review and remote status

- CSS/preview follow-up: production build PASS, exit 0. Browser root at 200% is 32px; final focused password input is about 237px wide at 320px, with the display control on the next row. Source preview syntax and harness PASS after documentation/capture additions.

- First checkpoint 7b0b173b5cb50d8ba79bb4c69b145bc73494423d was pushed and matched git ls-remote.
- Draft PR #120 targets dependency branch fix/117-uiux-promax at f0a7c171f72da1201be63847d3adf219c27b3591. The repository CI triggers PRs targeting main. [Linux Harness quality workflow_dispatch](https://github.com/lgm645/aichive/actions/runs/42524552387) on d19437a6ac871936da10bd521dd8b2ca331e0109 completed with npm ci, harness, typecheck, tests and build all PASS. The same SHA was confirmed on origin and received a successful Vercel Preview status. Retargeted main PR checks remain a merge gate.
- Independent fresh-context source/capture review: `ship` for this refinement. The reviewer opened all eight captures, inspected f0a7c17..d19437a, verified scope and preserved native POST, duplicate-submit locking, validated return paths, input retention, permissions and notice data contracts. No material fixes. React review checked presentation props, hook order, abort/cleanup, semantic labels and boundaries.
- Merge and release are separate approvals. Original dirty collector checkout remains outside the change.

## Combined review against main

- recorded_at: 2026-11-09T09:25:15+09:00
- subject_commit: ea1a22a9359862c0ec41b11f785deea96387db6f
- environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL absent; NEXT_TELEMETRY_DISABLED=1
- check: pinned install, focused regression, detector and independent review
- command: `npm ci --no-audit --no-fund`; `node --import tsx --test tests/app/auth-entry-ui.test.ts tests/app/resilient-form.test.ts tests/auth/signup.test.ts tests/auth/recovery-form.test.ts`; `impeccable.cmd detect --json` on the five changed TSX files; `git diff --check`
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-3, AC-5, AC-6]
- observed: Locked install completed after allowing registry access. All 22 focused tests passed, covering safe next, native resend retry, three operation labels, actionable delivery errors and password button semantics. Detector returned `[]`. Independent review reproduced 28 focused checks, matched all 41 route dispositions, confirmed the #118 tip is in the combined history and gave `ship` on `71594c9…ea1a22a`. Its documentation correction is in this evidence-only follow-up.

- recorded_at: 2026-11-09T09:25:15+09:00
- subject_commit: ea1a22a9359862c0ec41b11f785deea96387db6f
- environment: Windows Chromium; local synthetic previews on 127.0.0.1:4177 and 4178
- check: resend navigation, password control and shared status feedback
- command: Use keyboard on `/login?next=%2Fqna%2Fnew`, check the 320px resend frame, and operate the password and synthetic POST controls on `/form`.
- result: PASS
- exit_code: null
- acceptance_criteria: [AC-4, AC-6]
- observed: Enter opened the resend form, preserved `/qna/new` and focused its summary. At 320px, visible width and scroll width were both 305px. Space and Enter switched input type and next-action name. The idle status was exposed with `role=status`, visually clipped and `display:block`. The same region displayed progress during synthetic POST. Failure focused the alert, preserved the description and enabled resubmission.
- limitations: Browser value masking prevented direct comparison of the password string. Automated form tests cover retained values. These checks do not establish spoken screen-reader output or live provider behavior.

- recorded_at: 2026-11-09T09:25:15+09:00
- subject_commit: ea1a22a9359862c0ec41b11f785deea96387db6f
- environment: Windows restricted network sandbox; same safe environment settings above
- check: first combined full verify
- command: `npm run verify`
- result: FAIL
- exit_code: 1
- acceptance_criteria: [AC-5, AC-6]
- observed: Harness and types passed, then 410/411 tests passed. The existing synthetic collector timeout test received `EACCES` from the sandbox when connecting to 127.0.0.1:8616. This attempt stopped before build.
- follow-up: `node --import tsx --test --test-name-pattern 'collector connection can outlive' tests/scraper/collector-recovery.test.ts` passed 1/1, exit 0, with local loopback access. Full quality checks run on the combined PR head.
- evidence: [The combined PR targets main](https://github.com/lgm645/aichive/pull/120). The application checkpoint was confirmed by `git ls-remote`. Final head status and the complete quality workflow are tracked in [PR checks](https://github.com/lgm645/aichive/pull/120/checks).
