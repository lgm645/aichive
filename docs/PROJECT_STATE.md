# Main and released project state

Inspected code basis: main `932828fdc44bd4e07e557c70433adb308004496c`, also the commit behind `pre-hackathon-baseline`. Updated: 2026-10-02, Asia/Seoul. This document describes main/released code, never feature-branch milestones.

## Main code capabilities

| Status | Capability |
| --- | --- |
| IMPLEMENTED | Notice feed, source/category/title filtering, pagination, original links, responsive Data Terminal UI |
| IMPLEMENTED | Browser-local current-page new-item highlighting; public manual refresh with shared cooldown |
| IMPLEMENTED | RSS and KNU main-notice session redirect with list fallback |
| IMPLEMENTED | Eleven enabled sources through five adapters; stable-ID upsert, retries, source isolation and zero-result failures |
| IMPLEMENTED | KST/date protections; PGlite/PostgreSQL driver selection; hourly collection workflow configuration |
| PARTIAL | Attachment/fixed/author metadata varies by adapter; latest-page coverage; optional detail/summary contracts are unused |
| PARTIAL | Seven existing automated tests; no PR quality workflow at the inspected code basis |
| NOT_IMPLEMENTED | Auth/Profile, personalized notices/subscriptions/requests, Q&A/acceptance/helpful, admin/RLS feature implementation, timetable, assistance/notifications/contributions |

## Known limitations

Manual refresh can return success despite source failures and can exceed its API deadline. Pagination lacks strict input validation. Public errors expose exception text. Refresh metadata reads can execute DDL. No versioned migration system, comprehensive backfill/deletion history, or automatic robots enforcement exists. Query results use broad `any` types; the title index is not a trigram index.

Tests/builds from old documentation are historical results, not current PASS evidence. Current task verification belongs in [Issue #2 evidence](../harness/evidence/2-project-harness.md), with its own tested commit and environment.

## Released environment

No AICHIVE deployed commit, development DB, or production deployment is verified here. notice_all production remains separate. AICHIVE will use isolated development infrastructure and later its own production environment. Configuration files alone do not establish a working deployment, secrets, RLS, backups, or capacity.

See [approved product scope](product/SPEC.md), [architecture](architecture/OVERVIEW.md), and the [historical handoff](CHATGPT_HANDOFF_2026-09-22.md). Update this document in merge-ready changes when main behavior changes; record code basis and separate deployment evidence. Harness/checkpoint progress stays in task records.
