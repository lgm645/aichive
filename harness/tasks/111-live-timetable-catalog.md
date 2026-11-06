# Task #111 — Fresh school catalog and conditional Saturday

## Contract

- Issue: https://github.com/lgm645/aichive/issues/111
- Product requirement/decision: User requested lookup-time freshness checks, school refresh when stale, then refreshed course search/display. Weekdays are the default; Saturday appears only with a selected Saturday class; Sunday is never a grid column. Existing question attachments stay frozen.
- Outcome: Queries and saved timetable reopening use an updatable official catalog with honest last-success/failure status; the shared editor and frozen renderer use the requested visible days.
- Base commit: 490b9b335860ecc141413a66c3cf24ba29b73787
- Dependencies: Existing school collection permission, validated KNU importer/hierarchy and timetable owner/version/snapshot boundaries.
- Allowed modification areas: src/timetable/**, src/app/timetable/**, scoped Q&A composer timetable props; src/platform/timetable/**; additive supabase/migrations and appended hash entry; tests/timetable/**; one source/publisher runbook, scoped product/architecture decision, task/evidence/ExecPlan and CLI publishing/bootstrap helper if required.
- Forbidden modification areas: Existing migrations/hashes, notice collectors/credentials/scheduler and notice_all, user records, original/frozen Q&A copy mutation, unrelated Auth/admin/evidence behavior, broad service-role fallback or arbitrary upstream targets.
- Non-goals: Automatic student/Everytime personal import, attaching mutable references, live school requests in CI, general crawler infrastructure.
- Acceptance criteria:
  - AC-1: Shared weekly views show Mon–Fri by default, append Saturday iff a selected course has a Saturday meeting and omit Sunday. Non-grid Sunday source information remains available in course details.
  - AC-2: Every catalog lookup checks shared freshness. Fresh data is reused for a short bounded period; stale data is refreshed from fixed official requests before filtering/rendering. Concurrent requests share fenced work; retry/backoff and timeout prevent repeated upstream calls on failure.
  - AC-3: Only a narrow server publisher can atomically publish normalized school course data and attachment fingerprints. Public/signed-in callers cannot forge courses, freshness, leases or publication. No service-role or notice credential reuse.
  - AC-4: Invalid, empty-global, partial or failed responses preserve last known-good data and expose its real timestamp/status. Classification queries retain exact school scope semantics. Saved codes remain stable; reopening/search refresh updates visible course details; already attached copies remain unchanged.
  - AC-5: Focused deterministic freshness/concurrency/failure/fencing/permission/fingerprint and weekday tests, typecheck/harness/build and representative isolated browser flows pass. Existing selection/filter/draft/appearance behavior is preserved.
- Required verification: Synthetic upstream and memory-only SQL tests; bounded source-contract inspection outside the harness through the known public query and the page's linked bootloader/config/global/screen sources; one final full verification, relevant browser inspection and scoped review. No production fixture writes.
- Approval boundaries: Implement the concrete cache/publisher boundary and review it before provisioning any new operating credential/permission. Existing service deployment authorization is retained for the intended AICHIVE project; unexpected security/access expansion or destructive recovery needs explicit approval.
- ExecPlan: ../../docs/exec-plans/111-live-timetable-catalog.md
- Evidence: ../evidence/111-live-timetable-catalog.md

## Checkpoint

- State: review complete, awaiting operating authorization
- Branch: feat/111-live-timetable-catalog
- Last remote checkpoint SHA: 77d422596a34fd42e249d980ac78d3d672575f2d
- Last verified commit SHA: 77d422596a34fd42e249d980ac78d3d672575f2d for the focused department check, 9b6d2a41a1803ed847cfaaddf4f9f46198be018d for the local HTTP/SSR integration.
- Last completed milestone: Independent source and document review completed. Focused checks covered paging-related source and data behavior, Sunday rendering and separate official department confirmation for omitted sections. Local safe verification and HTTP/SSR integration passed on the recorded implementation revisions.
- Next exact action: Confirm required CI on the PR head, then provision the narrow operating publisher capability only after authorization. Apply the additive migration and roll out the reviewed app.
- Blockers: Awaiting permission for the new production publisher key. Work settings disable local browser use.
- Checks still required: Implementation, tests/browser/review and concrete operating publisher provisioning/release review.

## Implementation discoveries

- The old official hierarchy uses exact upstream membership queries because department display strings cannot correctly reproduce cross-listings. Preserve this query authority when refreshing course data.
- Current fingerprints are static migration seeds. Live publication must update course data and fingerprint validation in one DB transaction so attachments cannot drift or accept forged input.
- The verified screen uses estblDprtnCd for either a college or department. Degree-group scopes union their configured colleges (at most64 requests); area/special queries use the exact school parameters. This avoids a552-leaf crawl on each lookup. The configured semester/hierarchy remains a trusted operator-published source configuration, separate from minute-fresh query results.

See [workflow](../../docs/development/WORKFLOW.md).
