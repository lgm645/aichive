# Evidence #74: Direct notice-title navigation

## Preflight

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: b925578656d8de0590399c766e0ea0f636074394
- environment: Windows; Node24.11.1; npm11.6.2; read-only repository inspection
- check: Base and shared link contract
- command: git status --short; git fetch origin; git ls-remote origin refs/heads/main; inspect ReadableNoticeList, FeedView, NoticeList, source detail, noticeDTO and safeNoticeUrl
- result: PASS
- exit_code: 0 (remote check after sandbox network restriction retry)
- acceptance_criteria: [AC-1, AC-2, AC-4]
- observed: Clean tree; main=b925578656d8de0590399c766e0ea0f636074394; three current list surfaces share ReadableNoticeList. Title points at internal detail, separate original action already has a validated direct URL and new-tab protections.
- limitations: Pre-change observation, not evidence of corrected behavior; no private data or upstream request used.

## Minimal implementation verification

- recorded_at: 2026-10-29 (Asia/Seoul)
- subject_commit: b925578656d8de0590399c766e0ea0f636074394 plus the scoped #74 diff in notice-feed.tsx, readable-ui.test.ts, PROJECT_STATE, Task/Evidence
- environment: Windows; Node24.11.1; npm11.6.2; DB_DRIVER=pglite; PGLITE_DATA=memory://; DATABASE_URL unset; NEXT_TELEMETRY_DISABLED=1
- check: Focused rendering/URL regression, types, harness and scoped review
- command: node --import tsx --test tests/app/readable-ui.test.ts tests/notices/read.test.ts; npm run typecheck; npm run check:harness; git diff --check; scoped diff/call-site review
- result: PASS
- exit_code: 0 for each final command
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
- observed: 11 tests passed, 0 failures/skips. Direct title href, protected new tab and accessible action matched; the canonical session path was byte-identical; null URL produced no title/original/detail link and showed unavailable status while source link remained. Existing date, GET search, pagination and URL guards passed. Typecheck exited0; harness passed34 contracts/52 fixtures. Diff is limited to the five allowed files; public/personal/source lists share this render path, and detail/go routes, styles, identifiers, dependencies and authorization were untouched.
- evidence: Focused command output and review of the complete base-to-working-tree diff; no independent reviewer claim.
- limitations: Initial harness attempts failed on the new Task's Evidence field syntax/path; corrected to ../evidence/74-direct-original.md and final harness passed. Full local suite/build was NOT_RUN to avoid duplicating required CI. This does not establish availability or content of external university sites or a live authenticated personal-feed journey.
