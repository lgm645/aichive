# Main and released project state

Snapshot confirmed on 2026-10-16 (Asia/Seoul). The inspected remote `main` is **`78bf0c589be065482b1e260c872d132a96a3b2f9`**, the squash merge of [PR #26](https://github.com/lgm645/aichive/pull/26), following PR #24. This snapshot describes **merged repository code**, not production availability.

This is the repository capability and release snapshot required by the [merge-ready documentation rule](development/WORKFLOW.md#fresh-context-review-and-definition-of-done). Implementation, policy approval, merge, isolated verification and Production deployment are separate states. Feature-branch checkpoints and individual test results belong to the corresponding task contracts and evidence files, not this main-state snapshot.

## Implemented in the inspected main

The earlier application baseline `932828fdc44bd4e07e557c70433adb308004496c` / `pre-hackathon-baseline` remains historical. Main now includes the following feature merges; first-MVP implementation is no longer NOT_STARTED.

| Capability already implemented in main | Boundary and merged evidence |
| --- | --- |
| Auth, account and profile foundation (D-02/D-03/D-06) | Email/password signup, email ownership confirmation, login/session/recovery, nickname/profile, withdrawal, retained archive identity, server authorization and private RLS. [PR #10](https://github.com/lgm645/aichive/pull/10), [Task #9](../harness/tasks/9-auth-account-profile.md). Verification and account restriction are distinct permission axes. |
| Member verification and private proof lifecycle (D-04/D-05) | Application/proof submission, explicit verification-reviewer capability, human decisions, expiry, cleanup and reapplication. [PR #12](https://github.com/lgm645/aichive/pull/12), [Task #11](../harness/tasks/11-member-verification.md). Maintenance code exists; a Production cleanup schedule is not established by that code. |
| Public Q&A knowledge archive (D-07/D-08) | Search/read, categorized questions, multiple typed answers, official-evidence PNG/JPEG handling and preserved creation-time attribution. Writes require the approved account/verification conditions. [PR #14](https://github.com/lgm645/aichive/pull/14), [Task #13](../harness/tasks/13-qna-archive.md). Reports/moderation and the private Evidence Vault were merged separately through [PR #26](https://github.com/lgm645/aichive/pull/26), as detailed below. |
| Personalized notices, source subscriptions and requests (D-12/D-13; scoped D-17) | Private subscriptions/default initialization, my/all/source/detail views, metadata-only source requests and capability-scoped source/default/request management. Submitted URLs do not become arbitrary crawler targets. [PR #16](https://github.com/lgm645/aichive/pull/16), [Task #15](../harness/tasks/15-notice-feed.md). Subscription does not imply notification delivery. |
| Q&A author editing and immutable revision history (D-07/D-08) | Question/answer history, original evidence/attribution retention and unanswered-question deletion. [PR #18](https://github.com/lgm645/aichive/pull/18), [Task #17](../harness/tasks/17-qna-revisions.md). The subsequent first-answer question edit/delete lock and every-real-change answer revision rule are included through [PR #22](https://github.com/lgm645/aichive/pull/22). |
| Question-author answer acceptance (D-10) | Select/change/cancel one accepted answer, accepted-revision snapshot and later-edit indication; acceptance is not administrator accuracy certification. [PR #20](https://github.com/lgm645/aichive/pull/20), [Task #19](../harness/tasks/19-qna-acceptance.md). |
| Revision-aware answer helpfulness (D-11) | Private current-revision helpful/not-helpful votes, historical counts and global helpful sorting with accepted-answer placement. [PR #22](https://github.com/lgm645/aichive/pull/22), [Task #21](../harness/tasks/21-qna-helpfulness.md). |
| Revision-aware information currentness/accuracy (D-09) | Current/changed/inaccurate evaluations, approved selection timestamps and preserved historical counts; independent of acceptance/helpfulness. [PR #24](https://github.com/lgm645/aichive/pull/24), [Task #23](../harness/tasks/23-qna-currentness.md). D-09 administrator confirmation is not implemented. |
| Notice collection and legacy public surfaces | Configured source adapters, stable notice-ID upsert, retries/source isolation, date guards, filtering/paging, original links, RSS, KNU session redirect and shared manual-refresh cooldown remain. The personalized notice module preserves existing ID/first-seen/link contracts; it does not redesign the collector. |
| Repository and database foundations | Harness/task/evidence/quality workflow, pinned runtime and forward Supabase migrations **001–040** are in main. Feature RLS and capability-specific gates are implemented; this does not mean every D-17 administrative use case is complete. [Architecture](architecture/OVERVIEW.md), [database rules](database/RULES.md). |

Merged repository work also includes the canonical [Product Spec](product/SPEC.md) in [PR #4](https://github.com/lgm645/aichive/pull/4) and dependency remediation in [PR #8](https://github.com/lgm645/aichive/pull/8). The old statement that no application/schema changes followed the pre-hackathon baseline is superseded by these inspected merges.

## Reporting and moderation merged into main (PR #26)

[PR #26](https://github.com/lgm645/aichive/pull/26) was squash-merged into `main` at `78bf0c589be065482b1e260c872d132a96a3b2f9`. This establishes source-code merge only: it **does not** establish live application deployment, production SQL execution, private Storage conversion or hosted CDN validation.

| Merged main addition | Scope |
| --- | --- |
| D-07 reporting and scoped D-17 moderation | Question/answer/public-context user reports, unresolved-case deduplication and supplements, shared submission limits, private receipt/status, explicit `qna_moderator` queue/detail, review/dismiss/hide/restore and immutable audit. No automatic sanctions from report counts. |
| Author protection and reconsideration | Safe public tombstones, distinct internal and author-facing reasons, reporter identity protection and in-app reconsideration for active affected authors, including restricted or unverified authors. Withdrawn-account login remains denied. |
| Private Evidence Vault and server evidence proxy | Current/all-revision/child-answer protection, server authorization, private/no-store image responses and denial of ordinary Storage read/list/sign access. Verified conversion preserves bytes, SHA-256/size/MIME, logical IDs and history; old objects/versions are retired and paths cannot be reused. Incomplete closure stays `closing/waiting`. |
| Forward migrations 035–040 | Private mappings/journals/response permits, reporting/moderation/public-read boundaries, conversion-completion fencing and HTTP response revalidation. **040** atomically binds restore to the current content visibility version and the owning hide action, preventing cross-case stale restore. Existing 001–034 files remain unchanged; 001–039 were preserved during the 040 repair. |

The approved PG-1–PG-6 and final PG-4 HTTP policy B govern this addition. New ordinary requests during `closing`/`hidden` must not receive current, historical or child content/images. DB permission obtained earlier is not proof that transmission started: revalidation and durable permits fence response preparation and hide completion. `Next.after()` is not proof that the client received all bytes.

Two residual risks are explicitly accepted: bytes already delivered to a user's device cannot be recalled, and an image transfer that actually began before hiding may finish afterward. Neither exception permits a fresh hidden-content request to receive original bytes. The historical warmed-cache and stricter TCP failures retain their original verdicts. The prior High/P1 cross-case restore failure and its 040 repair are preserved in [Evidence #25](../harness/evidence/25-qna-report-moderation.md); the sanitized second independent REVIEW PASS is published in [PR #26](https://github.com/lgm645/aichive/pull/26). Review and CI receipts remain tied to their recorded SHAs.

## Approved scope that is not fully implemented

- D-17 remains partly implemented in the inspected `main`: verification review, notice-source management and Q&A moderation are merged. General account-sanction management and capability grant/revocation management UI are not included in this main commit. D-09 administrator confirmation and evaluation-abuse invalidation remain unimplemented. Existing restriction/capability enforcement is not a complete administration interface.
- Similar-question assistance, a Q&A tag system, notification delivery/PWA, reputation and additional contribution features are not implemented. AI summaries/recommendations and semantic deduplication are not part of the completed feature slices. These absences do not create implementation authorization.
- Arbitrary Q&A attachments, private/anonymous Q&A and timetable features are not added by PR #26. Official-answer evidence images are the approved attachment exception.
- Remaining feature and operational work means this document does not declare the entire first MVP or its Production launch complete. Policy details outside approved tasks remain governed by [SPEC](product/SPEC.md).

## Explicitly deferred product decisions

[SPEC](product/SPEC.md) records D-01–D-13 and D-17 as **HUMAN_APPROVED** (14 groups), and D-14–D-16 as **DEFERRED** (3 groups); approval is not an implementation status.

| Decision | Status and implementation boundary |
| --- | --- |
| D-14 — course data source/input | **DEFERRED**, outside the first MVP. No course-data integration or data-source permission is assumed. |
| D-15 — timetable privacy/sharing | **DEFERRED**, outside the first MVP. No personal timetable or sharing/revocation feature is implemented. |
| D-16 — Q&A timetable snapshot | **DEFERRED**, outside the first MVP. Public Q&A does not imply consent to publish a personal timetable. |

These are intentional deferrals, not UNDECIDED policies or completed features. Separate human product decisions and approved implementation tasks are required before work starts.

## Verification, operational limitations and Production

- The exact inspected `main` merge SHA's [Harness quality run](https://github.com/lgm645/aichive/actions/runs/38356497620) succeeded. Feature-specific isolated Supabase/PostgreSQL/HTTP/Edge and recovery observations live in their linked evidence. A successful Production **build** means compilation/packaging, not a Production deployment.
- The 2026-10-03 dependency failures are historical, followed by merged [PR #8 remediation evidence](../harness/evidence/7-dependency-remediation.md). Later zero-finding full/production audits are recorded for their specific tested snapshots, including PR #26's reviewed code. This documentation change does not claim a fresh dependency audit or a universal absence of vulnerabilities.
- The legacy public manual-refresh endpoint can report overall success with per-source failures and expose exception text; refresh-status storage can initialize metadata. Collector coverage/metadata vary by adapter, and comprehensive backfill/deletion history and automatic robots enforcement are not established. These legacy limitations are separate from the newer bounded Auth/Notices/Q&A RPC paths.
- Collection workflow configuration is present, but operational success is not inferred from quality CI: historical scheduled [collection run 38322293556](https://github.com/lgm645/aichive/actions/runs/38322293556) on the earlier inspected baseline was **FAIL**. **Current collector health has not been rechecked here.** This documentation change does not diagnose, rerun or change the collector, or access its database.
- **Production deployment: NOT_VERIFIED.** No deployed AICHIVE commit, feature migration/conversion completion, Production scheduler, backup readiness or post-deployment acceptance is established here. This source/CI-only inspection does not verify any external hosting or deployment records. No Production deployment, DB migration or Storage change is performed by PR preparation or this documentation task. `notice_all` production remains separate and untouched.
- **Hosted CDN: NOT_RUN.** The reviewed local topology has no hosted controlled CDN. Independent tests established local old anon/auth single/bulk Signed URL denial and HTTP policy B behavior; they do not prove hosted cache invalidation or fresh-origin denial. Actual deployment-topology cache/headers, old URL/conditional/range requests, current/history/child protection and response races require separately authorized verification before rollout.

Before any Production rollout, follow the [Evidence Vault runbook](development/QNA_EVIDENCE_VAULT.md): approve the exact release and target, verify the coordinated app/migration/conversion sequence and complete inventory, preserve backups, prove copy integrity and old-path retirement, check capability/RLS boundaries and recovery, and validate the actual server/CDN environment. Merge, Issue closure, branch deletion and deployment remain separate authorized actions.
