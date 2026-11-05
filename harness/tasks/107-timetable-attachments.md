# Task #107 — Named timetables and question attachments

## Contract

- Issue: https://github.com/lgm645/aichive/issues/107
- Product requirement/decision: User approved multiple saved timetables and attaching saved or newly created timetables from the question composer. User confirmed frozen copies at attachment time, maximum three per question. This opens the structured timetable slice of D-16; unrelated image/evidence behavior stays unchanged.
- Outcome: Manage named private schedules per semester; use the same editor inside question creation; attach up to three immutable schedule snapshots without losing the question draft.
- Base commit: 29633315777a2f85497e19c3fb341e0fac6a36d7
- Dependencies: Issue #105 / PR #106 is not yet merged. Existing account identity, Q&A writer eligibility/archive/visibility contracts, stored school catalog and shared timetable UI.
- Allowed modification areas: src/timetable/** and src/app/timetable/**; scoped question-composer/detail/actions and recovery-message files in src/app/qna/**; src/qna/request.ts, write.ts, the scoped public attachment error and a timetable-attachment bridge using timetable public interfaces; focused tests/timetable/** and tests/qna/**; three additive supabase/migrations files (including the review correction for official catalog validation) and appended tests/auth/migration-hashes.json entries; task/evidence/plan and scoped product/architecture records.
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
- Last remote checkpoint SHA: 61977003c6d45cf4b76aa2948515a5f233005b53
- Last verified commit SHA: 61977003c6d45cf4b76aa2948515a5f233005b53
- Last completed milestone: Full suite passed 354 tests on the implementation. Fresh-context review identified direct-RPC catalog validation and current appearance handoff gaps; a third additive migration and editor callback fix address them. The correction passed catalog-wide fingerprint/forgery tests, typecheck, harness and production build. Design detector reported no findings.
- Next exact action: Push the review corrections, obtain the two-finding verdict and final-head CI, and verify authenticated composer behavior when the requested synthetic-login approval arrives.
- Blockers: Browser auto-review denied entering synthetic credentials at localhost twice; explicit user approval is pending. Other implementation and checks can continue.
- Checks still required: Authenticated browser acceptance, correction review verdict, final-head CI and final remote checkpoint. Source review is not independent visual approval.

## Implementation discoveries

- Existing timetable storage is keyed by account/year/term and stores only codes/version. It has owner-derived RPCs and a withdrawal trigger that can remain compatible with a named-record extension.
- New questions are currently native forms with strict field allowlists and a single creation RPC. Embed the timetable editor outside that form so its search forms cannot become nested forms.
- Q&A has a centralized question_visible SQL predicate. Structured copies use this predicate and do not enter the evidence image/Storage pipeline.
- Existing Q&A author deletion before the first answer removes the parent question physically. Snapshot immutability permits only that existing parent cascade, preserving the deletion/archive contract.
- Fresh-context review found that the bounded preparation RPC also needs official catalog validation against direct authenticated calls. A third additive migration seeds private SHA-256 fingerprints of the committed public catalog and gates preparation, preserving the already committed migrations and avoiding new privileged runtime credentials.

See [workflow](../../docs/development/WORKFLOW.md).
