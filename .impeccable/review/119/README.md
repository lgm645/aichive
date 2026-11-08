# Task #119 synthetic captures

These are settled normal screenshots from the connected Whale Chromium browser, recorded on 2026-11-09 KST. All content/accounts are synthetic; the real administrator session was inspected without saving private captures or copying its credentials.

The 4177 server renders the current source through existing read-only stubs. It has no provider/DB access or successful POST path. A same-origin iframe uses exact CSS viewport widths 320, 390 and 1280; ordinary native scrollbars leave content widths 301, 371 and 1261. The surrounding white space, iframe border, QA label and toolbar belong to the fixture. A viewport capture shows the current visible portion; enlarged controls and lower content are inspected by scrolling/focus rather than pretending the whole page fits in one viewport.

- `login-1280.jpg`: desktop login with native labels, one primary action, contextual recovery and signup/public-reading navigation.
- `signup-390.jpg`: mobile signup, same-browser email guidance, 16px inputs and existing disclosure help.
- `login-dark-320.jpg`: narrow dark login with safe failure feedback.
- `signup-200-320.jpg`: 32px root (twice the app's 16px minimum) at 320px; primary navigation wraps.
- `signup-200-keyboard-320.jpg`: final password reflow and visible keyboard focus. Input widened from about 100px to 237px by moving the display control to the next row.
- `notices-1280.jpg`: existing notice hierarchy/current navigation and readable original-linked titles preserved.
- `source-reset-390.jpg`: same source after clearing q, 30-item page size retained, notices restored. Browser DOM observation counted four synthetic entries.
- `confirmation-error.jpg`: actual shared client component in isolated 4178 fixture after one failed submit; visible alert focus and retained input.
- `detector.json`: the single changed-TSX source scan, exit 0, empty findings.

Source/application checkpoint: 7b0b173b5cb50d8ba79bb4c69b145bc73494423d plus Task #119 CSS/preview follow-up. No app TSX changed after the detector. The follow-up has a successful new production build and current synthetic captures; final-head CI is recorded in task evidence.

Browser viewport overrides, full-page and clipping screenshots failed or reported stale dimensions in this session. Initial blank captures were replaced using settled normal screenshots. These files establish the stated visual samples, not physical touch, complete screen-reader conformance, live authentication/email delivery or real operator mutations.
