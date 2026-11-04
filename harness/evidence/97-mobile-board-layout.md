# Evidence for task #97

- subject_commit: 1d2a3519268a652e3bed5f76ede4d4fa6e650d37 plus the scoped Task #97 diff
- environment: Windows, Node 24.11.1, Chrome-backed browser, synthetic UI preview and memory PGlite for unit checks
- check: Mobile rendering and navigation, existing profile/authorization tests, Impeccable detector
- command: `node scripts/ui-preview.cjs`, browser viewport and disclosure checks, `node --import tsx --test tests/app/profile-guide.test.ts tests/app/navigation-visibility.test.ts`, Impeccable `detect --json` for changed UI
- result: PASS
- exit_code: 0 for test runner and detector
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
- observed: Notice and question lists, long Q&A detail, and dark my page rendered without horizontal overflow at 320px, 390px and 1280px. At 390px, first notice moved from 669px to 428px and first question moved from 574px to 431px. Filter and answer disclosures opened, native answer sort submitted `sort=helpful`, and the answer count and sort appeared on one row at 390px. All 16 focused tests passed. The final detector reported zero findings.
- evidence: Browser measurements, rendered previews and focused test summary
- limitations: The static preview renders the existing React components against synthetic data. It covers native form navigation and disclosures. It does not exercise hydrated floating-button activation or real authenticated writes.

## Interactive answer shortcut

- recorded_at: 2026-11-04T22:24:32+09:00
- subject_commit: bc5ffa46d39faea56ee360ee886233e87f4beb64
- environment: Chrome-backed browser at 390px, loopback synthetic React render
- check: Activate the floating answer link with the actual AnswerComposer component mounted
- command: Local esbuild React harness and browser click
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-2]
- observed: One click opened the answer disclosure, made the textarea visible, moved focus to the summary, and navigated to the answer anchor.
- evidence: Observed open, visible textarea, and focused write-answer in browser DOM
- limitations: Uses a synthetic form and does not send an answer.

## Readable UI fixtures

- subject_commit: 680c78fabec43b179242cd2689f6a6bd6a23e9c4
- environment: Ubuntu, Node from `.node-version`, memory PGlite
- check: Required PR CI
- result: FAIL
- observed: Harness and types passed. The readable UI test loader rejected the added `../icons` import, and the build was skipped.
- evidence: https://github.com/lgm645/aichive/actions/runs/41837845883

- subject_commit: 680c78fabec43b179242cd2689f6a6bd6a23e9c4 plus the readable UI test correction
- environment: Windows, Node 24.11.1, memory PGlite
- check: Existing notice, Q&A and profile presentation and authorization tests
- command: `node --import tsx --test tests/app/readable-ui.test.ts tests/app/profile-guide.test.ts tests/app/navigation-visibility.test.ts`
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3]
- observed: All 28 tests passed after wiring the real icon exports into the fixture and checking the visible waiting text and answers anchor.
