# Activity and reply delivery

See the [task contract](../../harness/tasks/91-activity.md). Use one forward migration for temporary per-account read receipts, private inbox, one-level comments, device registrations and a bounded push outbox. Derive each actor and recipient in SQL. Use existing Q&A visibility/write rules for comment display and creation. A parent becoming hidden suppresses its comments and related alerts.

Keep the lists public with progressive markers and use a private bounded batch RPC for account state. External notice opens retain their existing destination and save via a same-origin keepalive request. Guest state stays in the browser. Authenticated users manage push types separately from their inbox.

Deliver a generic Web Push payload with an internal notification path. Claim jobs via a narrow secret-authenticated worker RPC, allow bounded retries and prune expired endpoints. Run the same worker immediately after content submission and periodically for recovery. Verify locally with synthetic actors and the existing CI. Apply reviewed schema before app deployment and provision secrets without printing them. The schema is additive. Roll back application and disable the new worker if needed, retaining existing production data.
