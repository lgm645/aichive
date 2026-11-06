# Task #109 — Deploy timetable catalog and question attachments

## Contract

- Issue: https://github.com/lgm645/aichive/issues/109
- Product requirement/decision: User explicitly requested operating-site rollout and deployment on 2026-11-06 (Asia/Seoul), following the approved #105/#107 implementation.
- Outcome: The existing AICHIVE operating domain serves the reviewed timetable and attachment features with their required database migrations.
- Base commit: f9dedfd9a2289d6d191c469bfd222a43f6ca8d93
- Dependencies: Reviewed PR #106 at 29633315777a2f85497e19c3fb341e0fac6a36d7 and PR #108 at f9dedfd9a2289d6d191c469bfd222a43f6ca8d93; successful exact-head CI and isolated feature evidence.
- Allowed modification areas: Merge PR #106 then #108; deploy their four immutable additive migrations to the existing aichive-demo database; deploy/promote exact merged source through the existing Vercel aichive project; scoped release task/evidence/plan, docs/PROJECT_STATE.md and superseded timetable release notes in docs/development/MVP_RELEASE_CHECKS.md.
- Forbidden modification areas: notice_all, existing migration bytes/hashes, user records or synthetic production posts/schedules, credentials or project permissions, existing notice collection/scheduler configuration, unrelated runtime implementation.
- Non-goals: New hosting/database infrastructure, unrelated security/feature changes, signed-in hosted write testing, collector activation, account privilege grants.
- Acceptance criteria:
  - AC-1: Verify the existing AICHIVE team/project, operating domain, database target, remote main and both reviewed heads before mutations; preserve existing production data and unrelated settings.
  - AC-2: Apply the four pending migration files in order; record their canonical versions and verify private RLS, owner-derived public grants, private helper denial and 5,588 catalog fingerprints.
  - AC-3: Merge the reviewed dependency and attachment PRs in order without silently rewriting their shared branches. Verify exact main and deployed source correspondence and READY operating aliases.
  - AC-4: Read-only operating-site smoke shows the time tab, stored catalog search, guest save gate and question eligibility gate. Keep isolated signed-in write evidence separate; do not create test users/content in production.
  - AC-5: Record exact deployment/CI/migration outcome, remaining limitations and safe rollback, then leave the release records remotely recoverable.
- Required verification: Existing exact-head CI plus migration manifest/hash check; hosted read-only metadata/grants and public smoke; release documentation harness/diff checks. No full local rerun or real scraping unless a new change/failure justifies it.
- Approval boundaries: The user's deployment request authorizes the above merges and operating database/application rollout. Stop only for unexpected target drift, destructive recovery, credential/permission changes, or unrelated work requiring new approval.
- ExecPlan: ../../docs/exec-plans/109-timetable-release.md
- Evidence: ../evidence/109-timetable-release.md

## Checkpoint

- State: ready-for-review
- Branch: chore/109-timetable-release
- Last remote checkpoint SHA: e787fd97203e04dfa9b4e4a60ad1a363f42a4d73
- Last verified commit SHA: f9dedfd9a2289d6d191c469bfd222a43f6ca8d93
- Last completed milestone: All four canonical migrations/history/grants verified; both PRs merged. READY Production deployment dpl_GF9u3KdE4HCM7Br9kCaw7LTWy9Lz matches feature-main82773cf, with all existing aliases assigned. Public timetable/catalog exact-code search, guest private-API denial and question eligibility smoke passed. Released-state/deferred-scope documentation is updated.
- Next exact action: Push the release records and open the documentation-only PR; observe final main/PR quality checks, then merge the release receipt and verify any resulting documentation-only production head. Record post-commit receipts on the PR rather than inventing a self-referential SHA in this checkpoint.
- Blockers: none
- Checks still required: Final main/record-PR CI and remotely recoverable release receipt. Runtime/database rollout and bounded public smoke are complete.

## Implementation discoveries

- Existing Vercel Git integration deploys main automatically. Install the backward-compatible database changes first, then merge the two reviewed heads. Preserve the previous READY deployment for application rollback.
- The automatic-review rejection of a first issue draft concerned disclosure of internal infrastructure identifiers. The accepted issue and release records omit those identifiers and retain only public product targets and commit evidence.

See [workflow](../../docs/development/WORKFLOW.md).
