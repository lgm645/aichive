# Task #93: Official institution names

## Contract
- Issue: https://github.com/lgm645/aichive/issues/93
- Product requirement/decision: Use the institution names supplied by the user in AICHIVE service copy.
- Outcome: Service-owned names use 경북대학교 and 인공지능전공. Full department source labels retain 전자공학부 인공지능전공.
- Base commit: 2fd8e93864f782df176b9cfa9b0401aad61b3711
- Dependencies: Existing notice display DTO and source registry.
- Allowed modification areas: Service copy, RSS, notice display labels and collector registry display names, related fixtures and task/evidence.
- Forbidden modification areas: Existing database migrations, member-authored or collected post content, identifiers, URLs, collection behavior and credentials.
- Non-goals: Renaming AICHIVE, external sites or storage records.
- Acceptance criteria:
  - AC-1: Branding, metadata, guidance and RSS use the requested names.
  - AC-2: Public, personal and admin source displays expand legacy labels without changing stored notices, identifiers, links or subscriptions.
- Required verification: Typecheck, harness, existing focused render/notice tests and repository CI. Check the header at mobile and desktop widths.
- Approval boundaries: Main merge and production deployment follow the repository workflow. No data migration is needed.
- ExecPlan: none
- Evidence: ../evidence/93-official-names.md

## Checkpoint
- State: ready-for-review
- Branch: fix/93-official-names
- Last remote checkpoint SHA: none
- Last verified commit SHA: none
- Last completed milestone: service-owned branding, guide, RSS and source labels updated. Focused tests and mobile/desktop browser smoke passed.
- Next exact action: confirm remote PR checkpoint and CI. Obtain merge and release approval before publishing.
- Blockers: none
- Checks still required: final PR CI and, once approved, Production smoke.

## Implementation discoveries
- Source labels flow through one DTO shared by source catalogs, detail, feed, subscriptions, RSS and administration. Historical source records are preserved by expanding the terms at this boundary.
