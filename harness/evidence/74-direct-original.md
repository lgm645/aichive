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

## Exact-head CI and service release

- recorded_at: 2026-10-29T11:12:00+09:00 (release observation window)
- subject_commit: PR head05d96bd2b7eb17afcbf0e2a08d0d3c4b4df53e49; released main9e4d3dba8549e2d75350ee0b11be3f788a42526e
- environment: GitHub Linux CI using pinned Node and memory DB; Vercel existing Production alias; public anonymous HTTP GET only
- check: Required CI, reviewed squash merge, deployment and minimal public rendered-link smoke
- command: gh run watch 40804044444 --exit-status; gh pr merge 75 --squash --match-head-commit 05d96bd2b7eb17afcbf0e2a08d0d3c4b4df53e49; git fetch origin; git diff --exit-code 05d96bd2b7eb17afcbf0e2a08d0d3c4b4df53e49 origin/main; GitHub commit status; one native fetch plus Cheerio inspection of /notices/all?page=1
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1, AC-2, AC-3, AC-4]
- observed: Exact-head CI clean install/harness/types/full tests/build all passed. PR75 merged at2026-10-29T02:10:18Z; released main file tree equals the tested head. Vercel reportedSUCCESS for9e4d3db. Public alias returnedHTTP200 and50 notices; all50 title href values matched their original actions, all had target=_blank and rel=noopener noreferrer and an accessible new-tab label; internal detail-title link count0. No upstream requests or private-account operations were made.
- evidence: [PR75](https://github.com/lgm645/aichive/pull/75); [exact-head CI](https://github.com/lgm645/aichive/actions/runs/40804044444/job/123218611397); [production deployment](https://vercel.com/aaa124/aichive/5pXEsCXddqLiXPodCCnjXBuEJACH); [public alias](https://aichive-eight.vercel.app/notices/all)
- limitations: The public sample contained no null URL; that fallback is covered by the focused regression. Native anchor output was checked without a browser click or upstream content/availability inspection. Shared component coverage establishes personal/source list rendering, not a new authenticated journey. Automatic main CI40804765520 was still in progress when release evidence was recorded; its result is not inferred from PR CI. Subsequent task/evidence-only checkpoint is not application code or an additional release.
