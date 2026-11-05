# Timetable evidence

- recorded_at: 2026-11-05T15:15:00+09:00
- subject_commit: ca0360f4dffbc04c8843b0e382da0b47f2ab6610 plus the scoped uncommitted Issue 105 changes
- environment: Windows, Node 24.11.1, npm 11.6.2, no production database
- check: Source and supplied-input preflight
- result: PASS
- observed: Source robots disallows automated fetching. The user-supplied HTML contains 19 course rows for 2026 second semester. No real course batch was run.
- limitations: Coverage is partial. Runtime, persistence and UI checks are NOT_RUN until implementation.
