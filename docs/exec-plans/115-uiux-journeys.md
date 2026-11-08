# UI/UX journey implementation

## Purpose and baseline

[Task contract](../../harness/tasks/115-uiux-journeys.md) owns acceptance and checkpoint. [Finding dispositions](115-uiux-findings.md) map the audit. Base main 0a4b056317ce20d1c45619352779f2081dfd2fa8 has the existing campus feed, timetable and role-specific UI. User authorized implementation on 2026-11-08.

## Approach

Retain the incumbent visual system and server interfaces. Enhance native POST forms progressively: preserve the live form on safe coded failure, synchronous duplicate lock, appropriate status/error focus, and explicit confirmation for consequential actions. Keep native fallback. Do not serialize hidden authority/version fields as drafts.

Question and timetable drafts use tab session storage with an explicit restore/discard choice, a one-hour expiration and account/guest scope. Only allowlisted text/course data is retained, never file bytes, passwords, proof, tokens or admin form fields. Guests explicitly choose whether to recover their timetable after login. Clear drafts on logout/withdrawal. A full-page escape retains the session draft; internal navigation does not silently erase work.

Place course search above a large empty grid on mobile; provide a compact course result view and an explicit alternative to the horizontally scrolling week. Preserve desktop tabular detail, overlap calculation and course identity.

Use existing DTO fields to improve account, notices, Q&A, notification and operator copy/layout. Do not expand notification payloads or hide server validation under optimistic UI.

## Milestones

1. Work preservation/auth return paths/shared feedback, with failure/duplicate/redirect regressions.
2. Mobile timetable search/results/draft restore/selection feedback, with isolated interaction checks.
3. Screen-family presentation, safe confirmation and route/error recovery; reconcile every finding.
4. Safe full verification, browser sample at 320/390/1280, detector triage, fresh-context review, remotely confirmed checkpoint and Draft PR.

## Verification

Use Node from .node-version and npm ci. Run npm run check:harness, npm run typecheck, npm test, npm run build with the explicit memory DB environment from WORKFLOW. Synthetic UI and local fixture responses must never reach hosted services or mutate real data. Evidence records actual observations and exact tested commits; native fallback, dynamic hydration and real provider journeys are distinct.

## Risks and recovery

A failed/timed-out mutation may have committed: do not automatically retry writes; explain uncertainty and offer result checking. Account-scoped drafts must not leak across sign-ins. Restored drafts are untrusted UI input and undergo bounded shape validation and the existing server validation on submit. Ignore inaccessible storage without blocking editing. Version conflict never resubmits with fresh authority tokens automatically.

Keep checkpoints at meaningful milestones/about20minutes. Revert only scoped commits for rollback. No migration, production action, merge or release is part of this plan.


## Implemented checkpoint

Implementation code through 4b134c8758096aa2e0bdf795eefcfce164be5043 passed safe full verify (383 tests plus harness/typecheck/build). The finding map owns the43 implemented/4 partial/1 separately scoped dispositions. Source review checked the complete PR range against0a4b056; independent review remains outstanding. Exact browser/automation observations and limitations are in the evidence record.

## Authorized follow-up: remaining four findings

Use the same Issue/PR for F02/F07/M02/M04. First add a pure bounded list-context contract and a shared loaded-record filter; retain mounted form contents when hiding nonmatching records. Compose links at the Next boundary without changing feature services or form body allowlists. Next distinguish operator read failures by existing safe error codes and add field-linked errors only where the field is actually known. Preserve help ids and do not map generic authority/transport failures to arbitrary inputs. Verify malicious return paths, filter scope/retention, native and server field associations, and the complete safe suite. R01 remains outside scope.

Accessible validation follows the WAI [error notification guidance](https://www.w3.org/WAI/tutorials/forms/notifications/) and existing product language: explain recovery, link the summary to the control and connect the control to its error text.

## Independent review corrections

The independent review of `6a04893` reproduced draft loss and duplicate submission during a delayed success navigation. Resolve restoration before accepting new edits, preserve partially typed timetable names, and offer available guest drafts by semester on the timetable screen. Rotate a non-authoritative browser draft marker on successful logout or withdrawal so old tabs cannot read or recreate account drafts. Preserve the locked form through successful full navigation and release it on a cached-page restore.

Then verify the exact navigation contracts for report receipts, deletion, sanction retries, and missing review targets. Reuse server validation for conditional source selection and reject ambiguous return parameters. Run focused regressions and the isolated browser fixture, then record the full safe suite and return the updated head for independent re-review.

The re-review of `702b9da` found an in-memory edit that could be submitted while the session refresh was delayed. Editors must invalidate their rendered work as soon as the browser marker changes and synchronously recheck the captured marker before writes. Verify this with a deliberately held refresh. Also revalidate conditional source errors when the decision changes, and validate My Posts return views against the destination's two supported values.
