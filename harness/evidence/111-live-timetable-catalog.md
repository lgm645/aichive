# Live timetable catalog evidence

- subject_commit: 490b9b335860ecc141413a66c3cf24ba29b73787
- check: Clean branch/remote and feature boundary preflight
- result: PASS
- observed: Local worktree was clean and remote main matched the released documentation head. Runtime catalog imports committed JSON; search has no upstream refresh. WeeklyGrid chooses all seven days for any weekend meeting. Existing importer, exact classification collector, owner persistence and snapshot fingerprint boundaries were inspected.
- limitations: New implementation and refresh behavior are NOT_RUN.

## Source contract and day/query milestone

- subject_commit: 490b9b335860ecc141413a66c3cf24ba29b73787 plus visible-days/school-query working diff
- result: PASS
- observed: The official linked bootloader → runtime → config → global i18n function led to the public screen XML. Its searchParamInput confirms college/department and area/special parameters. One correctly coded global query returned5,588 rows. Earlier direct XML path returned404; an exploratory query used an incorrect semester code and returned empty, then the verified importer code produced the valid result. No empty/failed exploration was published.
- command: node --import tsx --test tests/timetable/visible-days.test.ts
- observed_tests: 2/2 pass: default/Sunday-only/Saturday day columns with unchanged source meetings, and bounded valid school recipes across every configured classification node.
- limitations: Shared storage, publisher authorization, freshness/failure concurrency and browser integration remain NOT_RUN. No production changes occurred.
