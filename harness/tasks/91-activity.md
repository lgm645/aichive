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
- State: complete
- Branch: feat/91-activity
- Last remote checkpoint SHA: 25ed068e6ddce4e253a67d03bf6f739ccfab1333 (final PR head). Remote main is 2fd8e93864f782df176b9cfa9b0401aad61b3711.
- Last verified commit SHA: 25ed068e6ddce4e253a67d03bf6f739ccfab1333 (final CI 41814738856, 320 tests, types, harness, build).
- Last completed milestone: PR #92 merged. The exact main commit is READY in Vercel Production with the canonical alias. Public navigation, PWA assets and private endpoint gates passed the live smoke.
- Next exact action: none. Post-release evidence is recorded on PR #92 and this branch.
- Blockers: none
- Checks still required: none in the requested minimal verification scope. Delivery to an opted-in physical phone was not exercised.

## Implementation discoveries
- Existing Q&A is flat and uses guarded SQL writer and visibility helpers. Notifications can be inserted by the same database transaction as new content.
- Supabase assigned version 20261104102958. The unmerged migration filename was aligned to it without changing SQL or modifying the hosted migration ledger.
