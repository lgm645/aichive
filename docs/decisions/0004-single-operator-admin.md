# ADR 0004 — Single-operator initial administrator setup

- Date: 2026-10-28 KST
- Status: Implemented in PR #69 and activated for the user-designated fixed pair after explicit release approval, independent review and exact-head CI. Operational limits below remain.
- Task: [#68](../../harness/tasks/68-admin-bootstrap.md)

The operator chose two email-confirmed personal accounts as primary/backup and instructed implementation of the recommended sequence. Distinct humans and app OTP are deferred for this initial setup. This supersedes ADR 0003's conflicting two-person, five-capability and MFA prerequisites for this task only; it is not completion of #32 security work or approval to process real student proofs.

Exactly four existing capabilities are assigned explicitly: verification_reviewer, notice_source_manager, qna_moderator and account_sanction_manager. capability_manager, generic appointments and blanket administrator authority remain absent. Membership verification is not auto-approved. No credentials or real account identifiers belong in source/migrations/Issues.

A private, app-independent operator tool previews two explicit internal account IDs, validates eligibility and binds current state/environment to a short-lived confirmation. A single transaction establishes a nonreplaceable two-slot roster, grants authority and records successful operations. App roles and service_role cannot call the operator boundary. Revocation/restoration are limited to that roster; existing server/RLS restrictions and stale-form protections remain.

Scope audit records contain operation ID, time, bounded action/target labels, internal account linkage and result counts, never passwords, OTP, tokens, proofs, email or free-text private reasons. Successful operation records are retained 180 days; identifying links expire earlier when a linked account has been withdrawn for 90 days. No detailed-reason or failed-access payload is introduced in this slice; future such records require 90/30-day handling. A daily cleanup entry point is supplied; scheduling and observed execution are operational steps, not established by the implementation. Backup expiry/restore-before-access cleanup must be verified before activation of a production retention claim. This changes no D-05 or Q&A/moderation/sanction retention.

Minimal nonpersonal initialized/replay markers remain separate from expiring audit. Purging cannot permit a second initialization or replay a previous grant. Ordinary operators cannot edit audit history; trusted cleanup may redact/delete only per retention rules.

Recovery from loss of both accounts is a separately authorized infrastructure-owner action, not a public recovery endpoint or repeated bootstrap. This slice does not promise protection against database-owner compromise, invalidate already downloaded information, or establish old verification Signed URL closure. Real proof handling and advanced #32 security remain separate.
