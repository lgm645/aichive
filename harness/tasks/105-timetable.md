# Task #105 — Semester courses and private timetable

## Contract

- Issue: https://github.com/lgm645/aichive/issues/105
- Product requirement/decision: User approved on 2026-11-05 the 2026 second-semester course catalog, a 시간표 primary tab, and private course selection/weekly timetable/save/reopen. Future regular and seasonal semesters use separate year/term keys. D-14/D-15 are opened only for this private slice. D-16 remains deferred.
- Outcome: Search stored school course sections, add/remove sections, view all meeting blocks, and save/reopen an account-owned timetable.
- Base commit: ca0360f4dffbc04c8843b0e382da0b47f2ab6610
- Dependencies: Existing account public contracts and Supabase RPC. The user explicitly confirmed school permission for hackathon collection after the robots preflight. A single unfiltered 2026 second-semester query returned 5,588 sections, now stored in the catalog.
- Allowed modification areas: src/timetable/**, src/app/timetable/**, src/app/auth/entry.tsx, src/auth/validation.ts exact /timetable return path, src/proxy.ts scoped timetable matcher, scripts/import-knu-courses.ts and scripts/collect-knu-course-filters.ts, tests/timetable/**, tests/app/entry-flow.test.ts navigation expectation, tests/auth/migration-hashes.json, one additive supabase/migrations/*_timetable.sql, task/evidence/plan, scoped product decision update.
- Forbidden modification areas: Existing migration files/hashes, notice collection/feed, Q&A archive/attachments, auth policy changes, unrelated user edits, production DB/Storage/credentials and deployment.
- Non-goals: Public timetable sharing, Q&A attachments, automatic scheduling, school login/session collection, automatic background collection.
- Acceptance criteria:
  - AC-1: Shared navigation shows 공지, Q&A, 시간표 and the active route is exposed accessibly.
  - AC-2: The authorized 2026 second-semester query imports 5,588 canonical course sections including actual times and provenance. Coverage distinguishes a complete query snapshot from supplied partial HTML. Importing more rows merges by year/term/section without deleting existing rows or other semesters. Malformed input fails before replacing the catalog.
  - AC-3: Search by course name, code or instructor and choose a section. All its meetings appear, duplicates are disabled, overlaps are visible and removing the section removes all its meetings.
  - AC-4: An active signed-in account can save/reopen its timetable per semester. Anonymous/other-account/withdrawn access is denied. Private reads and writes use no-store and same-origin checks. No browser credentials or privileged provider key are used.
  - AC-5: Conflicting saves are detected, retry of an already-applied save is safe, and failed saves keep local editing state. Unknown saved catalog keys are preserved and identified.
  - AC-6: Future regular/seasonal terms can be imported independently. Keyboard operation, mobile layout and empty/error states work.
  - AC-7: Subsequent user approval on 2026-11-05 expands search to school classification and Everytime-style filters. Provide the complete official department/area hierarchy, keyword modes (name/instructor/code/place), sort menu, selectable weekday/hour windows, multiple grades/categories/credits, per-filter reset and clear-all. Conditions combine with AND, values within each multi-select with OR. Use fixed semester snapshots and label competition as school enrollment/capacity. Initially unavailable rating/saved-count sorts were disabled; AC-8 supersedes that presentation. Validate every finite option, tree branch, reset/page transition, unknown time and stable sorting with deterministic fixtures and representative actual browser checks.
  - AC-8: User-approved presentation refinement: combine adjacent/overlapping meetings of the same full section on the same day into one block, without combining different sections or gaps. Let users choose block fields and font size, remember appearance in this browser, and assign distinct readable randomized course colors consistently across a course's blocks. Offer color reshuffling. Remove rating/saved-count sorts and their explanatory text entirely. Keep private timetable persistence and source data unchanged.
- Required verification: pinned Node, npm ci, safe-memory npm run verify, focused importer/time/conflict and synthetic database authorization/concurrency tests, actual local Next browser checks. Real hosted-provider behavior remains a release check.
- AC-8 verification exception: The user explicitly requested minimal verification for this presentation-only update. Use focused merge/preferences/color-contrast checks, typecheck, and one isolated development-server browser smoke; do not rerun the full local suite/build. Keep the existing preview's memory database intact. Automatic existing CI may run on push.
- Approval boundaries: School permission is confirmed for hackathon collection. Production provisioning, public sharing, Q&A attachment, merge and release need their own authorization.
- ExecPlan: ../../docs/exec-plans/105-timetable.md
- Evidence: ../evidence/105-timetable.md

## Checkpoint

- State: ready-for-review
- Branch: feat/105-timetable
- Last remote checkpoint SHA: b2c5fc0ddf7406d4d41699adfed780c0a9875a79
- Last verified commit SHA: b2c5fc0ddf7406d4d41699adfed780c0a9875a79 passed prior full CI; the scoped AC-8 working diff has three focused tests, typecheck and actual isolated-development UI PASS as recorded in evidence.
- Last completed milestone: Continuous section blocks, six display-field choices, 10–20px text, browser-local appearance and 48 readable shuffled course colors are implemented. Rating/saved-count UI is removed. The actual CROS0222-001 four-hour example renders one 13:00–17:00 block; settings/colors survive reload. Source-only independent review is ship; documenter preserves incumbent design files.
- Next exact action: Human review of updated PR #106 and its automatic CI. No further local full-suite run is requested for this display-only slice. Merge and release require separate approval.
- Blockers: none
- Checks still required: Automatic PR-head CI after the next checkpoint. Per the explicit AC-8 minimal-verification exception, local full suite/build is NOT_RUN for this refinement. Prior hosted-provider, production migration/deployment, physical-touch and independent screenshot-file limitations remain unchanged.

## Implementation discoveries

- 2026-11-05 The user-supplied rendered school HTML has 19 complete grid rows for 2026 second semester, beginning with CLTR0090-001. No raw HTML/session metadata is committed.
- 2026-11-05 Initial preflight: GET https://knuin.knu.ac.kr/robots.txt returns User-agent * / Disallow /. No upstream batch had run at this point; the subsequent school permission and authorized collection are recorded below.
- 2026-11-05 The user subsequently confirmed permission from the school. One fixed-host public POST returned success=true with 5,588 unique section codes for 2026/CMBS001400002, paging=false. Per-row success=false is a default DTO field, distinct from the top-level success=true. The raw 6.5 MB response is temporary and excluded from Git. 5,453 sections have parseable actual meeting times.
- 2026-11-05 Everytime UI research opened all 45 remaining expandable branches, leaving zero folded branches and 532 visible nodes. Verified 4 keyword modes, 9 sort choices, 1–4/other grade choices, 14 categories, 0–3.5/4+ credit choices and a 7-day by 08–23 hourly time grid. KNU has 20 root categories and six detailed search modes. No Everytime account timetable content is imported.
- 2026-11-05 Representative KNU department query 1O02 returns 39 sections while the unfiltered snapshot has only 28 rows directly labeled 1O02. Department membership therefore needs source-query membership, rather than inferring it from a single canonical department or code prefix.
- 2026-11-05 Completed the bounded classification job. The snapshot remains 5,588 unique full section codes, every section has scope membership, and the official tree has 552 nodes. Public grade, university, lecture/practice hours, capacity/enrollment, notes and school order are retained for the expanded table/filter semantics. User confirmed that the suffix after '-' identifies the section; persistence continues using the entire code.

See [workflow](../../docs/development/WORKFLOW.md).
