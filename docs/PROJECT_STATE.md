# Main and released project state

Inspected repository/main basis: `88db922258b0e101933546adf7418025256931dc`. Confirmed: 2026-10-06, Asia/Seoul. This document describes inspected main/released state, never feature-branch milestones.

Existing application implementation baseline: `932828fdc44bd4e07e557c70433adb308004496c`, also the commit behind `pre-hackathon-baseline`. This is the preserved application-code basis, not current repository HEAD. The inspected main has no `src/` or `db/` changes from that baseline; the Harness and Product Spec merges do not implement new product features.

## Merged repository artifacts and product policy

- The repository Project Harness, Task Contract / Evidence workflow and [PR quality workflow configuration](../.github/workflows/ci.yml) exist on main. Workflow-file presence, a particular CI run's result and GitHub required-check/branch-protection settings are separate facts. This inspection does not establish a current CI PASS or those settings.
- [PR #4](https://github.com/lgm645/aichive/pull/4) is MERGED; [Issue #3](https://github.com/lgm645/aichive/issues/3) is CLOSED(completed). [SPEC](product/SPEC.md) is the canonical product policy on main.
- Final decisions: D01-D13 and D17 = HUMAN_APPROVED (14); D14-D16 = DEFERRED (3); UNDECIDED = 0. Approval does not supply omitted technical/policy details.
- First-MVP new feature implementation is NOT_STARTED. Product Spec approval and Issue completion do not establish feature implementation, release or deployment.
- D14 course data, D15 timetable privacy/sharing and D16 Q&A timetable snapshot remain DEFERRED outside the first MVP. Future implementation requires separate human product decisions and approved tasks.

## Main code capabilities

| Status | Capability |
| --- | --- |
| IMPLEMENTED | Notice feed, source/category/title filtering, pagination, original links, responsive Data Terminal UI |
| IMPLEMENTED | Browser-local current-page new-item highlighting; public manual refresh with shared cooldown |
| IMPLEMENTED | RSS and KNU main-notice session redirect with list fallback |
| IMPLEMENTED | Eleven enabled sources through five adapters; stable-ID upsert, retries, source isolation and zero-result failures |
| IMPLEMENTED | KST/date protections; PGlite/PostgreSQL driver selection; hourly collection workflow configuration |
| PARTIAL | Attachment/fixed/author metadata varies by adapter; latest-page coverage; optional detail/summary contracts are unused |
| PARTIAL | Seven existing application automated tests |
| NOT_IMPLEMENTED | Auth/Profile, personalized notices/subscriptions/requests, Q&A/acceptance/helpful, admin/RLS feature implementation, timetable, assistance/notifications/contributions |

## Known limitations

Manual refresh can return success despite source failures and can exceed its API deadline. Pagination lacks strict input validation. Public errors expose exception text. Refresh metadata reads can execute DDL. No versioned migration system, comprehensive backfill/deletion history, or automatic robots enforcement exists. Query results use broad `any` types; the title index is not a trigram index.

The [2026-10-03 dependency audit](../harness/evidence/3-mvp-product-spec.md#dependency-findings-and-scope-triage) reported next critical, sharp high and undici high on its recorded commit. These historical findings remain an unresolved, separate dependency/security follow-up. Fresh audit is NOT_RUN in this closeout; current severity and remediation completion are not established.

Historical tests/builds remain evidence for their recorded snapshots, not current main PASS evidence. [Issue #2 evidence](../harness/evidence/2-project-harness.md) owns Project Harness verification observations. [Issue #3 evidence](../harness/evidence/3-mvp-product-spec.md) owns Product Spec recording/review observations and the separately dated post-merge inspection. Neither policy approval nor a historical V0 PASS is feature-runtime or release evidence.

## Released environment

No AICHIVE deployed commit, development DB, or production deployment is verified here. notice_all production remains separate. AICHIVE will use isolated development infrastructure and later its own production environment. Configuration files alone do not establish a working deployment, secrets, RLS, backups, or capacity.

See [approved product scope](product/SPEC.md), [architecture](architecture/OVERVIEW.md), and the [historical handoff](CHATGPT_HANDOFF_2026-09-22.md). Update this document in merge-ready changes when main state changes; record the inspected repository basis separately from application and deployment evidence. Harness/checkpoint progress stays in task records.
