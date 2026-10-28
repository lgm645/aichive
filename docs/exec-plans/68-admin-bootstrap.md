# Execution plan — administrator operator boundary

Task and acceptance criteria: [#68](../../harness/tasks/68-admin-bootstrap.md).

## Starting facts

Base main is 08b388a85c48a967e1564ca63bc5a2b61bd804e4. Stable accounts/capabilities live in auth_private; 041 rotates grant versions, and 044 enforces saved-form freshness. Existing feature gates read live capability rows. databaseFixture creates synthetic Auth roles/users and applies all forward migrations in memory. New SQL must not alter previous migrations or user data on application.

## Approach and milestones

1. Record ADR/task, create a forward migration with the pinned CLI. Add a private NOLOGIN operator role with no app membership; grant only bounded private procedure execution. App service role gets no operator credential.
2. Implement preview plus serialized, state-bound initialize/revoke/restore. Fixed roster, fixed four work capabilities, no arbitrary target/capability SQL, no membership-state mutation. Keep minimally identifying audit separate from one-time/replay state.
3. Implement CLI with explicit project/connection target validation, default preview, explicit operation/confirmation and safe failure codes; never print connection URL or raw provider errors. Supply runbook and cleanup command.
4. Verify synthetic eligibility, atomic rollback, unauthorized access, duplicate/changed operation, post-revoke gates and stale restore, purge and irreversible bootstrap marker. Run pinned safe full quality checks. Inspect full diff and record review limits; push recoverable checkpoints/Draft PR and observe exact-head CI.
5. Present actual target readiness and exact 2×4 grant plan for hosted activation. No real proof decisions, hosted test data or notice_all. Application follows reviewed schema/tool and separate concrete user approval.

## Recovery and risks

Failed schema application rolls back. Earlier SQL/hashes are immutable. A failed operator transaction changes neither roster/grants nor success audit. Retry uses the same operation, never a new initialization. Revocation removes only the four approved work grants; restore rechecks eligibility. Direct owner override is outside app security guarantees. Backup restores must run retention cleanup and reconcile newer security events before reopening access; neither PGlite nor CI proves hosted concurrent delivery or provider recovery.
