# Task #117 synthetic screen observations

[Contract](../../../harness/tasks/117-uiux-promax.md) · [Evidence](../../../harness/evidence/117-uiux-promax.md)

All images below contain local synthetic data only. They render the current source through the isolated preview servers; they do not establish hosted auth, email delivery, actual moderation or physical-device behavior. The final code basis is commit 134d00fe70754153c0f69bd6b846005446600034 plus the scoped follow-up changes recorded in the evidence and next checkpoint.

| Capture | Observed scope |
|---|---|
| [Login 390](aichive-login-390.png) | Clear fields, contextual password recovery, concise alternative navigation; 16px root and no document overflow |
| [Signup 390](aichive-signup-390.png) | General-email signup, persistent fields, collapsed additional guidance |
| [Signup 320](aichive-signup-320.png) | Five primary destinations stay in one row; email/password controls remain readable |
| [Dark login error 390](aichive-login-dark-390.png) | Existing ink/white/action-red roles, readable error and recovery |
| [Signup mail waiting 390](aichive-signup-mail-390.png) | Conditional safe status, three real next steps, alternative form behind disclosure |
| [Notices 1280](aichive-notices-1280.png) | Bounded feed, complete Korean titles, publication versus first-seen date distinction |
| [Notices 320 keyboard focus](aichive-notices-320-focus.png) | Visible search-button outline and safe narrow layout |
| [Q&A 390](aichive-qna-390.png) | Long titles and descriptions wrap; question action is inline rather than covering content |
| [Timetable 390](aichive-timetable-390.png) | Mobile course comparison, distinct full section codes and add feedback |
| [404 320, 200% text](aichive-not-found-320-text200.png) | 32px root text, readable menu words across rows and recovery links; no document horizontal overflow |

The 200% capture uses the preview's explicit text-size setting, not a claim of physical browser-zoom or device testing. Viewport dimensions include the browser's scrollbar; client widths of 305/375px at 320/390px were observed without horizontal overflow. The static renderer inspects native/server markup; password-toggle, filter focus, input preservation and unsaved navigation were separately exercised in the interactive synthetic fixture.

Whale's existing administrator session was inspected read-only. Its screenshots/content are not included here. Both browser viewport overrides were reset and the user tab returned to its original public notices URL after inspection.
