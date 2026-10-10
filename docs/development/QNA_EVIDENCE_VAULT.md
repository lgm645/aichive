# Q&A evidence vault conversion and recovery design

This is the Issue #25 production planning document only. The bounded vault/proxy/conversion design received conditional human approval; production execution did not. No production credentials, object moves, bucket changes, migrations or deployment are authorized. The immediate legacy-browser-cache condition failed on isolated Storage/Edge, so this procedure is **not executable or release-ready**. See the [Task](../../harness/tasks/25-qna-report-moderation.md), [observed Evidence](../../harness/evidence/25-qna-report-moderation.md) and [ExecPlan](../exec-plans/25-qna-report-moderation.md).

## Required security boundary

The approved destination is a Q&A-only private vault. Ordinary callers cannot list, download or sign its objects. The server exposes bounded current/revision evidence HTTP routes with private/no-store, nosniff, no-referrer and sandbox controls. The server-only adapter can read only a descriptor derived from trusted Q&A mapping after current identity, effective question/answer visibility, exact revision and ownership checks. Hidden moderator media additionally requires qna_moderator. No arbitrary path/bucket, client privilege or unrelated Auth/Verification/Notices access is allowed.

Legacy origin retirement is necessary but insufficient. The isolated default-cache Edge test returned exact originals after retirement because the old Signed responses had future Expires. [Storage v1.79.36 signed GET](https://github.com/supabase/storage/blob/v1.79.36/src/http/routes/object/getSignedObject.ts) passes token expiry to the renderer; its [renderer](https://github.com/supabase/storage/blob/v1.79.36/src/storage/renderer/renderer.ts) applies Expires instead of object Cache-Control for that path. New proxy headers or origin deletion cannot change a response already stored in a browser. CDN invalidation addresses controlled CDN entries only. No expiry wait, forced cache clearing or origin-only reinterpretation fulfills the currently approved condition. Keep the gate BLOCKED pending explicit human disposition; do not invent a global browser purge operation.

## Planned inventory and transition

Before any separately approved production execution, confirm the exact code/migration SHA, operator authorization, isolated rehearsal results, target classification and recovery artifacts without exposing credentials. Preserve existing backups. Inventory every Q&A upload referenced by current answers or any immutable answer revision, including accepted snapshots. Resolve logical upload/answer/revision IDs from the database; do not accept a caller's path list as authority. Inventory every Storage version at each legacy path, including archived versions where supported, because explicitly versioned tokens may address them. Unpublished compensation is a separate lifecycle; do not treat it as published evidence or import another feature's bucket.

For each owned source/version:

1. Allocate a fresh private-vault path and a unique private conversion journal entry bound to the logical evidence and exact source/version. Preserve the original.
2. Copy the original bytes. Compare original and retained SHA-256, byte size and MIME; preserve dimensions and bytes without re-encoding. Failed or missing copies cannot authorize source retirement.
3. Record the verified trusted physical mapping, including source/destination identity and observed integrity, while leaving immutable evidence/revision/content IDs and D-09/D-10/D-11 records unchanged.
4. Verify authorized new HTTP access and denied ordinary Storage access. Missing/corrupt/partial mappings fail closed. DB commits and Storage completion are distinct observations, never one assumed transaction.
5. Retire only the exact previously inventoried source/version after the verified retained copy, mapping and new access exist. Preserve a permanent reservation against every retired legacy path; upload/upsert/copy/move/restore/retry must not recreate it and revive an old token.
6. Independently test pre-issued anon/authenticated/bulk and explicit-version URLs, both warmed and unwarmed, immediately after conversion and actual hide/restore. Observe status, original-byte hash, Cache-Control/Expires, conditional/range requests, browser and actual hosted CDN state, replay and attempted path reuse. Any surviving original-byte response keeps the object/gate blocked.
7. Mark final protection complete only after all required closure checks pass. Never enable a completed moderation-hide claim while an affected legacy path/version/cache gate remains unproved.

Preserve each meaningful journal transition so a restart inspects reality before advancing. The journal must retain source, retained-copy mapping and failure stage; it must not contain bearer URLs/secrets or raw diagnostic logs. Conversion does not change public/hidden state, acceptance, evaluation, timestamps, revisions or stable attribution.

## Planned recovery

| Interrupted stage | Required recovery |
| --- | --- |
| Inventory/allocation or copy | Re-resolve owned IDs/version; inspect the allocated destination. Reuse only the same confirmed operation or allocate a new path with a recorded supersession. Preserve the source. |
| Copy/SHA/size/MIME verification | Re-download source and retained copy and verify them; do not retire on metadata alone. A mismatch remains blocked and cannot switch public reads to a wrong object. |
| Verified mapping/new access | Revalidate the committed mapping against the retained object and authorization routes. Missing mapping/object fails closed; do not rewrite content/history or infer success from a copied object. |
| Source retirement | Determine which exact versions still exist and whether each has a verified retained copy. Retry only owned retirement; never re-upload the old path as rollback. |
| URL/cache denial or final journal commit | Retest exact retained old URLs in controlled synthetic rehearsal and environment-specific cache paths. Surviving browser/CDN originals remain blocked; do not label protection complete because the source row disappeared. |
| Database restore | Restore the journal/mappings/reservations and visibility together. Reconcile retained Storage copies before enabling image delivery or moderation. Never recreate retired paths to make a restored mapping work. |

Rehearse pre/post-feature dumps and restore-forward on independently named synthetic scratch databases with Auth/Verification/Notices/Q&A/revision/acceptance/currentness/helpfulness fixtures. Inject failures between every external/DB step, test duplicate/repeat/retry and original-byte preservation. Never reset a populated shared database or remove existing backups. Production application remains separately gated even after an isolated rehearsal passes.

## Authorization-to-response serialization candidate

The present descriptor RPC followed by download and Response construction does not hold authorization through HTTP emission. A proposed narrowly scoped server-only durable response permit admits a read under locked identity/visibility/revision/mapping/capability checks. Hiding closes new admission, then remains incomplete until all applicable ordinary delivery permits finish. Release only through the callback form of Next after(), after the pinned Node response closes; do not release on Response construction, download completion, stream enqueue/close or a handler finally block. Node transport completion is not proof of client receipt.

This is unimplemented design, not runtime proof. Never expire a permit because a TTL/heartbeat elapsed while its sender could resume. Lost completion or worker failure leaves the permit and hide completion blocked. Orphan recovery first requires evidence that the owning worker and response transport stopped; no general infrastructure/fencing service or wider privilege is implicitly approved. Prove held-fetch/backpressure/abort/completion-failure/worker-stop/ABA/capability-withdrawal races on actual production HTTP composition before acceptance. This candidate does not remove legacy browser cache and cannot bypass the current STOP.
