# Timetable operating rollout

[Task contract](../../harness/tasks/109-timetable-release.md) · [Evidence](../../harness/evidence/109-timetable-release.md)

The user authorized release of the reviewed timetable implementation to the existing AICHIVE service. Before writing, inspect the operating project/domain, public origin/database binding, current deployment/main and pending migrations. Keep unrelated notice_all and collection settings out of scope.

1. Checkpoint the release contract. Read canonical migration bytes and confirm immutable SHA-256 values against the committed manifest. Apply timetable, named_timetables, qna_timetable_snapshots and catalog_attachment_validation sequentially to the confirmed AICHIVE database. Preserve existing records and migration history. Verify canonical history, tables/RLS/grants and registry counts before switching app code.
2. Merge #106 at its expected head, retarget #108 to main if necessary, inspect its delta/checks and merge at its expected head. Keep source commits recoverable. Vercel Git integration should build the resulting main automatically; verify its commit and environment rather than relying on a successful API request.
3. Observe the resulting production deployment until READY and check the operating alias. If auto-deployment fails, inspect the actual failure and create a production deployment for the exact reviewed main through the existing project only.
4. Perform bounded read-only operating smoke for catalog, navigation and guest/write gates. Do not create production fixtures or inspect/export personal records. Record authenticated write behavior as the existing isolated evidence, not as newly proven production behavior.
5. Record release main/deployment/migration/CI receipt and update canonical released capabilities. Merge release documentation separately, distinguishing a later documentation-only deployment from the feature release if one occurs.

Rollback restores the prior READY production deployment while retaining the additive schema and user data. The legacy timetable RPC remains compatible. Do not reverse migrations, drop new tables, or delete user data automatically. A partial migration failure requires inspecting history/schema before retry; a partial PR/deployment failure retains the known successful checkpoints.
