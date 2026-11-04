# Task #91: Activity, comments and push

## Contract
- Issue: https://github.com/lgm645/aichive/issues/91
- Product requirement/decision: User-approved 48-hour unread badges, one-level comments, two notification events and opt-in device push.
- Outcome: Fresh unread notices/questions show a small n. Opening them synchronizes across signed-in devices. Answer comments create author notifications and independently configurable push.
- Base commit: df1cc44843f02985bd33eb13f864f9be31344300
- Dependencies: Existing account and Q&A authorization, private database RPCs, Vercel and standard Web Push.
- Allowed modification areas: Activity UI/server and forward schema, notice/Q&A integration, PWA worker/assets, tests and release configuration/evidence.
- Forbidden modification areas: Historical migrations, existing notice IDs/timestamps, crawler, unrelated account/moderation policy, production user data and legacy notice_all.
- Non-goals: Nested comments, emails, new-answer badges, notification previews of member text, automatic browser permission prompts.
- Acceptance criteria:
  - AC-1: Only unopened content under 48 hours gets a badge. A question's author does not get it. Opened state is private and shared by account.
  - AC-2: Comments are directly under one answer, subject to existing Q&A eligibility/visibility. Other users' new answers notify the question owner. Comments notify the answer owner. No self-notifications.
  - AC-3: In-app events survive disabled push. Opt-in subscriptions are per browser and settings per account/type. Push hides message content and resolves to its visible thread.
- Required verification: Focused memory authorization, freshness, recipients and delivery queue checks plus existing CI and targeted deployment smoke.
- Approval boundaries: User authorized implementation, merge, additive database changes and deployment after checks. No production user data as test fixtures.
- ExecPlan: docs/exec-plans/91-activity.md
- Evidence: ../evidence/91-activity.md

## Checkpoint
- State: ready-for-review
- Branch: feat/91-activity
- Last remote checkpoint SHA: 2262b98eab29b1fe25a1a0284d3ecba82e2d3ebb
- Last verified commit SHA: 2262b98eab29b1fe25a1a0284d3ecba82e2d3ebb (focused checks and full PR CI 41813572303).
- Last completed milestone: focused local and synthetic browser checks, CI, reviewed Production SQL and scoped Web Push configuration.
- Next exact action: Confirm final CI for the canonical migration filename, merge approved PR #92, and verify the exact Production deployment and read-only service routes.
- Blockers: none
- Checks still required: final-head CI and app release confirmation.

## Implementation discoveries
- Existing Q&A is flat and uses guarded SQL writer and visibility helpers. Notifications can be inserted by the same database transaction as new content.
- Supabase assigned version 20261104102958. The unmerged migration filename was aligned to it without changing SQL or modifying the hosted migration ledger.
