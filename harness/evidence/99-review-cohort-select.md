# Evidence for task #99

- subject_commit: 47125a1a32169d247405f13866cad89888377f26 plus the scoped #99 form change
- environment: Windows, Node 24.11.1, synthetic read-only preview in a Chromium browser
- check: Verify the existing approval form with a required cohort selection at mobile and desktop widths
- command: `npm run typecheck`, synthetic reviewer render, browser selection and fixture form serialization
- result: PASS
- exit_code: 0 for type check and fixture serialization
- acceptance_criteria: [AC-1, AC-2]
- observed: The dropdown had 80 labeled options in sequence. Submitting with the empty option focused the required field. The 390px view selected `20` and the 1280px view selected `99` without horizontal overflow. Form serialization included the selected cohort, approval operation, application ID, and all existing review version fields.
- limitations: Uses a synthetic application and form. No approval was sent to an actual provider.
