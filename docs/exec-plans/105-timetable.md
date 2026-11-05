# Private timetable implementation

[Task and acceptance criteria](../../harness/tasks/105-timetable.md)

Use the existing modular monolith and account identity. A deterministic importer reads KNU rendered HTML or the authorized public JSON query, stores only public course fields in a versioned JSON catalog and merges each semester by section code. The user confirmed school permission for hackathon collection. The runtime reads this committed catalog and does not contact school servers. One authorized query supplied 5,588 sections. Partial HTML and complete query coverage are labelled separately. Preserve original actual-time strings and normalize each meeting to Korean weekday/minutes. Unsupported times remain visible as unparsed text.

The primary menu links to /timetable. A client editor provides semester/search controls, section rows, a weekly meeting view and private save status. All meetings for a course are selected together. Timetable state is read from a same-origin no-store API using the existing account interface. Local editing persists through failed requests. Term changes require discarding or saving edits explicitly.

An additive migration stores only the owner's section keys per year/term, with RLS and narrow owner-derived RPCs. Reads require a current active account. Saves lock the account and compare expected version. An already-applied retry with identical keys returns the current version. Withdrawal removes private timetables through a scoped trigger without replacing existing auth functions. Public sharing is outside this slice.

1. Import and validate the 5,588 query rows and supplied HTML. Check future semester merge, malformed inputs and actual times with deterministic fixtures.
2. Add private persistence and API. Use synthetic PGlite accounts for negative access, stale saves, retry and withdrawal checks.
3. Extend the current navigation and visual system with responsive search, select/remove, timetable and save/error states.
4. Run safe npm run verify and actual Next browser checks. Review the complete diff and record evidence at the tested commit. Commit, push and confirm the remote checkpoint before handoff.

Rollback removes the navigation/page first and retains private rows until an explicitly authorized deletion. Existing migrations are immutable. Catalog import writes a temporary complete file and renames only after validation, preserving prior data on failure. Production migration application is a separate operation. Fetch mode is an explicit operator command rather than a runtime/background request.
