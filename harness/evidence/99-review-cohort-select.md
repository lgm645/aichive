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

## Approved screen updates

- subject_commit: 6b17def6aac1307c0d7994c4a737182ebbe62856 plus the approved screen changes
- environment: Windows, Node 24.11.1, Chromium synthetic preview and loopback React fixtures
- check: Header copy, responsive theme and review states, and push and confirmation interactions
- command: `npm run check:harness`, `npm run typecheck`, 34 existing focused UI tests, synthetic browser and Impeccable detector
- result: PASS
- exit_code: 0 for the harness, type check and focused test commands
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
- observed: The 320px notice, question, profile and review pages had no horizontal overflow. The 1280px view showed the red answer action and opened its form. Applied notice filters were readable with the panel closed. Dark selection used white with an underline. The profile verification button was red. The approval select kept 80 choices with an empty initial value. Push on/off and independent comment settings worked in a stubbed provider, and a failed save preserved the previous switch state. Revocation focused the return action, closed without submission on cancel, and submitted only on explicit confirmation. The inline confirmation also rendered.
- limitations: Actual accounts and push providers were not used. The detector noted five existing responsive font size advisories.
