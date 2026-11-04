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
