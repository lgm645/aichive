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

## Search expansion approved during implementation

Use Everytime's seven filter controls and compact course table within AICHIVE's existing visual system. The reference exposes 532 department/area nodes across the expanded tree and keyword, sort, time, grade, category and credit controls. Preserve the school-defined hierarchy, including its extra current categories and valid year ranges. Collect exact department/area membership through approved fixed-host requests because cross-listed courses make canonical department-string filtering incomplete. Cache public normalized query results locally during this explicit operator job and atomically publish only the completed semester snapshot.

Use AND across filter dimensions and OR within each multi-select. Every meeting must fit a selected union of hourly windows when a time filter is active. Unknown-time courses remain searchable and addable without a time filter. Apply and cancel act on filter drafts. Reset one chip or all chips resets paging, while saved timetable selection remains independent. Missing ratings and saved counts remain unavailable. Enrollment/capacity sorting is explicitly named as school enrollment data.

Operator imports take an exclusive output lock before read/merge/rename. After an interrupted import, a stale lock may be removed only after verifying that the corresponding operator process has stopped. Never silently break another import's lock.

Fresh and cached metadata pass the same type/duplicate checks. Publication requires all known school root categories, preserves an existing semester's hierarchy branches and requires valid ancestor memberships for every stored section. Legitimate inactive colleges may have no department rows; successful-but-empty root responses cannot replace a working snapshot. School remarks are normalized to readable plain text, retaining line breaks without rendering upstream HTML.

Time-grid painting uses pointer capture and pointermove hit-testing, with cleanup on pointer completion, cancellation, capture loss and blur. Browser checks covered clicks and keyboard toggles at narrow widths. The available browser-control surface does not synthesize touch drag; physical touch selection/deselection/cancellation is an explicit release check.

## Presentation refinement — AC-8

Merge a course's sorted same-day adjacent/overlapping meetings before assigning visual collision lanes. Do not change canonical source meetings, search windows, section identity or private persistence. A separate WeeklyView owns six field toggles, a bounded 10–20px text slider and a browser-local color seed. Defaults show name/time/room/instructor at 12px; keep at least one field visible. Long block content scrolls inside the fixed time interval.

Assign 48 light, dark-text course colors with golden-angle hue spacing and seeded section-order shuffling. A course keeps one color across all its blocks and the same saved selection/seed is stable after reload; reshuffling changes the seed. This is an explicitly approved timetable data-color exception, preserving global brand/status/control colors and type scale. Remove the unsupported rating/saved-count choices and explanatory copy.

The user requested minimal verification: three focused tests, typecheck and one isolated Next development-server UI pass. The development output uses .next/dev on port 3196 while the existing production preview/provider and its memory data stay running on 3195/54381. No full local suite or production build is repeated for AC-8; existing push CI remains unchanged.
