# Task #105 — Semester courses and private timetable

## Contract

- Issue: https://github.com/lgm645/aichive/issues/105
- Product requirement/decision: User approved on 2026-11-05 the 2026 second-semester course catalog, a 시간표 primary tab, and private course selection/weekly timetable/save/reopen. Future regular and seasonal semesters use separate year/term keys. D-14/D-15 are opened only for this private slice. D-16 remains deferred.
- Outcome: Search stored school course sections, add/remove sections, view all meeting blocks, and save/reopen an account-owned timetable.
- Base commit: ca0360f4dffbc04c8843b0e382da0b47f2ab6610
- Dependencies: Existing account public contracts and Supabase RPC. The user explicitly confirmed school permission for hackathon collection after the robots preflight. A single unfiltered 2026 second-semester query returned 5,588 sections, now stored in the catalog.
- Allowed modification areas: src/timetable/**, src/app/timetable/**, src/app/auth/entry.tsx, src/auth/validation.ts exact /timetable return path, src/proxy.ts scoped timetable matcher, scripts/import-knu-courses.ts, tests/timetable/**, tests/app/entry-flow.test.ts navigation expectation, tests/auth/migration-hashes.json, one additive supabase/migrations/*_timetable.sql, task/evidence/plan, scoped product decision update.
- Forbidden modification areas: Existing migration files/hashes, notice collection/feed, Q&A archive/attachments, auth policy changes, unrelated user edits, production DB/Storage/credentials and deployment.
- Non-goals: Public timetable sharing, Q&A attachments, automatic scheduling, school login/session collection, automatic background collection.
- Acceptance criteria:
  - AC-1: Shared navigation shows 공지, Q&A, 시간표 and the active route is exposed accessibly.
  - AC-2: The authorized 2026 second-semester query imports 5,588 canonical course sections including actual times and provenance. Coverage distinguishes a complete query snapshot from supplied partial HTML. Importing more rows merges by year/term/section without deleting existing rows or other semesters. Malformed input fails before replacing the catalog.
  - AC-3: Search by course name, code or instructor and choose a section. All its meetings appear, duplicates are disabled, overlaps are visible and removing the section removes all its meetings.
  - AC-4: An active signed-in account can save/reopen its timetable per semester. Anonymous/other-account/withdrawn access is denied. Private reads and writes use no-store and same-origin checks. No browser credentials or privileged provider key are used.
  - AC-5: Conflicting saves are detected, retry of an already-applied save is safe, and failed saves keep local editing state. Unknown saved catalog keys are preserved and identified.
  - AC-6: Future regular/seasonal terms can be imported independently. Keyboard operation, mobile layout and empty/error states work.
- Required verification: pinned Node, npm ci, safe-memory npm run verify, focused importer/time/conflict and synthetic database authorization/concurrency tests, actual local Next browser checks. Real hosted-provider behavior remains a release check.
- Approval boundaries: School permission is confirmed for hackathon collection. Production provisioning, public sharing, Q&A attachment, merge and release need their own authorization.
- ExecPlan: ../../docs/exec-plans/105-timetable.md
- Evidence: ../evidence/105-timetable.md

## Checkpoint

- State: implementing
- Branch: feat/105-timetable
- Last remote checkpoint SHA: none
- Last verified commit SHA: none
- Last completed milestone: Stored 5,588 authorized sections and implemented first navigation, timetable editor, private save API and additive migration.
- Next exact action: Verify importer, database denial/version behavior and responsive browser interactions, then resolve review findings.
- Blockers: none
- Checks still required: Import, isolated DB authorization/save behavior, full verification, browser review, remote checkpoint.

## Implementation discoveries

- 2026-11-05 The user-supplied rendered school HTML has 19 complete grid rows for 2026 second semester, beginning with CLTR0090-001. No raw HTML/session metadata is committed.
- 2026-11-05 GET https://knuin.knu.ac.kr/robots.txt returns User-agent * / Disallow /. No upstream course batch is executed.
- 2026-11-05 The user subsequently confirmed permission from the school. One fixed-host public POST returned success=true with 5,588 unique section codes for 2026/CMBS001400002, paging=false. Per-row success=false is a default DTO field, distinct from the top-level success=true. The raw 6.5 MB response is temporary and excluded from Git. 5,453 sections have parseable actual meeting times.

See [workflow](../../docs/development/WORKFLOW.md).
