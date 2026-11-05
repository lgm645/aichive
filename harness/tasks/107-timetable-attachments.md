# Task #107 — Named timetables and question attachments

## Contract

- Issue: https://github.com/lgm645/aichive/issues/107
- Product requirement/decision: User approved multiple saved timetables and attaching saved or newly created timetables from the question composer. User confirmed frozen copies at attachment time, maximum three per question. This opens the structured timetable slice of D-16; unrelated image/evidence behavior stays unchanged.
- Outcome: Manage named private schedules per semester; use the same editor inside question creation; attach up to three immutable schedule snapshots without losing the question draft.
- Base commit: 29633315777a2f85497e19c3fb341e0fac6a36d7
- Dependencies: Issue #105 / PR #106 is not yet merged. Existing account identity, Q&A writer eligibility/archive/visibility contracts, stored school catalog and shared timetable UI.
- Allowed modification areas: src/timetable/** and src/app/timetable/**; scoped question-composer/detail/actions and recovery-message files in src/app/qna/**; src/qna/request.ts, write.ts, the scoped public attachment error and a timetable-attachment bridge using timetable public interfaces; focused tests/timetable/** and tests/qna/**; two additive supabase/migrations files and appended tests/auth/migration-hashes.json entries; task/evidence/plan and scoped product/architecture records.
- Forbidden modification areas: Existing migrations/hashes; notice/feed/collector behavior; existing Q&A evidence image/Storage/permit mechanics; auth eligibility/policy changes; production services/credentials/databases, merge and deployment.
- Non-goals: Automatic school/Everytime personal import, public timetable profile sharing, question attachment editing after publication, new raster upload/export pipeline.
- Acceptance criteria:
  - AC-1: Multiple named schedules per semester can be created, selected, renamed, copied and deleted; the existing saved schedule becomes a preserved default. Names are bounded, duplicate names rejected and at most 20 schedules per account/semester are allowed.
  - AC-2: All reads/writes derive the owner; cross-account, guest and withdrawn access is denied. Updates/deletes compare versions, failed requests retain edits and existing legacy RPC behavior remains compatible.
  - AC-3: The question composer can select a saved schedule or open the same search/editor and save a new one, then attach it without navigation or loss of title/body/category/other attachments.
  - AC-4: Attachment preparation freezes the selected version, public course data and display preferences immediately. Up to three distinct prepared snapshots are published atomically with an eligible writer's new question. Other users' drafts and forged/unbounded input are denied.
  - AC-5: Published copies remain unchanged after original schedule edits/deletion. Public attachment reads use the same question visibility boundary; hidden/deleted questions cannot expose copies through a separate path. Existing archive/image contracts remain intact.
  - AC-6: Empty, unavailable, stale-version and failed-save/attachment states have recovery. Keyboard/mobile editor operation and the question form avoid nested forms. Browser appearance remains separate from private saved schedules and frozen public attachment presentation.
- Required verification: Focused synthetic/PGlite migration, owner/version, freeze/atomicity/visibility and request validation checks; typecheck, harness/build and representative local browser flow. Do not repeatedly rerun unrelated suites; full existing verification once before review when practical. Never real scraping or production access.
- Approval boundaries: This request authorizes the above private storage and explicit Q&A publication workflow. Merge, production migration/deployment, unrelated evidence architecture and broader sharing require separate authorization.
- ExecPlan: ../../docs/exec-plans/107-timetable-attachments.md
- Evidence: ../evidence/107-timetable-attachments.md

## Checkpoint

- State: implementing
- Branch: feat/107-timetable-attachments
- Last remote checkpoint SHA: c0b663fd7b091bf6026b281848d6f947c6a8b4bd
- Last verified commit SHA: 29633315777a2f85497e19c3fb341e0fac6a36d7
- Last completed milestone: Named management and the shared timetable editor are wired into the question composer. A second additive migration prepares owner-private frozen copies and publishes up to three atomically with questions through public feature interfaces. Focused storage/appearance/Q&A tests, typecheck and harness passed for the working implementation.
- Next exact action: Checkpoint the shared editor and attachment implementation, verify the real composer flow with the isolated synthetic provider, then run the final safe checks and fresh-context review.
- Blockers: Browser auto-review denied entering synthetic credentials at localhost twice; explicit user approval is pending. Other implementation and checks can continue.
- Checks still required: New request-bridge regression, final safe verification/build, browser acceptance, review and final remote checkpoint.

## Implementation discoveries

- Existing timetable storage is keyed by account/year/term and stores only codes/version. It has owner-derived RPCs and a withdrawal trigger that can remain compatible with a named-record extension.
- New questions are currently native forms with strict field allowlists and a single creation RPC. Embed the timetable editor outside that form so its search forms cannot become nested forms.
- Q&A has a centralized question_visible SQL predicate. Structured copies use this predicate and do not enter the evidence image/Storage pipeline.
- Existing Q&A author deletion before the first answer removes the parent question physically. Snapshot immutability permits only that existing parent cascade, preserving the deletion/archive contract.

See [workflow](../../docs/development/WORKFLOW.md).
