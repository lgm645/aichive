# Final-submission QA preparation

[Task #78](../../harness/tasks/78-final-submission-qa.md) owns scope and acceptance.

## Verified starting facts

Current main is 9b334c897ca1a22151c3c14489d8b26f41a64c17. Existing tests/auth/integration/local-stack.ts validates generated stack identity and fixed loopback API54321/DB54322/mail54324. Existing tests supply synthetic accounts, evidence images, notice data and owner-scoped cleanup. The dirty primary checkout is unrelated.

## Ordered work

1. Install locked dependencies in the dedicated worktree. Run safe npm run verify with no hosted variables.
2. Generate a new ignored config/migration copy with an existing notice schema bootstrap and unchanged current forward migrations. Start only owned local services, with no remote link and telemetry off.
3. Read status privately into process memory, enforce localIntegrationTarget, confirm fresh counts and start the built app on localhost3100. Never print status secrets.
4. Run existing provider/HTTP fixtures and capture concise results. Reuse synthetic roles for browser journeys where needed; CUA is the browser interaction path. Read-only public hosted observations are separate.
5. Deliver only necessary human steps: one unused, owned real mailbox for signup delivery, and existing admin login when needed. Synthetic role accounts do not require human email accounts.
6. Record exact results and unresolved browser/human/operational items, then scoped commit/push and confirm remote SHA.

## Recovery and boundaries

Fresh generated identities prevent collision with preserved volumes. Do not reset another stack or run stop --all. Failed startup is inspected with bounded safe codes; credentials and raw logs remain out of outputs. Stop only owned processes/stack when no longer needed; preserve test archive records or dispose only the explicitly owned local fixture. No hosted substitution on local failure. Defects requiring app/schema changes use separate scoped work.

## Approach notes

Docker had to be started. Its named pipe requires host execution outside the filesystem sandbox. Local Mailpit captures test email; it does not establish hosted SMTP delivery.
