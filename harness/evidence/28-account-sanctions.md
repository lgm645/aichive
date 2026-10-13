# Issue #28 observed evidence

## Planning-only receipt — 2026-10-13 KST

recorded_at: 2026-10-13
subject_commit: 78bf0c589be065482b1e260c872d132a96a3b2f9 (verified main starting basis, not new feature)
environment: GitHub source inspection, no application runtime or production environment
check: user-approved Stage A policy and task scope setup
result: PASS (documentation/policy receipt only)
exit_code: 0
acceptance_criteria: []
observed: User approved initial warning/manual restriction and appeal policy; umbrella Issue #27 and scoped #28/#29 opened; branch starts at protected 001–040 baseline.
limitations: No Stage A application or SQL implementation, provider tests, 041+ migrations, exact branch CI or independent security review observed. Branch documentation commits need SHA confirmation.

## NOT_RUN work

- Scoped preflight/actor-action-resource inventory: NOT_RUN.
- Schema/RLS/GRANT/audit/warnings/restrictions/appeals: NOT_RUN.
- Actual Supabase/PostgreSQL/HTTP/Edge and race/ABA/revocation/appeal: NOT_RUN.
- Auth/Verification/Notices/Q&A/#25 regression: NOT_RUN.
- Populated forward/retry/rollback/restore and protected migration hashes: NOT_RUN.
- npm ci, Harness52, tests, typecheck, build, audits: NOT_RUN for Issue #28 implementation.
- Exact code/final HEAD CI, fresh Reviewer, PR/merge/deploy: NOT_RUN.

Use actual observed commands, exact commit SHAs, exits and limitations for each future record. Preserve historical FAIL evidence. Never present the planning receipt as a feature PASS.
